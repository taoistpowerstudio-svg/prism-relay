'use strict';
// Compare actual canvas pixels and input results. No game or level state is injected.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const open=require('./local-browser.cjs');
const levels=require('../reference/levels.js');
const routes=require('../tests/routes.json');
const product=process.argv[2], shots=process.argv[3];
assert.ok(['chrome','edge'].includes(product));
if(shots)fs.mkdirSync(shots);
const crop=`(id,size)=>{
  const src=document.getElementById(id), tile=document.createElement('canvas');
  tile.width=tile.height=size;
  tile.getContext('2d').drawImage(src,0,0,size,size);
  return tile.toDataURL();
}`;
const completed="document.querySelector('#machine').dataset.phase==='restored'";
async function snapshot(b) {
  const samples=await b.read(`['machine','night'].map(id=>(${crop})(id,256))`);
  return samples.map(data=>createHash('sha256').update(data).digest('hex').slice(0,16));
}
async function run(b){
  console.log(process.version+' '+process.platform+' '+process.arch);
  await b.viewport(1440,900);
  await b.navigate(path.resolve(__dirname,'../reference'),'document.querySelector("#caption").textContent');
  const frames=[],sky=new Set(),machines=new Set();
  const initial=await snapshot(b);
  for(const [index,level] of levels.entries()){
    const before=await snapshot(b);
    sky.add(before[1]); machines.add(before[0]);
    const turn=j=>{
      const [r,c]=level.mirrors[j];
      return b.click('#board',(c+.5)/level.size,(r+.5)/level.size);
    };
    const route=routes[index];
    for(const j of route.slice(0,-1))await turn(j);
    for(let k=0;k<2;k++){
      await turn(route.at(-1));
      if(!k) {
        // Cancel the animation before it can settle.
        await b.click('#undo');
        assert.deepEqual(await snapshot(b),before);
      }
    }
    const motion=await b.read(`new Promise(resolve=>{
      const start=performance.now(), images=[], times=[], windowRed=[];
      const offsets=[0,245,550,950,${index===5?1910:1190}];
      function sample(t){
        if(${index===2}){
          // The central window is below the sill. Once lit, it must remain
          // visible throughout the lift, even when the shaft passes behind it.
          const c=document.getElementById('machine');
          windowRed.push(c.getContext('2d').getImageData(c.width/2,c.height*216/320,1,1).data[0]);
        }
        if(t-start>=offsets[images.length]){
          images.push((${crop})('machine',192));times.push(Math.round(t-start));
        }
        if(images.length<offsets.length) requestAnimationFrame(sample);
        else resolve({images,times,windowRed});
      }
      requestAnimationFrame(sample);
    })`);
    await b.waitFor(completed);
    if(index===2) {
      const first=motion.windowRed.findIndex(red=>red>175);
      assert.ok(first>=0,'central window did not light');
      const hidden=motion.windowRed.slice(first).filter(red=>red<=175).length;
      assert.equal(hidden,0,'the tube covered the illuminated central window');
      console.log('L3 front window | sampled='+motion.windowRed.length+' first_lit='+first+' obscured='+hidden);
    }
    const restored=await snapshot(b);
    assert.notEqual(restored[0],before[0]);assert.notEqual(restored[1],before[1]);
    const different=new Set(motion.images).size;
    assert.ok(different>=3,'at least three distinct poses per restoration');
    frames.push(motion.images);
    sky.add(restored[1]);
    console.log('L'+(index+1)+' samples_ms='+motion.times+' different='+different+' | before='+before+' restored='+restored);
    // Static reduced-motion results must agree exactly with settled animations.
    await b.click('#undo');assert.deepEqual(await snapshot(b),before);
    await b.motion(true);
    await turn(route.at(-1));await b.waitFor(completed);
    assert.deepEqual(await snapshot(b),restored);
    await b.click('#reset');assert.deepEqual(await snapshot(b),before);
    for(const j of route) await turn(j);
    assert.deepEqual(await snapshot(b),restored);
    await b.click('#next');
    const after=await snapshot(b);
    if(index<5)assert.equal(after[1],restored[1]);else assert.deepEqual(after,initial);
    await b.motion(false);
    console.log('PASS L'+(index+1)+' interrupt, undo, static pose, reset, and '+(index<5?'lights retained':'replay'));
  }
  assert.equal(sky.size,7); assert.equal(machines.size,6);
  if(shots){
    // Assemble the sampled poses on a separate sheet, leaving the game untouched.
    const sheet=await b.read(`(async()=>{
      const sheet=document.createElement('canvas');sheet.width=960;sheet.height=1152;
      const ctx=sheet.getContext('2d');ctx.fillStyle='#0a1d31';ctx.fillRect(0,0,960,1152);
      const data=${JSON.stringify(frames.flat())};
      for(const [i,url] of data.entries()){
        const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));
        const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
        ctx.drawImage(image,i%5*192,Math.floor(i/5)*192); image.close();
      }
      return sheet.toDataURL();
    })()`);
    fs.writeFileSync(path.join(shots,'instruments.png'),Buffer.from(sheet.split(',')[1],'base64'),{flag:'wx'});
  }
  assert.deepEqual(b.errors,[]);
  console.log('PASS 6 different machines, 7 night sky states, all restoration and rollback checks');
}
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'prism-view-'));
  let b;
  try {
    b=await open(product,temp);await run(b);
  } finally {
    if(b)await b.close();
    if(path.dirname(temp)===path.resolve(os.tmpdir()) && /^prism-view-[A-Za-z0-9]{6}$/.test(path.basename(temp)))
      fs.rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:250});
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
