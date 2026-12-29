// Each machine fits a 320-unit astrolabe. Mechanics are drawn at their actual
// pose, so jumping to a still, undoing, and resizing all use the same geometry.
window.Observatory = (function () {
  'use strict';
  const pi=Math.PI, tau=2*pi;
  const night='#041321', gold='#ebbb72', ivory='#fff1c4', teal='#7affdf', ice='#b1f4ff';
  const bronze=['#5a301c','#d58b42','#ffe7ae','#b17035','#562d23','#8b4c27','#f4c575'];
  const blue=['#081624','#397184','#95ced5','#377181','#103447','#051529','#194152'];
  const glass=['#021727','#26a7be','#a7fbec','#4484ac','#163653','#55e3e1'];
  const chart=[[-135,-111],[-76,-116],[-47,-102],[-14,-77],[18,-116],[75,-137],
    [44,-92],[21,-74],[60,-65],[86,-77],[96,-73],[125,-75],[93,-66],
    [64,-53],[6,-50],[-54,-24],[-81,-29],[-43,-50],[-50,-78],[-93,-89]];
  const path=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,0,18,3,7,14,17];
  let g;
  const cap=x=>Math.min(1,Math.max(0,x));
  const ease=x=>cap(x)**2*(3-2*cap(x));
  function pose(x,y,f,a=0,s=1) {
    g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f();g.restore();
  }
  function ramp(x,y,u,v,colors) {
    const gradient=g.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));return gradient;
  }
  function ink(color,line) {
    if(line){g.strokeStyle=color;g.lineWidth=line;g.stroke();}
    else {g.fillStyle=color;g.fill();}
  }
  function p(color,line,...coords) {
    g.beginPath();
    for(let i=0;i<coords.length;i+=2) g.lineTo(coords[i],coords[i+1]);
    ink(color,line);
  }
  function oval(x,y,r,h,color,line=0,angle=0,a=0,b=tau) {
    g.beginPath();g.ellipse(x,y,r,h,angle,a,b);ink(color,line);
  }
  function dot(x,y,r,c,l=0){oval(x,y,r,r,c,l);}
  function glow(x,y,r,c,power=1) {
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,c);light.addColorStop(.28,c+'70');light.addColorStop(1,c+'00');
    g.save();g.globalAlpha*=power;g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
  }
  function star(x,y,r,c=ivory){
    p(c,0,x-r,y,x-r*.19,y-r*.2,x,y-r*1.32,x+r*.19,y-r*.2,x+r,y,x+r*.19,y+r*.2,x,y+r*1.32,x-r*.19,y+r*.2);
  }
  function stud(x,y,r=5) {
    dot(x,y,r+1.4,night);dot(x,y,r,ramp(x,y-r,x,y+r,bronze));
    p('#452522',r*.27,x-r*.52,y+r*.4,x+r*.52,y-r*.4);
  }
  function spindle(x,y,w,h,colors=bronze) {
    const f=ramp(x,y,x+w,y,colors);
    g.fillStyle=f;g.fillRect(x,y,w,h);oval(x+w/2,y+h,w/2,Math.min(4,w*.1),f);
    oval(x+w/2,y,w/2,Math.min(4,w*.1),ramp(x,y-4,x,y+4,[ivory,gold,'#92512b']));
  }
  function plinth(w,light){
    oval(0,110,w+9,12,'#000d1a80');
    spindle(-w,97,2*w,11);spindle(4-w,90,2*w-8,10,blue);
    spindle(7-w,87,2*w-14,4);
    for(let i=-3;i<=3;i++) {
      const x=i*(w-13)/3;
      dot(x,96,2.6,night);dot(x,96,1.65,i+3<light*7?teal:gold);
    }
  }
  function hub(x,y,r,power) {
    dot(x,y,r+2,night);dot(x,y,r,ramp(x-r,y-r,x+r,y+r,bronze));
    dot(x,y,r*.77,'#17364a');dot(x,y,r*.56,gold,1.4);
    dot(x,y,r*.34,power>.5?teal:'#198391');
    if(power) glow(x,y,r*1.7,teal,power*.7);
    star(x,y,r*.45);
  }
  function stand(q) {
    plinth(60,q);
    for(const side of [-1,1]){
      p(night,15,side*46,88,side*9,27);
      p('#a06430',11,side*46,88,side*9,27);
      p(ivory,2,side*46-3,87,side*9-3,27);
    }
    spindle(-16,24,32,60,blue);spindle(-22,77,44,9);
    spindle(-19,49,38,6);spindle(-24,31,48,10);
    for(let i=0;i<5;i++) p(gold,1,-4,60+i*3,i%2?1:6,60+i*3);
  }
  function tube(x,w,r,colors=bronze) {
    const f=ramp(0,-r,0,r,colors);
    oval(x,0,r*.29,r,f);
    g.fillStyle=f;g.fillRect(x,-r,w,r*2);
    oval(x+w,0,r*.29,r,f);
    p('#ffe2a288',1,x,-r+.5,x+w,-r+.5);
    p('#150e16cc',1,x,r,x+w,r);
  }
  function lens(x,r,q) {
    oval(x,0,.33*r,r,night);
    oval(x+.8,0,r*.275,r*.9,ramp(x-5,-r,x+3,r,glass));
    oval(x+1,-r*.1,r*.18,r*.63,'#ceffff87',1.5,.02,pi*.6,pi*1.49);
    if(q>0){
      glow(x+2,0,r*1.9,teal,.58*q);
      star(x+3,0,r*.33*q,ice);
    }
  }
  function scope(q,big=false) {
    stand(q);
    const angle=big?-.04-q*.72:-.19-q*.29;
    pose(0,14,()=>{
      const reach=big?2:14*q;
      tube(-108-reach,36+reach,8,blue);
      tube(-110-reach,7,12);
      tube(-85,45,13);
      for(let i=0;i<7;i++)tube(-78+i*4,1.25,13.3,blue);
      tube(-54,111,22,blue);
      for(const x of [-54,-40,20,49])tube(x,5,25);
      tube(54,30+reach,23);
      tube(75+reach,15,28,blue);tube(86+reach,6,31);
      lens(93+reach,28,q);
      for(let i=0;i<13;i++)p(ivory,.8,-32+i*3.6,15,-32+i*3.6,i%3?11:7);
      if(big){
        p('#612c16',6,-28,-17,-28,-38,29,-38,29,-18);
        p(gold,3,-28,-17,-28,-38,29,-38,29,-18);
        pose(0,-38,()=>{tube(-55,107,6);tube(-62,12,5,blue);tube(33,17,8,blue);tube(50,6,10);lens(56,9,q);});
      }else{
        pose(-17,-26,()=>{tube(-17,35,5);tube(-4,10,7,blue);});
      }
      if(!big){
        const x=127;
        const color=q>.65?teal:ivory;
        dot(x,0,17-6*q,color,1.3);
        for(let j=0;j<4;j++)pose(x,0,()=>p(color,1.5,7,0,21,0),j*pi/2);
        star(x,0,3+6*q);
        glow(x,0,18,teal,.83*q);
      }
    },angle,big?1.08:.92);
    hub(0,17,18,q);
    stud(-22,64,5.5);
  }

  function mirrorYoke(q) {
    stand(q);
    p(night,16,-62,0,-39,44,37,44,63,0);
    p(gold,10,-62,0,-39,44,37,44,63,0);
    p('#71401f',5,-62,0,-39,44,37,44,63,0);
    pose(-63,0,()=>tube(0,126,5));
    pose(0,-6,()=>{
      const tilt=.74-q*1.32;
      pose(0,0,()=>{
        const half=43-20*q;
        oval(-9,4,half+4,71,ramp(-45,-54,42,56,bronze));
        oval(0,0,half+1,70,night);
        oval(0,0,half,69,ramp(-25,-66,20,65,bronze),6);
        oval(0,0,half-4,62,ramp(-18,-61,22,62,glass));
        oval(-1,-3,half-8,53,'#d3fffa92',3,0,pi*.78,pi*1.43);
        for(const y of [-64,64])stud(0,y,5);
      },tilt);
      if(q){
        g.globalAlpha=q;
        p('#7effed44',13,-118,0,0,0,42,-102);
        p(ice,3,-118,0,0,0,42,-102);
        glow(0,0,39,teal);star(0,0,12);
      }
    });
    for(const x of [-62,62])hub(x,0,12,q);
    hub(0,43,13,q);
  }
  function dome(q){
    plinth(96,q);
    spindle(-80,22,160,60,blue);
    for(let i=-4;i<=4;i++){
      const x=i*16;
      p(night,9,x,43,x,68);
      p(i+4<q*9?'#ffce76':'#38627a',5,x,46,x,65);
      if(q>0)glow(x,56,13,'#ffbc65',q*.48);
    }
    spindle(-86,72,172,9);
    if(q>.24){
      // The front drum hides the shaft. Keep it vertical until the objective
      // has cleared the shutters, then tip it on the central bearing.
      g.save();
      g.beginPath();g.rect(-94,-150,188,169);g.clip();
      const height=130-117*ease((q-.24)/.76);
      const aim=.065*ease((q-.84)/.16);
      pose(0,height,()=>{
        tube(-26,120,14,blue);tube(44,45,16);tube(81,19,19,blue);tube(99,7,20);lens(106,19,q);
      },-pi/2+aim);
      g.restore();
    }
    for(const side of [-1,1]) {
      pose(side*q*33,20,()=>{
        g.scale(side,1);
        g.beginPath();g.moveTo(0,0);g.lineTo(0,-83);g.bezierCurveTo(47,-83,81,-48,82,0);g.closePath();
        ink(ramp(0,-87,side*5,0,['#dce5cb','#589a9a','#214760','#0e293e','#071226']));
        ink(gold,2.6);
        for(let i=1;i<5;i++){
          oval(0,0,i*16.1,81,'#08223a',3,0,-pi/2,0);
          oval(0,0,i*16.1-1,80,'#e4f3cd90',1.1,0,-pi/2,0);
        }
        p('#542e18',8,2,-82,2,0);p(gold,3,1,-82,1,0);
        for(let i=0;i<5;i++)stud(4,-12-14*i,2.1);
      });
    }
    spindle(-94,19,188,11);spindle(-89,29,178,7,blue);
    hub(0,25,10,q);
  }
  function sphere(x,y,r,c,q) {
    const tone=g.createRadialGradient(x-r*.36,y-r*.46,1,x,y,r*1.09);
    tone.addColorStop(0,'#fff5db');tone.addColorStop(.32,c);tone.addColorStop(.9,'#132739');tone.addColorStop(1,c);
    dot(x,y,r,tone);dot(x,y,r,c,1);
    if(q) {glow(x,y,r*2.6,c,q*.74);star(x-2,y-3,5*q);}
  }
  function binary(q){
    plinth(68,q);spindle(-15,5,30,80,blue);spindle(-25,72,50,10);
    const a=-1.95+q*1.95, b=.87+q*(pi-.87);
    pose(0,-6,()=>{
      for(const i of [-1,1])oval(0,0,107,42,'#bc955f',2.5,i*.59);
      for(const [angle,r,c] of [[a,80,'#ffb858'],[b,67,'#68edfa']]){
        pose(0,0,()=>{
          tube(0,r,4);tube(r-18,15,7,blue);
          sphere(r,0,19,c,q);
        },angle);
      }
      if(q>.92){p(ivory,1.3,-68,0,79,0);glow(0,0,58,ivory,.55);}
      hub(0,0,20,q);
    });
  }
  function armillary(q) {
    plinth(55,q);spindle(-12,32,24,53);spindle(-25,78,50,7,blue);
    pose(0,-12,()=>{
      p(bronze[1],5,-32,95,32,-95);
      for(const s of [-1,1])stud(32*s,-95*s,6);
      const bands=[[86,86,0],[85,35,-.86+q*2.72],[89,34,.84-q*2.72],[105,25,-.23+q*.55]];
      const band=(start,end)=>{
        for(const [w,h,a] of bands){
          oval(0,0,w,h,night,10,a,start,end);
          oval(0,0,w,h,ramp(-35,-81,64,76,bronze),7,a,start,end);
          oval(0,0,w-2,h-2,ivory,1.1,a,start,end);
        }
      };
      band(pi,tau);sphere(0,0,35,'#20c8c2',q);
      oval(0,0,35,13,'#ffffd69e',1.3,.53);
      oval(0,0,11,35,'#ffffd69e',1.3,.53);
      band(0,pi);
      for(let i=0;i<4;i++)pose(0,0,()=>hub(87,0,7,q),q*pi*.75+i*pi/2);
    });
  }
  function base(){
    const dark=g.createRadialGradient(0,0,50,0,0,154);
    dark.addColorStop(0,'#030e20eb');dark.addColorStop(.7,'#0a2137ad');dark.addColorStop(1,'#07142500');
    dot(0,0,154,dark);
    for(const r of [121,125,138])dot(0,0,r,'#e8d9a771',r===125?1.7:1);
    for(let i=0;i<96;i++)pose(0,0,()=>{
      const major=i%8===0;
      p(major?gold:'#a0bac183',major?1.8:1,127,0,major?137:131,0);
      if(i%24===0)star(138,0,7);
    },i*tau/96);
    for(const a of [-2,-.61,1.14,2.17])dot(131*Math.cos(a),131*Math.sin(a),3,ivory);
  }
  function constellation(progress){
    if(!progress)return;
    const n=(path.length-1)*progress;
    for(let j=0;j<n;j++){
      const [x,y]=chart[path[j]], [xx,yy]=chart[path[j+1]];
      const f=Math.min(1,n-j);
      p('#6cffe944',5,x,y,x+(xx-x)*f,y+(yy-y)*f);
      p(ice,1.5,x,y,x+(xx-x)*f,y+(yy-y)*f);
      glow(x,y,9,teal,.76);star(x,y,j%4?3.1:5.3,ivory);
    }
  }
  function create(canvas){
    const back=document.createElement('canvas');
    let size, last, frame;
    function draw(index,solved,age,quiet){
      const w=Math.max(1,Math.round(canvas.clientWidth*Math.max(2,Math.min(devicePixelRatio,3))));
      if(size!==w){
        size=w;last=null;
        canvas.width=canvas.height=back.width=back.height=w;
        g=back.getContext('2d',{willReadFrequently:true});
        g.setTransform(w/320,0,0,w/320,w/2,w/2);base();
      }
      const q=solved?(quiet?1:ease(age/880)):0;
      const bird=solved && index===5?(quiet?1:ease((age-560)/1200)):0;
      const key=[index,q,bird].join('/');
      if(key===last)return;
      last=key;
      frame=canvas.getContext('2d',{willReadFrequently:true});g=frame;
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,w);
      g.drawImage(back,0,0);
      g.setTransform(w/320,0,0,w/320,w/2,w/2);g.lineCap=g.lineJoin='round';
      if(q)glow(0,0,130,teal,.21*q);
      const paint=[scope,mirrorYoke,dome,binary,armillary,()=>scope(q,true)][index];
      pose(0,bird*33,()=>paint(q),0,1-bird*.23);
      constellation(bird);
      if(bird)glow(0,-68,103,ice,bird*.17);
      canvas.dataset.phase=solved?(q===1 && (index!==5 || bird===1)?'restored':'moving'):'idle';
      canvas.dataset.stars=bird===1?'linked':'off';
    }
    return draw;
  }
  // A small engraved silhouette for every instrument stays in the progress rail.
  function stamp(canvas,i,complete,current){
    if(canvas.width!==84)canvas.width=canvas.height=84;
    g=canvas.getContext('2d',{willReadFrequently:true});
    g.setTransform(3,0,0,3,42,42);g.clearRect(-14,-14,28,28);
    g.lineJoin=g.lineCap='round';
    const color=complete?teal:current?ivory:'#819bac';
    dot(0,0,12.5,complete?'#124343':current?'#4c3922':'#071f32');
    dot(0,0,12.5,color,current?1.7:.8);
    const line=(...args)=>p(color,1.35,...args);
    if(i===0||i===5){
      line(-4,7,0,0,4,7);
      pose(0,-1,()=>{
        line(-8,0,7,0);p(color,3.5,-4,0,6,0);line(6,-3,6,3);
        if(i===5)line(-4,-4,4,-4);
      },i?-.83:-.44,.95);
    }
    if(i===1){oval(0,-1,4,7,color,1.5,.72);line(-7,1,-4,6,4,6,7,1);}
    if(i===2){oval(0,0,7.5,6.5,color,1.6,0,pi,tau);line(-8,0,8,0,6,5,-6,5,-8,0);line(0,-6,0,0);}
    if(i===3){oval(0,0,9,4,color,1,.42);dot(-5,-2,2.5,color);dot(6,2,2.5,color);}
    if(i===4){dot(0,0,7.4,color,1.25);oval(0,0,9,3.6,color,1.3,-.45);oval(0,0,7.4,3.2,color,1,1.13);}
  }
  return {create,stamp};
})();
