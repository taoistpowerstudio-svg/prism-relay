// Coordinates are local to the instrument. A cell is 100 units across.
window.OpticsArt = (function () {
  'use strict';
  const pi = Math.PI, tau = 2 * pi;
  const brass = '#efc987', mint = '#90f8e7', white = '#f3ffff';
  const beams = [
    ['#ff9229','#ffc150','#fff8ce'],
    ['#00bcca','#4ce9ff','#d4ffff'],
    ['#c461ff','#ee97ff','#fff1ff']
  ];
  let g;
  function enter(canvas, units, density = 2) {
    const pixels = Math.max(1,Math.round(canvas.getBoundingClientRect().width * Math.min(3, Math.max(devicePixelRatio,density))));
    if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
    // Prefer CPU backing for small geometric surfaces, including pixel readback
    // during offline tests. Keep the same shapes and pixel density on both paths.
    g = canvas.getContext('2d',{willReadFrequently:true});
    g.setTransform(pixels/units,0,0,pixels/units,0,0);
    g.clearRect(0,0,units,units);
    g.lineJoin = g.lineCap = 'round';
  }
  function at(x,y,draw,rotation=0) {
    g.save(); g.translate(x,y); g.rotate(rotation); draw(); g.restore();
  }
  function gradient(from, to, ...colors) {
    const ink = g.createLinearGradient(...from,...to);
    colors.forEach((c,i) => ink.addColorStop(i/(colors.length-1),c));
    return ink;
  }
  function fill(color) { g.fillStyle = color; g.fill(); }
  function stroke(color, width) { g.strokeStyle = color; g.lineWidth=width; g.stroke(); }
  function poly(points,color,width) {
    g.beginPath();
    for (let i=0; i<points.length; i+=2) g.lineTo(points[i],points[i+1]);
    if (width) stroke(color,width); else { g.closePath(); fill(color); }
  }
  function ring(radius, color, width, start=0, end=tau) {
    g.beginPath(); g.arc(0,0,radius,start,end);
    if (width) stroke(color,width); else fill(color);
  }
  function jewel(x,y,r,color,width) {
    poly([x-r,y,x,y-r,x+r,y,x,y+r,x-r,y],color,width);
  }
  function sparkle(x,y,r,color) {
    poly([x-r*.76,y,x-r*.17,y-r*.18,x,y-r,x+r*.17,y-r*.18,x+r*.76,y,x+r*.17,y+r*.18,x,y+r,x-r*.17,y+r*.18],color);
  }
  function glow(x,y,r,color,power=1) {
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(.48,color+'5c');
    light.addColorStop(1,color+'00');
    g.save(); g.globalAlpha *= power; g.fillStyle=light;
    g.fillRect(x-r,y-r,2*r,2*r); g.restore();
  }
  function repeat(count,draw) {
    g.save();
    for(let i=0;i<count;i++){ draw(i); g.rotate(tau/count); }
    g.restore();
  }
  function shell(a, b, radius, color, width) {
    const n=b-a;
    g.beginPath(); g.roundRect(a,a,n,n,radius);
    if(width) stroke(color,width); else fill(color);
  }

  function trim(canvas, size, won) {
    enter(canvas,1000);
    const rim = gradient([0,0],[870,1000],'#fae6a7','#775636','#ffd98b','#a17743','#68513e','#dfb46b');
    shell(4,996,38,'#051321');
    shell(5,995,38,rim,3);
    shell(9,991,35,gradient([0,0],[0,990],'#36505b','#172f3b','#0b1826'));
    shell(15,985,29,'#07202a',2);
    shell(18,982,25,won?'#63edce':'#b39160',1.3);
    shell(26,974,16,'#061320');
    shell(32,968,4,won?mint:rim,3);
    at(500,500,()=>repeat(4,()=>{
      g.save(); g.translate(-500,-500);
      for(let i=0;i<=size*10;i++) {
        const x=34+932*i/(size*10);
        if(x<65 || x>935) continue;
        const major = i%10 === 0;
        poly([x,30,x,major?18:i%5===0?21:26],major?brass:'#bca070a8',major?2:1.2);
      }
      poly([12,119,12,38,38,12,119,12],rim,3);
      poly([11,86,11,34,34,11,86,11,68,22,44,22,22,44,22,68],rim);
      jewel(24,24,21,'#785537');
      jewel(24,24,18,brass,2);
      jewel(24,24,15,'#0b2831');
      jewel(24,24,9,won?white:'#54caba');
      poly([15,24,24,15,24,24],'#c6fff1');
      for(const x of [155,845]) {
        at(x,12,()=>{ ring(4.6,'#040e16');ring(3,'#be9458');poly([-1,2,1,-2],'#452c1a',1.4); });
      }
      poly([438,8,465,19,485,19,500,30,515,19,535,19,562,8],'#081b27');
      poly([413,10,456,10,467,19,485,19,500,31,515,19,533,19,544,10,587,10],brass,2);
      jewel(500,16,8,won?mint:brass);
      g.restore();
    }));
  }

  const alloy=['#704122','#efb96a','#fff1bd','#b97632','#512c1f','#e7af66'];
  const steel=['#122538','#6aabb8','#f1fff6','#73959d','#16243b','#375a69'];
  function socket() {
    at(0,3,()=>ring(41,'#020b14'));
    ring(40,gradient([-29,-30],[27,30],...alloy));
    ring(38.6,gradient([0,-41],[6,41],'#648698','#2f5669','#0d2234'));
    ring(36,'#031628'); ring(32,'#386376',1.6);
    ring(30,gradient([-18,-34],[20,34],'#091725','#203949'));
    repeat(4,()=>{
      ring(36,'#cead72',1.6,-.29,.29);
      for(let j=-2;j<3;j++)at(0,0,()=>poly([j?30:28,0,32,0],j?'#809ca4':brass,1.1),j*.14);
      jewel(36,0,2.3,'#ffe2a7');
    });
  }
  function mirror(angle,contacts=[]) {
    at(0,0,()=>{
      // A recessed dark backing, bevels, dichroic coating, and two brass shoes.
      poly([-44,0,-39,13,39,13,44,0],'#020912af');
      poly([-41,-8,41,-8,41,10,-41,10],gradient([-40,0],[40,0],...alloy));
      poly([-39,-7,39,-7,39,8,-39,8],gradient([-35,0],[37,0],'#2b76a0','#aefffa','#33d3ee','#edf1ff','#a0dfff','#4a8cb2'));
      poly([-38,4,38,4,38,8,-38,8],gradient([-38,0],[36,0],'#0d5899','#1aacc9','#3d6dce','#493d84','#1683af'));
      poly([-39,-6,39,-6],white,1.6);
      poly([-38,4,38,4],'#dcfffc',1);
      for(const x of [-24,13]) {
        poly([x-9,3,x-2,-5,x+6,-5,x-2,3],'#ffffffbb');
        poly([x+2,3,x+10,-5],'#eafffc',1.6);
      }
      for(const x of [-40,40]) {
        at(x,0,()=>{
          g.beginPath();g.roundRect(-5.6,-12,11.2,24,3.5);fill(gradient([0,-12],[0,12],...alloy));stroke('#58351b',1);
          poly([-4,-8,-4,7],'#ffe7b5',1.2);
          ring(3.7,'#512b17');ring(2.9,gradient([0,-3],[1,3],...alloy));
          poly([-1.3,1.2,1.3,-1.2],'#492c16',.85);
        });
      }
      // Each side catches the colour of the actual incident beam.
      for(const {i,dx,dy} of contacts) {
        const side=Math.sign(dy*Math.cos(angle)-dx*Math.sin(angle)) || 1;
        const offset=(dx*Math.cos(angle)+dy*Math.sin(angle))*6;
        glow(offset,side*7,16,beams[i][1],.78);
        poly([-13,side*7,13,side*7],beams[i][2],1.65);
        sparkle(offset,side*7,5,beams[i][2]);
      }
    },angle);
  }

  function source(dir, i) {
    const [dark,color,core]=beams[i];
    at(0,0,()=>{
      glow(0,0,66,dark,.31);
      ring(38,'#020b19');
      ring(36,gradient([-25,-25],[24,25],...alloy),4);
      ring(33,'#122538');
      repeat(16,j=>poly([28,0,j%4?30:33,0],brass,1.2));
      ring(26,'#070f1e');ring(25,color,2);
      ring(22,gradient([-5,-22],[6,22],'#63858b','#182532','#040e1f'));
      glow(0,0,30,dark,.73);
      poly([-12,-18,20,0,-12,18],color);
      poly([-10,-13,15,0,-10,13],core);
      poly([-10,-13,15,0,-10,-4],white);
      for(const sign of [-1,1]){
        poly([24,sign*7,40,sign*6,40,sign*11,30,sign*14],gradient([26,0],[41,0],...alloy));
        poly([24,sign*7,40,sign*6],core,1.25);
      }
      glow(37,0,19,color,.8);sparkle(37,0,8,core);
    },{E:0,S:1,W:2,N:3}[dir]*pi/2);
  }
  function target(lit) {
    glow(0,0,lit?85:56,'#24e8bd',lit?.56:.15);
    ring(37,'#031426');
    ring(35,gradient([-26,-25],[28,30],...steel),2.2);
    ring(29,'#1c3f4a',6);
    ring(23,gradient([0,-22],[0,23],...(lit?['#e0ffed','#0ce4c4','#8affeb']:['#4b8493','#122e43','#061424','#26536a'])));
    ring(19,'#d8faff77',1.3,pi*1.1,pi*1.63);
    repeat(4,()=>{
      ring(29,lit?white:'#5ee2c7',4.2,.17,pi/2-.17);
      jewel(35,0,5,gradient([29,0],[40,0],...alloy));jewel(35,0,2.6,lit?white:mint);
    });
    if(lit) {
      glow(0,0,42,'#65ffdc',.76);
      sparkle(0,0,25,'#0f7969');sparkle(0,0,20,white);
      repeat(8,()=>poly([42,0,47,0],'#afffea',1.7));
    } else {
      jewel(0,0,12,'#80bcbd',1.8);jewel(0,0,4,'#8ac5c4');
    }
  }
  function wall() {
    shell(-42,42,9,'#020f1b');
    shell(-40,40,8,gradient([0,-40],[10,40],'#627d8d','#374f66','#1b3249'));
    shell(-35,35,6,'#1a2f42');
    shell(-32,32,5,gradient([0,-30],[0,32],'#354d63','#263d51'));
    for(let i=-1;i<=1;i++) poly([-10+i*11,14,10+i*11,-14],'#142939',4);
    repeat(4,()=>jewel(34,34,2,'#8499a3'));
  }
  function grid(n) {
    const side=n*100;
    g.fillStyle=gradient([0,0],[side*.4,side],'#142f43','#0b2032','#0b192b');
    g.fillRect(0,0,side,side);
    for(let r=0;r<n;r++) for(let c=0;c<n;c++) {
      at(c*100+50,r*100+50,()=>{
        shell(-49,49,6,'#03142493');
        shell(-48,48,5,gradient([0,-48],[6,49],'#ffffff0c','#457e8e0a','#10273711'));
        poly([-42,-47,42,-47],'#a6ecff16',1);
        jewel(0,0,2,'#70a1af48');
      });
    }
    for(let i=1;i<n;i++) {
      poly([0,i*100,side,i*100],'#4b718272',1.25);
      poly([i*100,0,i*100,side],'#4b718272',1.25);
      for(let j=1;j<n;j++) at(i*100,j*100,()=>{
        poly([-4,0,4,0],'#6e95a7b0',1.3); poly([0,-4,0,4],'#6e95a7b0',1.3);
      });
    }
  }

  function place(items,draw) {
    items.forEach(([r,c,value],i)=>at(50+100*c,50+100*r,()=>draw(value,i)));
  }
  function light({points,end},i) {
    const [dark,color,core]=beams[i];
    const line=points.flatMap(([r,c])=>[c*100+50,r*100+50]);
    for(const [w,a] of [[55,'04'],[42,'08'],[34,'0b'],[28,'10'],[23,'16'],[19,'20'],[16,'2a'],[13,'38'],[11,'45'],[9,'52']])
      poly(line,dark+a,w);
    poly(line,color,5.8); poly(line,core,2.7);
    if (end==='edge') {
      const [x,y]=line.slice(-2);
      glow(x,y,20,color,.83); sparkle(x,y,9,core);
    }
  }

  // Two opposing beams can use exactly the same corridor. Split only the
  // painted cores so neither hides the other. The engine still traces centers.
  function pairedRays(paths) {
    const segments=new Map(), shift=paths.map(()=>[]), cores=[];
    for(const [i,{points}] of paths.entries()) {
      for(let k=0;k<points.length-1;k++) {
        const [r,c]=points[k], [rr,cc]=points[k+1];
        const a=r*32+c, b=rr*32+cc;
        const key=a+':'+b;
        const reverse=segments.get(b+':'+a);
        const part={i,k,r,c,rr,cc};
        if(reverse && reverse.i!==i){
          for(const s of [reverse,part]){
            const dx=s.cc-s.c, dy=s.rr-s.r;
            const ox=-dy*3.6, oy=dx*3.6;
            shift[s.i][s.k]=[ox,oy];
            const beam=[50+s.c*100+ox,50+s.r*100+oy,50+s.cc*100+ox,50+s.rr*100+oy];
            cores.push({beam,palette:beams[s.i]});
          }
        }
        segments.set(key,part);
      }
    }
    for(const {beam} of cores)poly(beam,'#06192b',7.2);
    for(const {beam,palette} of cores)poly(beam,palette[1],5.6);
    for(const {beam,palette} of cores)poly(beam,palette[2],1.8);
    return shift;
  }
  // A continuous, straight overpass differentiates a crossing from a reflection.
  function contacts(level,paths) {
    const hits=level.mirrors.map(()=>[]);
    const crossings=new Map();
    const angles=level.targets.map(()=>[]);
    paths.forEach(({points,end},i)=>{
      for(let k=1;k<points.length;k++){
        const [r,c]=points[k], [prevR,prevC]=points[k-1];
        const dx=prevC-c,dy=prevR-r;
        const x=c*100+50,y=r*100+50;
        const index=level.mirrors.findIndex(m=>m[0]===r && m[1]===c);
        if(index!==-1){hits[index].push({i,dx,dy});continue;}
        if(k===points.length-1){
          if(end==='edge'||end==='loop')continue;
          const angle=Math.atan2(dy,dx);
          const target=level.targets.findIndex(([tr,tc])=>tr===r&&tc===c);
          if(target!==-1) angles[target].push(angle);
          at(x,y,()=>{
            const d=end==='wall'?42:36;
            const [dark,color,core]=beams[i];
            glow(d,0,30,color,.55); glow(d,0,12,core,.73);
            if(end==='wall'){
              poly([d,-13,d,13],dark,3);poly([d+1,-7,d+1,7],core,2);
            } else ring(d,color,2,-.3,.3);
            sparkle(d,0,6,core);
          },angle);
          continue;
        }
        const pos=r*level.size+c;
        if(crossings.has(pos)&&crossings.get(pos)!==dx*dx){
          at(x,y,()=>{
            poly([-7,0,7,0],'#071529bf',10);
            poly([-14,0,14,0],beams[i][1],5.8);
            poly([-19,0,19,0],beams[i][2],2.7);
          },Math.atan2(dy,dx));
        }
        crossings.set(pos,dx*dx);
      }
    });
    return {hits,angles};
  }
  function dial(x,y,accent,time,mark) {
    at(x,y,()=>{
      ring(45,accent,2.6,.34,2.56); ring(45,accent,2.6,pi+.34,pi+2.56);
      repeat(2,()=>poly([-34,33,-44,21,-30,23],accent));
      if(mark) repeat(2,()=>jewel(45,0,4.8,accent));
    },time);
  }

  function renderer(canvas) {
    const cache=document.createElement('canvas'), floor=document.createElement('canvas');
    let units, state, result, hit, oldLevel, lanes;
    // A fresh 300 x 150 canvas can already match the board's width.
    const needsResize=sheet=>sheet.width!==canvas.width || sheet.height!==canvas.height;
    function layer(sheet) {
      if(needsResize(sheet)) {
        sheet.width=canvas.width;
        sheet.height=canvas.height;
      }
      g=sheet.getContext('2d',{willReadFrequently:true});
      const scale=sheet.width/units;
      g.setTransform(scale,0,0,scale,0,0);
      g.lineJoin=g.lineCap='round';
    }
    function rebuild(next, paths) {
      state=next; result=paths;
      const {level}=state;
      units=level.size*100;
      enter(canvas,units,1.5);
      if(oldLevel!==level || needsResize(floor)) {
        layer(floor);
        grid(level.size);place(level.mirrors,socket);
        oldLevel=level;
      }
      layer(cache);
      g.drawImage(floor,0,0,units,units);
      result.paths.forEach(light);
      lanes=pairedRays(result.paths);
      place(level.walls,wall);
      place(level.sources,source);
      place(level.targets,(_,i)=>target(result.lit.includes(i)));
      hit=contacts(level,result.paths);
    }
    function frame(t,ui) {
      g=canvas.getContext('2d');
      g.drawImage(cache,0,0,units,units);
      const {mirrors,targets}=state.level;
      if(!ui.quiet) result.paths.forEach(({points,end},i)=>{
        for(let k=0;k<points.length-1;k++){
          const [r,c]=points[k], [rr,cc]=points[k+1];
          const f=(t*.00135+i*.27)%1;
          const lane=lanes[i][k];
          const x=(c+(cc-c)*f)*100+50+(lane?lane[0]:0), y=(r+(rr-r)*f)*100+50+(lane?lane[1]:0);
          const alpha=Math.sin(pi*f);
          if ((k===0 && f<.4) || (k===points.length-2 && end!=='edge' && f>.6)) continue;
          g.save();g.globalAlpha=alpha*.87;
          glow(x,y,10,beams[i][2],.65);
          poly([x-(cc-c)*11,y-(rr-r)*11,x,y],white,3.2);
          g.restore();
        }
      });
      // A stationary pointer must not add a second selection after an arrow key.
      const selection=ui.cursor>=0?ui.cursor:ui.hover;
      place(mirrors,(_,i)=>{
        const selected=i===selection;
        const hinted=i===ui.hint;
        const intro=mirrors.length===1 && !state.history.length;
        const elapsed=ui.swing;
        const animate=!ui.quiet && elapsed<1 && ui.from[i]!==state.faces[i];
        let angle=state.faces[i]==='/'?-pi/4:pi/4;
        if(animate) {
          angle-=Math.sign(angle)*pi/2*(1-elapsed)**2;
          ring(37+elapsed*13,'#ffdc99'+Math.round(255*(1-elapsed)).toString(16).padStart(2,'0'),2.4);
        }
        if (hinted || selected || intro) {
          if(selected || hinted) glow(0,0,52,hinted?'#f4bb5d':'#5df5e3',.36);
          const spin=ui.quiet?0:Math.sin(t*.003)*.11;
          dial(0,0,hinted?'#ffcf66':selected?mint:'#e7c386',spin,hinted);
          if(hinted) {
            g.save(); g.setLineDash([5,5]); ring(48,'#ffdc97',1.4); g.restore();
          }
        }
        mirror(angle,hit.hits[i]);
        if (selected && !ui.quiet) sparkle(21*Math.cos(angle),21*Math.sin(angle),6,white);
      });
      if(ui.quiet) return;
      place(targets,(_,i)=>{
        if (!result.lit.includes(i)) return;
        const age=Math.max(0,t-ui.litAt[i]);
        if (age<650) {
          const f=age/650;
          for(const start of hit.angles[i]) {
            const spread=Math.min(1,f*1.55)*pi;
            ring(32,white+'bf',3,start-spread,start+spread);
            if(f<.65)for(const a of [start-spread,start+spread])glow(32*Math.cos(a),32*Math.sin(a),13,mint,.83);
          }
          g.globalAlpha=1-f;
          ring(26+40*Math.sqrt(f),mint,3*(1-f)+.5);
          g.rotate(f*.48);
          repeat(10,j=>sparkle(30+(j%2?49:28)*f,0,4*(1-f)+1,j%2?mint:brass));
          g.globalAlpha=1;
        }
        glow(0,0,30,'#ddfff9',.13+.12*Math.sin(t*.004));
      });
      if(result.solved && t>=ui.changed && t-ui.changed<1250) {
        const f=(t-ui.changed)/1250;
        for(let i=0;i<42;i++){
          const x=((i*37.27)%100)*units/100;
          const y=(.98-((i*13)%61)*.01-f*(.16+.09*Math.sin(i)))*units;
          g.globalAlpha=Math.sin(pi*f)*.78;
          sparkle(x,y,2+(i%4),i%2?mint:brass);
        }
        g.globalAlpha=1;
      }
    }
    return {rebuild,frame};
  }
  function sample(canvas,kind) {
    enter(canvas,100);
    at(50,50,()=>[()=>source('E',0),()=>{socket();mirror(-pi/4);},()=>target(false),wall][kind]());
  }
  function icon(canvas,kind) {
    enter(canvas,24);
    const color = ['next','again'].includes(kind)?'#272734':kind==='hint'?brass:kind==='lamp'?mint:'#e1eced';
    const draw=(...args)=>poly(args,color,1.85);
    const curve=(x,y,r,a=0,b=tau)=>at(x,y,()=>ring(r,color,1.85,a,b));
    switch(kind) {
      case 'help':
        g.beginPath();g.moveTo(7.5,8);g.bezierCurveTo(7.5,1,18,2.5,16.6,9);
        g.bezierCurveTo(16,11.5,12,11.2,12,15);stroke(color,2.2);
        at(12,19.2,()=>ring(1.38,color));break;
      case 'fullscreen': case 'exit':
        at(12,12,()=>repeat(4,()=>kind==='exit'?draw(-3,-8,-3,-3,-8,-3):draw(-3,-8,-8,-8,-8,-3)));break;
      case 'close':draw(5,5,19,19);draw(5,19,19,5);break;
      case 'undo':
        draw(8,4,3,9,8,14);g.beginPath();g.moveTo(3,9);g.lineTo(14,9);
        g.bezierCurveTo(19,9,21,12,21,18);stroke(color,1.85);break;
      case 'reset':case 'again':curve(12,12.5,8,-pi*.3,pi*1.41);draw(6,2,10,4.75,7,9);break;
      case 'hint':
        curve(12,10,6.2,2.42,pi*2+.72);draw(7.3,14,9,17,15,17,16.7,14);
        draw(10,21,14,21);sparkle(12,10,3.8,color);break;
      case 'locked':
        curve(12,10,4.3,pi,tau);g.beginPath();g.roundRect(5,10,14,11,2);stroke(color,1.8);draw(12,14,12,16.5);break;
      case 'next':draw(3,12,21,12);draw(14,5,21,12,14,19);break;
      case 'lamp':at(12,12,()=>{ring(8,color,1.6);repeat(4,()=>jewel(9.6,0,2.3,color));jewel(0,0,3.2,color);});break;
      case 'prism':
        at(12,12,()=>{
          ring(9.3,'#f1cd89a8',.48);
          poly([-11,7,0,-10,11,7,0,10],gradient([-5,-8],[5,10],'#dbfff9','#38d9c1','#075262'));
          poly([0,-10,0,4.8,11,7],'#207182');
          poly([-11,7,0,4.8,0,-10],'#94f9df');
          poly([-11,7,0,-10,11,7,0,10,-11,7,0,4.8,11,7],brass,.66);
          poly([-12,.7,-1,-.7,11,-5.5],white,.7);sparkle(-1,-.7,4,white);
        });break;
    }
  }
  return {icon,trim,sample,renderer};
})();
