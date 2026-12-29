'use strict';
// Optional integration check. Drive native browser inputs without injecting game state.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const open = require('./local-browser.cjs');
const root=path.resolve(__dirname,'..');
const product=process.argv[2];
const shots=process.argv[3];
assert.ok(['chrome','edge'].includes(product),'Usage: node qa/browser.cjs chrome|edge [new-shot-directory]');
if(shots) fs.mkdirSync(shots);
const levels=require('../reference/levels.js');
const routes=require('../tests/routes.json');
const counts=[[0,1],[0,0,1],[0,0,0,1],[0,0,0,1,2],[1,0,0,1,1,2],[2,1,1,1,1,2,3]];
const share=[[],[],[],[],[4],[1,4,9]];

async function starter(b,folder) {
  await b.viewport(1280,800);
  await b.navigate(folder,'document.querySelectorAll("#choices button").length===7');
  assert.equal(await b.read('document.documentElement.lang'),'en');
  for(let i=0;i<=6;i++){
    await b.click('#choices button:nth-child('+(i+1)+')');
    const expected=i?['sources','mirrors','targets','walls'].map(k=>levels[i-1][k].length):[0,0,0,0];
    assert.deepEqual(await b.read("Array.from(document.querySelectorAll('dd'), d=>Number(d.textContent))"), expected);
    assert.equal(await b.read("Array.from(document.querySelectorAll('#choices button')).findIndex(e=>e.getAttribute('aria-pressed')==='true')"),i);
    console.log('Starter '+i+' | sources,mirrors,targets,walls = '+expected);
    if(shots && i===0) await b.shot(path.join(shots,'starter.png'));
  }
  for(const lang of ['zh-CN','en']){
    await b.click('#language');
    assert.deepEqual(await b.read("[document.documentElement.lang, document.querySelector('#choices button:last-child').getAttribute('aria-pressed')]"),[lang,'true']);
  }
  console.log('PASS starter EN / ZH / EN, layout 6 preserved');
}
const observation=`(() => {
  const el=id=>document.getElementById(id);
  return [Number(el('level').textContent.match(/[0-9]+/)[0]),+el('steps').textContent,
    +el('lit').textContent,+el('total').textContent,!el('next').disabled,
    !el('undo').disabled,!el('reset').disabled,!el('hint').disabled];
})()`;
async function probeReflection(b,up,level=1) {
  // In L1 and L2 the last mirror in reading order receives the amber beam first.
  const {size,mirrors}=levels[level-1], [row,col]=mirrors.at(-1);
  const [above,below]=await b.read(`(() => {
    const c=document.getElementById('board'), ctx=c.getContext('2d');
    const x=c.width*${col+.5}/${size};
    return [${row-1},${row+1}].map(r=>ctx.getImageData(x,c.height*(r+.5)/${size},1,1).data[0]);
  })()`);
  const report='L'+level+' beam above/below red channel = '+above+'/'+below+' | '+(up?'up':'down');
  assert.ok(up?above>210 && below<100:below>210 && above<100,'unexpected reflected pixels: '+report);
  console.log(report);
}
async function coldStart(b,folder,dpr,pixels) {
  // Set metrics on a blank page. Resizing an already painted board can hide a
  // first-load defect when a new offscreen canvas still measures 300 x 150.
  await b.viewport(474,320,false,dpr);
  await b.navigate(folder,'document.querySelector("#caption").textContent');
  const metrics=await b.read('[innerWidth,innerHeight,Math.round(devicePixelRatio*100)]');
  assert.deepEqual(metrics,[474,320,Math.round(dpr*100)]);
  async function check(action,up) {
    const board=await b.read("[document.getElementById('board').width,document.getElementById('board').height]");
    const report='L1 cold start DPR '+dpr+' | '+action+' | canvas '+board.join('x');
    console.log(report);
    assert.deepEqual(board,[pixels,pixels],report);
    assert.deepEqual(await b.read(observation),[1,+up,+up,1,up,up,up,false],report);
    await probeReflection(b,up);
    await layout(b);
  }
  await check('initial',false);
  await b.click('#board');await check('turn',true);
  await b.click('#undo');await check('undo',false);
  await b.click('#board');await check('turn again',true);
  await b.click('#reset');await check('reset',false);
}
async function sampleMotion(b) {
  // Listen for the step change. Copy only the central mirror into a separate strip.
  // The game canvas, state and event handlers are never written by this check.
  const result=await b.read(`new Promise(resolve=>{
    const board=document.getElementById('board'), strip=document.createElement('canvas');
    strip.width=1000; strip.height=125;
    const context=strip.getContext('2d'), samples=[], intervals=[], start=performance.now();
    let previous;
    function sample(t) {
      if (performance.now()-start>3000) return resolve(null);
      if(document.getElementById('steps').textContent==='1'){
        if(previous!=null) intervals.push(t-previous);
        previous=t;
        if(!samples.length || t-samples[0]>=samples.length*33) {
          const unit=board.width/5;
          context.drawImage(board,unit*2,unit*2,unit,unit,samples.length*125,0,125,125);
          samples.push(t);
        }
      }
      if(samples.length<8) requestAnimationFrame(sample);
      else resolve({times:samples.map(x=>Math.round(x-samples[0])),maxGap:Math.max(...intervals),image:strip.toDataURL()});
    }
    requestAnimationFrame(sample);
  })`);
  assert.ok(result,'no post-turn frame samples');
  console.log('L1 eight rotation samples, relative ms = '+result.times+' | largest rAF interval ms = '+result.maxGap.toFixed(1));
  if(shots) fs.writeFileSync(path.join(shots,'01-motion.png'),Buffer.from(result.image.split(',')[1],'base64'),{flag:'wx'});
}
async function layout(b) {
  const ok=await b.read(`(() => {
    const controls=Array.from(document.querySelectorAll('header button, .tools button,#board,.readout,#caption,h1,#machine,figcaption,#stages')).filter(e=>!e.hidden);
    const boxes=controls.map(e=>({name:e.id||e.className||e.tagName,...e.getBoundingClientRect().toJSON()}));
    const viewport=[innerWidth,innerHeight];
    for(const [i,a] of boxes.entries()) {
      if(!(a.width>0 && a.height>0 && a.left>=-1 && a.top>=-1 &&
           a.right<=innerWidth+1 && a.bottom<=innerHeight+1)) {
        return {viewport,box:a,overflow:{left:Math.max(0,-a.left),top:Math.max(0,-a.top),
          right:Math.max(0,a.right-innerWidth),bottom:Math.max(0,a.bottom-innerHeight)}};
      }
      for(const b of boxes.slice(i+1)) {
        if(a.right<=b.left+.5 || a.left>=b.right-.5 || a.bottom<=b.top+.5 || a.top>=b.bottom-.5)continue;
        return {viewport,boxes:[a,b],overlap:{width:Math.min(a.right,b.right)-Math.max(a.left,b.left),
          height:Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)}};
      }
    }
    return true;
  })()`);
  assert.equal(ok,true,'controls need separate, visible regions: '+JSON.stringify(ok));
}
async function play(b,folder,touch) {
  if(touch) await b.viewport(390,844,true,2);
  else await b.viewport(1440,900);
  await b.navigate(folder,'document.querySelector("#caption").textContent');
  assert.deepEqual(await b.read('[innerWidth,innerHeight]'),touch?[390,844]:[1440,900]);
  await layout(b);
  assert.equal(await b.read('document.documentElement.lang'),'en');
  const press=id=>b.click('#'+id,.5,.5,touch);
  let hints=false;
  async function hintStatus(marked=false){
    assert.deepEqual(await b.read(`[document.querySelector('#hintSwitch').getAttribute('aria-checked'),
      document.querySelector('#hint').getBoundingClientRect().width>0,
      document.querySelector('#hint').getAttribute('aria-pressed')]`),
      [String(hints),hints,String(marked)]);
  }
  async function toggleHints() {
    const before=await b.read(observation);
    await press('help');
    assert.ok(await b.read("document.querySelector('dialog').open"));
    await press('hintSwitch');hints=!hints;
    if(shots && hints && !touch && before[0]===1)await shot('01-settings');
    await press('resume');
    assert.ok(!await b.read("document.querySelector('dialog').open"));
    const current=await b.read(observation);
    assert.deepEqual(current.slice(0,-1),before.slice(0,-1));
    assert.equal(current.at(-1),hints&&!current[4]);
    await hintStatus();await layout(b);
    console.log('Hints '+(hints?'on':'off')+' | board counters, history and gate unchanged');
  }
  async function shot(name) {if(shots) await b.shot(path.join(shots,name+'.png'));}
  for(let i=0;i<6;i++) {
    const level=levels[i], route=routes[i], n=level.size, total=level.targets.length;
    const cell=([r,c])=>b.click('#board',(c+.5)/n,(r+.5)/n,touch);
    const turn=j=>cell(level.mirrors[j]);
    async function check(step,lit,reason) {
      const actual=await b.read(observation);
      const expected=[i+1,step,lit,total,lit===total,step>0,step>0,hints && lit!==total];
      assert.deepEqual(actual,expected,'L'+(i+1)+' '+reason+' expected '+expected+', got '+actual);
      assert.equal(await b.read('Number(document.body.dataset.restored)'),i+Number(lit===total));
      if(lit!==total)assert.deepEqual(await b.read("[document.getElementById('machine').dataset.phase, document.getElementById('machine').dataset.stars]"),['idle','off']);
      assert.deepEqual(b.errors,[]);
      console.log('L'+(i+1)+' '+reason+' | steps='+step+' lit='+lit+'/'+total+' next='+(actual[4]?'open':'locked'));
    }
    const routeStep=(s,reason)=>check(s,counts[i][s],reason);
    async function solve() {
      for(const [s,j] of route.entries()){
        await turn(j);
        await routeStep(s+1,'mirror '+j+' ('+level.mirrors[j].slice(0,2)+')');
      }
    }
    async function switchBack() {
      const snapshot=await b.read(observation);
      for(const lang of ['zh-CN','en']){
        await press('language');await layout(b);
        assert.equal(await b.read('document.documentElement.lang'),lang);
        assert.deepEqual(await b.read(observation),snapshot);
        assert.equal(await b.read("document.getElementById('undo').textContent"),lang==='en'?'Undo':'撤销');
      }
      console.log('PASS L'+(i+1)+' EN / ZH / EN, counters and permissions intact');
    }
    await routeStep(0,'start');
    await layout(b);
    if(touch)await b.motion(true);
    if(!i) {
      if(!touch) await shot('01-start');
      await hintStatus();
      await b.key('h','KeyH',72);
      await hintStatus();await routeStep(0,'H ignored by default');
      await toggleHints();
      await press('hint');
      assert.ok(await b.read("document.querySelector('#hint').getAttribute('aria-pressed')==='true'"));
      await routeStep(0,'hint');
      await switchBack();
      assert.equal(await b.read("document.querySelector('#hint').getAttribute('aria-pressed')"),'true');
      await press('hint');await hintStatus();
      await cell([1,1]); await cell(level.targets[0]); await cell(level.sources[0]);
      await press('undo'); await press('next');
      await routeStep(0,'empty/source/receiver/disabled buttons');
      await probeReflection(b,false);
      await Promise.all([touch?null:sampleMotion(b),turn(0)]);
      await routeStep(1,'turn'); await probeReflection(b,true);
      if(!touch) await shot('01-lit');
      await press('undo'); await routeStep(0,'undo');
      await probeReflection(b,false);
      if(!touch) await shot('01-undo');
      await turn(0); await turn(0); await check(2,0,'twice');
      await press('undo');await routeStep(1,'undo second');
      await press('reset');await routeStep(0,'reset after win');
      if(!touch) {
        await cell([1,1]);
        await b.key('Enter','Enter',13,true);
        await routeStep(1,'held Enter once');
        await b.key('z','KeyZ',90);
        await routeStep(0,'keyboard undo');
      }
    }
    if(i===1 && !touch) {
      await probeReflection(b,false,2);
      await cell([3,1]);await check(1,0,'click (3,1)');
      await probeReflection(b,true,2);
      await b.key('Enter','Enter',13);
      await check(2,0,'Enter restores (3,1) without solving');
      await probeReflection(b,false,2);
      await press('reset');await routeStep(0,'mixed input reset');
      await cell([0,0]);
      await b.key('h','KeyH',72);
      await b.key(' ','Space',32,true);
      await routeStep(1,'hint then Space');
      await b.key('ArrowRight','ArrowRight',39);
      await b.key('Enter','Enter',13);
      await routeStep(2,'cycle to next mirror');
      await b.key('r','KeyR',82);
      await routeStep(0,'keyboard reset');
    }
    if(i===2) {
      if(!touch)await shot('03-branch');
      await turn(4); await check(1,0,'tempting last mirror');
      await press('next'); await check(1,0,'false branch locked');
      await press('reset');await routeStep(0,'branch reset');
      await cell(level.walls[0]);await routeStep(0,'wall');
      await turn(route[0]); await routeStep(1,'before reset');
      await press('hint');await hintStatus(true);
      await toggleHints();
      const afterOff=await b.read("document.querySelector('#caption').textContent");
      assert.ok(!afterOff.includes('dotted'));
      await b.key('h','KeyH',72);await hintStatus();
      await routeStep(1,'H ignored after clearing an active hint');
      await switchBack();await hintStatus();
      await press('undo'); await routeStep(0,'history survived language change');
      await turn(route[0]);
      await press('reset'); await routeStep(0,'midway reset');
    }
    if(i===3) {
      await turn(5);await check(1,1,'first receiver');
      await switchBack();
      if(!touch)await shot('04-trap');
      await turn(6);await check(2,0,'extinguish');
      await turn(7);await press('next');await check(3,1,'only second; cannot advance');
      if(!touch)await shot('04-locked');
      await turn(2);await check(4,1,'right receiver remains lit');
      await turn(3);await press('next');await check(5,1,'both beams at one receiver');
      await turn(5);await check(6,2,'both');
      await press('reset');await routeStep(0,'reset both');
    }
    if(i===4) {
      if(!touch)await shot('05-start');
      await turn(7);await check(1,0,'opposing beams');
      if(!touch)await shot('05-opposing');
      await press('reset');await routeStep(0,'reset with one lit');
    }
    if(i===5) {
      if(!touch)await shot('06-start');
      await hintStatus();await toggleHints();
      await press('hint');
      await routeStep(0,'final hint does not turn');
      assert.equal(await b.read("document.querySelector('#hint').getAttribute('aria-pressed')"),'true');
      const [hr,hc]=level.mirrors[route[0]];
      const label=await b.read("document.getElementById('board').getAttribute('aria-label')");
      assert.ok(label.includes('row '+(hr+1)+', column '+(hc+1)+','),'hint indicates a shortest first move');
      await turn(route[0]);await routeStep(1,'follow final hint');
      await press('undo');await routeStep(0,'undo to original two lights');
    }
    if(touch && i===5) {
      for(const [width,height,dpr] of [[320,568,2],[568,320,2],[844,390,2],[1080,2340,1],[390,844,2]]){
        await b.viewport(width,height,true,dpr);await layout(b);
        await turn(route[0]);await routeStep(1,'resized hit');
        await press('undo');await routeStep(0,'resized undo');
      }
      await shot('06-touch');
      await b.motion(false);
    }
    if(!touch && i===5) {
      for(const [width,height] of [[1024,600],[1280,720],[2560,1080],[1440,900]]){
        await b.viewport(width,height);await layout(b);
        await turn(route[0]);await routeStep(1,'resized hit');
        await press('undo');await routeStep(0,'resized undo');
      }
    }
    await solve();
    await b.waitFor("document.querySelector('#machine').dataset.phase==='restored'");
    await layout(b);
    assert.equal(await b.read("document.getElementById('machine').dataset.stars"),i===5?'linked':'off');
    console.log('L'+(i+1)+' '+await b.read("document.getElementById('machineName').textContent+' / '+document.getElementById('function').textContent")+' | restored');
    if(!touch && i>0 && i<5)await shot(['','02-mount','03-dome','04-binary','05-shared'][i]);
    if(i===5){
      await switchBack();
      if(touch)await shot('06-portrait');
    }
    for(const j of share[i]) {
      await turn(j);await check(route.length+1,total-2,'break shared mirror '+j);
      await press('next');await check(route.length+1,total-2,'gate still locked');
      await press('undo');await routeStep(route.length,'restore shared mirror '+j);
    }
    if(i===5){
      await toggleHints();await routeStep(route.length,'disable after solving');
      await toggleHints();await routeStep(route.length,'enable after solving');
      await press('reset');await routeStep(0,'final reset');
      for(const j of route.slice().reverse())await turn(j);
      await check(6,3,'reverse order win');
      await press('reset');await routeStep(0,'reset alternate order');
      await solve();
      await b.waitFor("document.querySelector('#machine').dataset.stars==='linked'");
      assert.ok(await b.read("document.querySelector('#caption').textContent.includes('All six restored · 21 moves in total')"));
      if(touch) {
        await b.viewport(844,390,true,2);await layout(b);await shot('06-landscape');
      } else await shot('06-complete');
    }
    await press('next');
  }
  assert.deepEqual(await b.read(observation),[1,0,0,1,false,false,false,true]);
  await hintStatus();
  assert.equal(await b.read("document.getElementById('machine').dataset.stars"),'off');
  assert.equal(await b.read('document.body.dataset.restored'),'0');
  assert.deepEqual(b.errors,[]);
  console.log('PASS '+(touch?'touch':'mouse')+' L1-L6, restart to L1, no page exceptions, failed loads or foreign resources');
}

(async()=>{
  console.log(process.version+' '+process.platform+' '+process.arch);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'prism-relay-'));
  try {
    for(const mode of ['starter','cold','control','mouse','touch']) {
      const dest=path.join(temp,mode);
      fs.mkdirSync(dest);
      const copy=mode==='starter'?'starter':'reference';
      const folder=path.join(dest,copy);
      fs.mkdirSync(folder);
      for(const file of fs.readdirSync(path.join(root,copy))) {
        fs.copyFileSync(path.join(root,copy,file),path.join(folder,file));
      }
      const b=await open(product,dest);
      try {
        if(mode==='starter') await starter(b,folder);
        else if(mode==='cold') await coldStart(b,folder,1.51,300);
        else if(mode==='control') await coldStart(b,folder,1.5,298);
        else await play(b,folder,mode==='touch');
        assert.deepEqual(b.errors,[]);
      } finally {await b.close();}
    }
  } finally {
    if(path.dirname(temp)===path.resolve(os.tmpdir()) && /^prism-relay-[A-Za-z0-9]{6}$/.test(path.basename(temp)))
      fs.rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:250});
  }
  console.log('PASS '+product+' offline browser checks');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
