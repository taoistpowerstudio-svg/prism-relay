'use strict';
// Repeated runtime observations, without screen capture or pixel readback.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const open=require('./local-browser.cjs');
const product=process.argv[2];
assert.ok(['chrome','edge'].includes(product));
(async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'prism-frames-'));
  let b;
  try {
    console.log(process.version+' '+process.platform+' '+process.arch);
    b=await open(product,temp);
    await b.viewport(1440,900);
    await b.navigate(path.resolve(__dirname,'../reference'),'document.querySelector("#caption").textContent');
    const gaps=[];
    for(let i=0;i<12;i++) {
      const solved=i%2===0;
      const [times]=await Promise.all([
        b.read(`new Promise(resolve=>{
          let start=performance.now(), ticks=[];
          function sample(t) {
            if(performance.now()-start>4000) return resolve([]);
            if(document.getElementById('steps').textContent==='${solved?1:0}') ticks.push(t);
            if(t-ticks[0]>=300) resolve(ticks);
            else requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        })`),
        b.click(solved?'#board':'#undo')
      ]);
      assert.ok(times.length>1);
      assert.equal(await b.read("document.getElementById('next').disabled"),!solved);
      const durations=times.slice(1).map((time,j)=>time-times[j]);
      gaps.push(...durations);
      console.log((solved?'Turn':'Undo')+' '+(1+Math.floor(i/2))+' | callbacks='+times.length+' max_ms='+Math.max(...durations).toFixed(1));
    }
    gaps.sort((a,b)=>a-b);
    console.log('300 ms per action | intervals='+gaps.length+' median_ms='+gaps[Math.floor(gaps.length/2)].toFixed(1)+
      ' p95_ms='+gaps[Math.ceil(.95*gaps.length)-1].toFixed(1)+' max_ms='+gaps.at(-1).toFixed(1)+' above_50ms='+gaps.filter(t=>t>50).length);
    assert.deepEqual(b.errors,[]);
  } finally {
    if(b) await b.close();
    if(path.dirname(temp)===path.resolve(os.tmpdir()) && /^prism-frames-[A-Za-z0-9]{6}$/.test(path.basename(temp)))
      fs.rmSync(temp,{recursive:true,force:true,maxRetries:5,retryDelay:250});
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
