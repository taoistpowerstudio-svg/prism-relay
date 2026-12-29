'use strict';
// A private DevTools pipe to a new, disposable browser process. No TCP listener.
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {setTimeout: pause} = require('node:timers/promises');
const {StringDecoder} = require('node:string_decoder');
const assert = require('node:assert/strict');

function executable(product) {
  if (process.env.BROWSER_EXE) return process.env.BROWSER_EXE;
  const rel = product==='chrome' ? 'Google/Chrome/Application/chrome.exe' : 'Microsoft/Edge/Application/msedge.exe';
  const roots = [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean);
  const found = roots.map(root=>path.join(root,rel)).find(file=>fs.existsSync(file));
  if (!found) throw Error('Set BROWSER_EXE to the installed browser executable.');
  return found;
}

module.exports = async function open(product,dir) {
  const proc=spawn(executable(product),[
    '--headless=new','--no-first-run','--no-default-browser-check','--disable-sync',
    '--disable-background-networking','--disable-component-update','--disable-extensions',
    ...(product==='edge'?['--edge-skip-compat-layer-relaunch']:[]),
    '--remote-debugging-pipe','--user-data-dir='+path.join(dir,'profile'),'about:blank'
  ],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
  const pending=new Map(), errors=[], files=new Set();
  let sequence=0, buffer='', closed=false, sessionId, allowed;
  const decoder=new StringDecoder('utf8');
  const exit=new Promise(resolve=>{
    function finish() {
      closed=true;
      for(const item of pending.values()) item.reject(Error('Browser closed'));
      pending.clear();resolve();
    }
    proc.once('error',finish);proc.once('exit',finish);
  });
  function receive(message) {
    const {id,method,params,error,result}=message;
    if(id && pending.has(id)) {
      const item=pending.get(id);
      pending.delete(id);
      if(error) item.reject(Error(error.message)); else item.resolve(result);
    } else if(method==='Runtime.exceptionThrown' ||
       (method==='Runtime.consoleAPICalled' && params.type==='error') ||
       (method==='Log.entryAdded' && params.entry.level==='error') ||
       method==='Network.loadingFailed') {
      errors.push(method);
    } else if(method==='Network.requestWillBeSent') {
      const url=params.request.url;
      if(!allowed || !url.startsWith(allowed)) errors.push('Unexpected resource / '+params.type);
      else files.add(url.slice(allowed.length));
    }
  }
  proc.stdio[4].on('data',chunk=>{
    buffer+=decoder.write(chunk);
    let end;
    while((end=buffer.indexOf('\0'))>=0) {
      receive(JSON.parse(buffer.slice(0,end)));buffer=buffer.slice(end+1);
    }
  });
  function call(method,params={}) {
    const id=++sequence;
    if(closed) return Promise.reject(Error('Browser not running'));
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('Timeout at '+method));},15000);
      pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}});
      proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
    });
  }
  async function close() {
    if(closed) return;
    const timer=setTimeout(()=>proc.kill(),3000);
    try {await call('Browser.close');} catch { /* Closing can end the pipe first. */ }
    await exit;clearTimeout(timer);
  }
  async function read(expression) {
    const reply=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(reply.exceptionDetails) throw Error('Page observation failed: '+reply.exceptionDetails.text);
    return reply.result.value;
  }
  async function waitFor(expression) {
    for(let i=0;i<160;i++) {if(await read(expression)) return;await pause(30);}
    throw Error('Timed out observing '+expression);
  }
  async function navigate(folder,ready) {
    allowed=pathToFileURL(folder+path.sep).href;
    files.clear();
    const url=allowed+'index.html';
    const response=await call('Page.navigate',{url});
    assert.equal(response.errorText,undefined);
    await waitFor('location.href==='+JSON.stringify(url)+' && document.readyState==="complete" && ('+ready+')');
    assert.deepEqual(errors,[]);
    console.log('file:// '+path.basename(folder)+' only | '+[...files].sort().join(' '));
  }
  async function viewport(width,height,touch=false,dpr=1) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:touch});
    await call('Emulation.setTouchEmulationEnabled',{enabled:touch});
    await pause(140);
    if(allowed) assert.deepEqual(await read('[innerWidth,innerHeight]'),[width,height]);
    console.log('Viewport '+width+'x'+height+' DPR '+dpr+' '+(touch?'emulated touch':'mouse'));
  }
  async function click(selector,fx=.5,fy=.5,touch=false) {
    const {x,y}=await read('(() => {const b=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {x:b.x+b.width*'+fx+',y:b.y+b.height*'+fy+'}})()');
    if(touch) {
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      for(const type of ['mousePressed','mouseReleased']) await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
    }
  }
  async function key(key,code,virtual,repeat=false) {
    const params={key,code,windowsVirtualKeyCode:virtual};
    await call('Input.dispatchKeyEvent',{...params,type:'rawKeyDown'});
    if(repeat) await call('Input.dispatchKeyEvent',{...params,type:'rawKeyDown',autoRepeat:true});
    await call('Input.dispatchKeyEvent',{...params,type:'keyUp'});
  }
  async function motion(reduce) {
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduce?'reduce':'no-preference'}]});
    await waitFor("matchMedia('(prefers-reduced-motion: reduce)').matches==="+reduce);
  }
  async function shot(file) {
    await pause(740);
    const {data}=await call('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(file,Buffer.from(data,'base64'),{flag:'wx'});
    console.log('PNG '+path.basename(file));
  }
  try {
    const {product:version}=await call('Browser.getVersion');
    const {targetId}=await call('Target.createTarget',{url:'about:blank'});
    ({sessionId}=await call('Target.attachToTarget',{targetId,flatten:true}));
    for(const domain of ['Page','Runtime','Log','Network']) await call(domain+'.enable');
    await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    console.log(product+' '+version+' | isolated profile | page network offline');
    return {read,waitFor,navigate,viewport,click,key,motion,shot,close,errors};
  } catch(e) {await close();throw e;}
};
