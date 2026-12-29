// Northern lake. All shapes are drawn here, including the rippled reflection.
// Keep the unlit panorama so that an undo restores the same stars and water.
(function () {
  'use strict';
  const canvas = document.getElementById('night');
  const base = document.createElement('canvas');
  const settings = { alpha: false, willReadFrequently: true };
  const view = canvas.getContext('2d', settings);
  const still = base.getContext('2d', settings);
  const pi = Math.PI, tau = 2 * pi;
  let g, w, h, ratio, seed, cx, cy, scale, waterline, progress = 0;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function stops(paint, colors) {
    colors.forEach((c, i) => paint.addColorStop(i / (colors.length - 1), c));
    return paint;
  }
  const linear = (x, y, a, b, ...colors) => stops(g.createLinearGradient(x,y,a,b), colors);
  const vertical = (top, bottom, ...colors) => linear(0,top,0,bottom,...colors);
  function rect(x, y, dx, dy, ink) {
    g.fillStyle = ink;
    g.fillRect(x,y,dx,dy);
  }
  function finish(ink, width) {
    if (width) {
      g.lineWidth = width;
      g.strokeStyle = ink;
      g.stroke();
    } else {
      g.fillStyle = ink;
      g.fill();
    }
  }
  function poly(points, ink, width) {
    g.beginPath();
    for (const [x,y] of points) g.lineTo(x,y);
    finish(ink,width);
  }
  function oval(x,y,rx,ry,ink,width,from=0,to=tau) {
    g.beginPath();
    g.ellipse(x,y,rx,ry,0,from,to);
    finish(ink,width);
  }
  function halo(x,y,rx,ry,color) {
    g.save();
    g.translate(x,y);
    g.scale(rx,ry);
    const p = g.createRadialGradient(0,0,0,0,0,1);
    p.addColorStop(0,color);
    p.addColorStop(1,color.slice(0,7) + '00');
    rect(-1,-1,2,2,p);
    g.restore();
  }
  function star(x,y,r,color) {
    halo(x,y,r*2.7,r*2.7,color+'53');
    poly([[x,y-r],[x+r*.15,y-r*.14],[x+r*.77,y],[x+r*.15,y+r*.14],
      [x,y+r],[x-r*.15,y+r*.14],[x-r*.77,y],[x-r*.15,y-r*.14]],color);
  }

  // Stack translucent Bezier curtains along the direction of the solar wind.
  // The brightest folds run along the lower edge, never between vertical strips.
  function curtain(nodes, tint, height, power) {
    const paint = linear(0,0,w,0,...tint);
    function edge(t) {
      const shift = (u,v) => [w*u+h*t*height*(.17+.23*u), h*(v-t*height*(1.1-.2*Math.cos(u*17)))];
      const p = nodes.map(([u,v]) => shift(u,v));
      g.beginPath();
      g.moveTo(...p[0]);
      for (let j=1; j<p.length; j+=3) g.bezierCurveTo(...p[j],...p[j+1],...p[j+2]);
    }
    for (let i=0;i<29;i++) {
      const t = i/29;
      edge(t*t);
      g.globalAlpha = power * (.097-.084*t);
      finish(paint, Math.max(2.5,h*height*(.044+.21*t)));
    }
    g.globalAlpha = 1;
  }
  function sky() {
    rect(0,0,w,.76*h,vertical(0,.715*h,'#040d22','#0b2042','#154165','#418098','#efb48c'));
    halo(w*.05,h*.45,h*.6,h*.5,'#207e944f');
    halo(w*.13,h*.57,w*.23,h*.24,'#ffc39f85');
    halo(w*.86,h*.33,w*.25,h*.5,'#113052b9');
    halo(w*.25,h*.15,h*.42,h*.29,'#534c9854');
    halo(w*.935,h*.39,h*.28,h*.25,'#2a6d883a');
    // The aurora has no sharp detail. A reduced opaque layer lets the
    // blended edges diffuse smoothly when it is lifted back into the sky.
    const veil=document.createElement('canvas');
    veil.width=Math.ceil(w*.46);
    veil.height=Math.ceil(h*.23);
    const target=g;
    g=veil.getContext('2d',settings);
    g.setTransform(.46,0,0,.46,0,0);
    rect(0,0,w+3,h,'#000000');
    curtain([[-.07,.25],[.02,.47],[.13,.49],[.156,.354],
      [.171,.281],[.225,.33],[.323,.096],[.42,-.06],[.46,.07],[.62,.02]],
      ['#27deca','#6a8cfe','#5454cc00'],.24,.44);
    curtain([[-.09,.149],[-.003,.17],[.044,.414],[.138,.343],
      [.187,.306],[.14,.264],[.223,.224],[.309,.182],[.325,.003],[.486,-.043]],
      ['#60eab0','#28e5ba66','#1873bd00'],.29,1.25);
    curtain([[-.06,.37],[.075,.46],[.136,.263],[.172,.299],
      [.234,.359],[.263,.232],[.34,.14],[.388,.083],[.41,.012],[.55,-.05]],
      ['#12999f9f','#3bf0bd','#437cc500','#0c96c600','#0c96c600','#0c96c600'],.23,1.12);
    curtain([[.58,-.03],[.716,.088],[.76,.336],[.803,.256],
      [.883,.111],[.938,.445],[1.1,.178]],
      ['#6686e600','#415be200','#5c8adcab','#23afb9','#32d3c6'],.23,.56);
    curtain([[.735,-.03],[.8,.161],[.89,.079],[.927,.28],
      [.956,.444],[1.06,.366],[1.13,.228]],
      ['#82a4f000','#70a7fe00','#465eda00','#3160b22c','#64f1cf'],.28,.68);
    g=target;
    g.save();
    g.globalCompositeOperation='screen';
    // Soften quantization on the upper, nearly transparent folds.
    g.filter='blur(2px)';
    g.drawImage(veil,-5,-5,w+10,h*.5+5);
    g.restore();
    seed = 814;
    for (let i=0;i<w*h/710;i++) {
      const x=rand()*w, y=rand()*h*.58, s=.26+rand()**7;
      g.globalAlpha=(.22+.74*rand())*(1-y/(.63*h));
      oval(x,y,s,s,i%5?'#ceefff':'#ffe7ab');
      if (i%49===0 && y<h*.45) {
        g.globalAlpha = .76;
        star(x,y,2.7+rand()*2.8,i%3?'#dcfffa':'#ffdb9d');
      }
    }
    g.globalAlpha=1;
    // Long mist caught in the last sunlight behind the peaks.
    for (let i=0;i<50;i++) {
      const x=rand()*w, y=h*(.46+.16*rand()), b=w*(.012+rand()*.076);
      const v=(rand()-.5)*h*.016;
      poly([[x-b,y+v],[x-b*.28,y-2],[x+b,y-v],[x+b*.15,y+1.4]],'#ffe5c322');
    }
    if (w < 981 || w/h <= 1.3 || h < 580) return;
    const r = Math.min(28,h*.027);
    g.save();
    g.translate(.861*w,.19*h);
    g.rotate(-.5);
    halo(0,0,r*4.8,r*4.8,'#ffd99341');
    for (const n of [1.45,1.54,2.57]) oval(0,0,r*n,r*n,'#ffe3ac59',.7);
    const t=Math.acos(.31);
    g.beginPath();
    g.arc(0,0,r,t,tau-t);
    g.arc(.62*r,0,r,pi+t,pi-t,true);
    finish(linear(0,-r,0,r,'#ffd48f','#fff8df'));
    for (const a of [.28,1.32,3.92]) star(Math.cos(a)*2.57*r,Math.sin(a)*2.57*r,3.6,'#ffe7ae');
    g.restore();
  }

  function ridge(a,b,n,roughness,points=[]) {
    if (!n) { points.push(a); return points; }
    const m = [(a[0]+b[0])*.5,(a[1]+b[1])*.5+(rand()-.5)*(b[0]-a[0])*roughness];
    ridge(a,m,n-1,roughness,points);
    ridge(m,b,n-1,roughness,points);
    return points;
  }
  // Hand-set silhouettes and cooler broken shadows between the sunlit ridges.
  function peaks(nodes, far) {
    const contour=nodes.map(([u,v])=>[w*u,h*v]);
    const cliff=vertical(h*.42,h*.71,...(far?['#587595','#627d93','#bbaba0']:['#283f63','#355e7d','#568396']));
    const flank=vertical(h*.45,h*.7,...(far?['#798eac','#b5aa9d']:['#467895','#608d9e']));
    const ice=vertical(h*.446,h*.62,...(far?['#ffe1bd','#ddbdd1','#b7bec9']:['#ffdbb3','#93bdc6','#4986a2']));
    const all=[];
    for (let i=1;i<contour.length;i++) ridge(contour[i-1],contour[i],5,.4,all);
    all.push(contour[contour.length-1]);
    poly([...all,[1.12*w,h],[-.12*w,h]],cliff);
    for (let i=0;i<contour.length-1;i++) {
      const pts=all.slice(i*32,i*32+33);
      const lit=pts[0][1]<pts[32][1];
      const peak=pts[lit?0:32];
      const toe=[peak[0]-.036*w,h*.72];
      const face=lit ? flank : cliff;
      if (lit) poly([...pts,[pts[32][0]-.022*w,pts[32][1]+.075*h],
        [pts[32][0]-.047*w,h*.72],toe,[peak[0]-.004*w,peak[1]+.05*h]],face);
      for (let k=0;k<32;k+=2) {
        const [x,y]=pts[k];
        const depth=(.708*h-y)*(.23+.72*rand());
        const dx=depth*(lit?-.16-rand()*.48:-.44-rand()*.65);
        g.globalAlpha=.14+.33*rand();
        poly([pts[k],pts[k+1],pts[k+2],[x+dx*.27,y+depth*.36],[x+dx,y+depth],
          [x+dx*.5,y+depth*.42]],lit?'#173354':'#6a94ae');
      }
      g.globalAlpha=1;
      const snow=[];
      const side=lit ? -.42 : -.96;
      for(let k=0;k<=32;k++) {
        const [x,y]=pts[k];
        const depth=Math.max(0,.587*h-y)*(lit?.58:.35)*(.1+rand()**1.2);
        if(k>0) {
          const drop=Math.min(depth*.67,rand()*depth);
          snow.push([x+side*drop,y+drop]);
        }
        snow.push([x+depth*(side+.2*rand()), y+depth]);
      }
      g.globalAlpha=lit?.68:.33;
      poly([...pts,...snow.reverse()],ice);
      g.globalAlpha=1;
      if (lit) poly(pts,'#ffdab885',.85);
    }
  }
  function hills() {
    seed=991;
    peaks([[-.1,.6],[.032,.44],[.117,.574],[.151,.552],[.185,.565],[.255,.432],
      [.31,.48],[.42,.405],[.56,.55],[.709,.46],[.805,.59],[.873,.537],[.941,.584],[1.06,.392]],true);
    peaks([[-.06,.56],[.014,.495],[.084,.599],[.111,.564],[.148,.607],[.213,.51],[.233,.54],[.301,.455],
      [.46,.586],[.638,.515],[.75,.601],[.796,.569],[.838,.631],[.903,.59],[.928,.624],[.989,.503],[1.09,.633]],false);
    rect(0,.53*h,w,.21*h,vertical(.53*h,.736*h,'#ffcec000','#ec8f7a29','#ffc79c71'));
    for (let i=0;i<3;i++) {
      const edge=[];
      for(let k=0;k<=20;k++) {
        const x=k*w/20, y=(.655+i*.026+.017*Math.sin(k*1.1+i)+.021*rand()-.077*Math.abs(k/10-1)**4)*h;
        if(k) ridge(edge.pop(),[x,y],4,.2,edge);
        edge.push([x,y]);
      }
      poly([...edge,[w,h],[0,h]],['#385971','#254661','#15334b'][i]);
      if (i===2) for (const [x,y] of edge) {
        const d=(2+rand()**2*12)*h/900;
        poly([[x-3,y+3],[x,y-d],[x+3,y+3]],'#15334b');
      }
    }
    rect(0,.586*h,w,.151*h,vertical(h*.586,h*.737,'#0b355000','#29567826','#30748e4b'));
    halo(w*.865,h*.564,w*.183,h*.311,'#031a34e2');
  }

  function pine(x,y,d,ink) {
    g.save();
    g.translate(x,y);
    g.scale(d,d);
    g.rotate((rand()-.5)*.1);
    poly([[-.014,0],[0,-1],[.012,0]],ink);
    for (const s of [1,-1]) {
      g.scale(s,1);
      const spread=.14+.068*rand();
      for (let k=0;k<15;k++) {
        const t=(k+rand())/16, dx=(.07+t)*spread*(.61+.57*rand());
        const y=-.98+t*.81, l=(.06+dx*.53)*(.78+rand()*.42);
        poly([[0,y],[dx*.55,y+l*.68],[dx*.6,y+l*.47],[dx*.77,y+l*.81],
          [dx,y+l*.88],[dx*1.13,y+l],[dx*.69,y+l*.92],[dx*.87,y+l*1.21],
          [dx*.33,y+l*.91],[dx*.41,y+l*1.17],[-.006,y+l*.88]],ink);
      }
    }
    g.restore();
  }
  const dark='#071728', brass='#d5a062';
  const lamps=[];
  function lamp(stage,x,y,r) { lamps.push({stage,x,y,r}); }
  function gallery(left,y,right,step) {
    rect(left,y,right-left,3,dark);
    rect(left,y,right-left,1,'#ad7f53');
    rect(left,y-7,right-left,1,dark);
    for (let i=left;i<=right;i+=step) rect(i-.5,y-7,1,7,dark);
  }
  function dome(x,y,r) {
    g.save();
    g.translate(x,y); g.scale(r/40,r/40);
    const copper=stops(g.createRadialGradient(21,-34,1,0,0,41),
      ['#c6f3da','#5ca7a8','#216383','#164165','#091d38']);
    oval(0,0,40,40,copper,0,pi,tau);
    for(const n of [9,23,33,39]) {
      oval(0,0,n,40,'#06152bbf',2.1,pi,tau);
      oval(1.3,0,n,40,'#b4e5c973',.8,pi,tau);
    }
    oval(0,0,40,40,linear(-40,0,40,0,'#427e88','#eec481','#ffe4b0'),1.7,pi,tau);
    rect(-42,-2,84,7,dark);
    rect(-43,-2,86,1.4,brass);
    rect(-43,3,86,1,'#956d46');
    g.restore();
  }
  // The roof, fork, optical tube and final beam share one coordinate system.
  // The centre of the dome is the origin, with the altitude axis inside it.
  const mount={ y:-73, radius:41, slit:13.8, azimuth:.60, zenith:.61, objective:96 };
  const lateral=Math.sin(mount.azimuth), depth=Math.cos(mount.azimuth);
  const tilt=Math.atan2(-Math.cos(mount.zenith),lateral*Math.sin(mount.zenith));

  // Project two small circles cut by parallel planes through the hemisphere.
  // Start at the silhouette, where each rail first becomes visible.
  function shutterEdge(sign) {
    const offset=mount.slit*sign;
    const rho=Math.sqrt(mount.radius**2-offset**2);
    const first=Math.asin(offset*lateral/(rho*depth));
    return Array.from({length:29},(_,i)=>{
      const a=first+(pi/2-first)*i/28;
      return [offset*depth+rho*lateral*Math.sin(a),-rho*Math.cos(a)];
    });
  }
  const nearRail=shutterEdge(-1),farRail=shutterEdge(1);
  function rail(edge) {
    poly(edge,'#071423',3.6);
    poly(edge,vertical(-40,0,'#fff0bd','#af6b35','#efb96e'),1.65);
  }
  function barrel() {
    const end=mount.objective;
    g.save();g.rotate(tilt);
    const metal=vertical(-10,10,'#825127','#ffdc94','#be803f','#583324','#ae7240');
    rect(2,-8.7,end-11,17.4,'#041221');
    rect(2,-7.8,end-11,15.6,vertical(-8,8,'#a27245','#4b8294','#112f49','#071526','#395268'));
    rect(12,-5.5,end-25,1,'#9dcecc');
    for(const t of [19,47,end-27,end-21]) {
      rect(t-1,-10,5,20,dark);
      rect(t,-9.5,3,19,metal);
    }
    rect(end-18,-11.5,16,23,vertical(-12,12,'#c9884a','#235670','#0b1930'));
    rect(end-16,-8.7,12,1,'#a6ded3');
    rect(end-5,-13,5,26,dark);
    rect(end-4,-13,3,26,metal);
    oval(end,0,2.1,11.5,'#133b4c');
    oval(end+.45,0,1.65,10.8,'#cefff8');
    halo(end,0,12,15,'#6affec76');
    g.restore();
  }
  function mainDome() {
    const {radius:r,y}=mount;
    g.save();g.translate(0,y);
    const rimAngle=Math.asin(mount.slit/(depth*r));
    const slot=new Path2D();
    slot.moveTo(...nearRail[0]);
    slot.arc(0,0,r,1.5*pi-rimAngle,1.5*pi+rimAngle);
    for(const pt of farRail)slot.lineTo(...pt);
    for(let i=nearRail.length-1;i>=0;i--)slot.lineTo(...nearRail[i]);
    slot.closePath();

    // Recess the slot under the shell. The far jamb sits behind the tube.
    dome(0,0,r);
    g.save();g.clip(slot);
    rect(-r,-r,r*2,r,vertical(-r,0,'#162938','#020b15','#040e19'));
    poly(farRail,'#42546a',7);
    poly(farRail,'#714d35',4);
    poly([[2,-1],[6,-19],[13,-21],[25,-1]],'#2c5363');
    g.restore();
    rail(farRail);
    barrel();

    // Cover the lower shaft with a load-bearing fork and the foreground shell.
    g.save();g.clip(slot);
    poly([[5,-1],[10,-16],[18,-16],[25,-1]],linear(6,0,24,0,'#c29867','#345574','#081b2a','#996438'));
    oval(13.5,-14,6.4,6.4,'#06131f');
    oval(13.5,-14,5.4,5.4,vertical(-20,-8,'#ffe5a9','#a9662d','#c58e50'));
    oval(13.5,-14,3.6,3.6,'#173449');
    oval(13.5,-14,1.75,1.75,'#ffda94');
    g.restore();
    g.save();
    g.beginPath();g.moveTo(-r,0);g.arc(0,0,r,pi,1.5*pi-rimAngle);
    for(const pt of nearRail)g.lineTo(...pt);
    g.closePath();g.clip();dome(0,0,r);
    g.restore();
    rail(nearRail);
    rect(-43,-2,86,6,dark);
    rect(-44,-2,88,1.45,brass);
    rect(-44,3,88,1,'#956d46');
    g.restore();
  }
  function lantern(x,y,stage) {
    rect(x-1,y,2,17,dark);
    rect(x-2.5,y-3,5,7,dark);
    poly([[x-4,y-3],[x,y-7],[x+4,y-3]],dark);
    rect(x-1.5,y-2,3,4,'#7c6242');
    lamp(stage,x,y,2);
  }
  function outpost(x,y,r,stage) {
    rect(x-r,y,2*r,-y+4,linear(x-r,0,x+r,0,dark,'#183a51','#0b1d31','#295063'));
    dome(x,y,r+1);
    rect(x-1,y-r-13,2,12,dark);
    oval(x,y-r-14,1.8,1.8,brass);
    lamp(stage,x,y-r-14,1.9);
    for (let i=-2;i<=2;i++) {
      const px=x+i*r*.35;
      rect(px-2.3,y+5,4.6,10,dark);
      rect(px-1.35,y+6,2.7,7,'#285569');
      lamp(stage,px,y+9.5,1.45);
    }
    gallery(x-r-4,y+19,x+r+4,5);
  }
  function observatory(x0=cx,y0=cy,zoom=scale) {
    lamps.length=0;
    g.save();
    g.translate(x0,y0);
    g.scale(zoom,zoom);
    const bank=-x0/zoom;
    // Wind-scoured rock at water level.
    const crag=[[bank,1],[-105,-4],[-82,12],[-59,8],[-44,15],[82,11],[108,19],[99,29],
      [101,37],[89,40],[88,48],[114,52],[119,57],[75,59],[52,61],[-6,59],[-61,62],[bank,58]];
    poly(crag,vertical(7,62,'#061121','#0e2940','#050f1e'));
    for(let i=0;i<27;i++) {
      const x=-92+rand()*198, y=28+rand()*25;
      poly([[x,y],[x+12,y-5],[x+15,y-3],[x+11,y+1],[x+8,y+10],[x-4,y+11]],
        i%3?'#16354a7a':'#030e1d78');
    }
    poly([[103,22],[99,29],[101,37],[89,40],[88,48],[106,52],[69,53],[86,43],[89,31]],'#244357');
    poly([[87,48],[113,52],[119,57],[94,55]],'#1d3b50');
    // Curved approach and the arched masonry below the survey deck.
    rect(-103,0,205,23,'#142940');
    for(let x=-93,i=0;x<100;x+=18,i++) {
      oval(x,13,7,8,dark,0,pi,tau);
      rect(x-7,13,14,13,dark);
      rect(x+7,10,1,13,'#466074');
      rect(x-2,10,4,8,'#2d4352');
      lamp(i<4?1:i<8?2:3,x,14,1.9);
    }
    rect(-98,-23,191,23,dark);
    rect(-89,-24,179,2,'#8e684b');
    outpost(-72,-39,19,2);
    outpost(68,-32,18,3);

    // Main drum. Angled facets and a corbelled rim stand clear of the mountains.
    rect(-41,-72,82,72,linear(-41,0,41,0,'#061529','#194460','#102c42','#061428','#356070'));
    for(let i=-4;i<=4;i++) {
      const x=Math.sin(i*.32)*37;
      rect(x-1.4,-71,2.8,71,'#020f21');
      rect(x+.7,-71,1.2,71,'#41606c');
    }
    for(let i=-3;i<=3;i++) {
      const x=Math.sin((i+.5)*.32)*37;
      rect(x-3.5,-65,7,14,dark);
      rect(x-1.9,-63,3.8,9,'#23546f');
      lamp(5,x,-58.5,1.9);
    }
    for(const x of [-30,-21,21,30]) {
      oval(x,-29,3.4,4,dark,0,pi,tau);
      rect(x-3.4,-29,6.8,19,dark);
      rect(x-1.9,-29,3.8,14,'#355467');
      lamp(4,x,-22,2);
    }
    mainDome();
    gallery(-48,-44,48,6);
    rect(-45,-41,90,3,dark);
    rect(-43,-39,86,1,'#86593c');
    oval(0,-22,14,14,dark);
    for (const r of [10,12]) oval(0,-22,r,r,brass,.9);
    star(0,-22,8,'#b38d61');
    lamp(4,0,-22,3);
    gallery(-108,-2,108,6);
    for (const [x,stage] of [[-104,1],[-44,2],[44,3],[101,1]]) lantern(x,-14,stage);
    for(let i=0;i<14;i++) {
      const x=bank+(rand()*.95)*(-92-bank);
      pine(x,24+rand()*18,51+rand()*91,dark);
    }
    for (let i=0;i<6;i++) pine(94+rand()*12,24+rand()*10,23+rand()*23,dark);
    g.restore();
  }

  function water() {
    const y=waterline;
    rect(0,y,w,h-y,vertical(y,h,'#2e6e83','#103959','#0d2a48','#08182f'));
    halo(w*.862,.812*h,.09*w,h*.16,'#4d9b9d56');
    halo(w*.133,.789*h,.105*w,h*.17,'#79bab781');
  }
  function reflections() {
    const y=waterline;
    // Sample the already painted shore once, with enough headroom for the sky.
    const source=document.createElement('canvas');
    source.width=Math.ceil(w);
    source.height=Math.ceil((h-y)*1.34);
    const frame=source.getContext('2d',{alpha:false,willReadFrequently:true});
    frame.drawImage(base,0,(y-source.height)*ratio,base.width,source.height*ratio,0,0,w,source.height);
    for(let a=0;a<h-y;) {
      const d=a/(h-y), dy=1.4+d*(1+rand()*3);
      const dx=(rand()-.5)*(.004+d*.051)*h;
      g.globalAlpha=.55-d*.43;
      g.drawImage(source,0,source.height-a*1.3-dy*1.3,w,dy*1.3,dx,y+a,w,dy+.6);
      a+=dy;
    }
    g.globalAlpha=1;
    rect(cx+123*scale,y,w,1,'#ffdea875');
    rect(0,y,cx+123*scale,1,'#35829a59');
    // Far shoreline beacons, each with a short track on the water.
    for (let i=0;i<33;i++) {
      const x=w*(.755+.19*rand()), r=.53+rand()**2*.77;
      const z=y-2-rand()*7;
      poly([[x-4,y],[x-4,z-1],[x,z-4],[x+4,z-1],[x+4,y]],'#0c2539a6');
      halo(x,z,6*r,5*r,'#ffb56061');
      rect(x,z,r,r,'#ffde92');
      if (i%3) rect(x-2,z,.8,r,'#ffb65a');
      for (let j=0;j<7;j++) rect(x+rand()*5-2.5,y+2+j*rand()*4,r*2,.75,'#ffe3875c');
    }
    for (let i=0;i<w*1.37;i++) {
      const x=rand()*w, z=.737+rand()**1.5*.263;
      const d=z-.705;
      const moon=Math.abs(x/w-.86)<.01+.24*d;
      rect(x,z*h,2+(1+d*138)*rand(),.4+rand()*d*6,
        moon?'#ffde9c64':i%3?'#79c9ca39':'#030d2c48');
    }
  }
  function headland(right,near) {
    g.save();
    if(right){g.translate(w,0);g.scale(-1,1);}
    const size = Math.min(w*.32,h*.51);
    const trees=near?36:23;
    const ink=near?'#041122':'#0a2134';
    const contour=[];
    for(let i=0;i<=trees;i++) {
      const t=i/trees, x=t*size;
      const y= h*((near?.923:.813)+.231*t+.024*Math.sin(t*6.4)+(rand()-.5)*.015);
      contour.push([x,y]);
      if(t<.72) pine(x,y+6,h*(near?.26:.16)*(rand()**2*.86+.22)*(1-t),ink);
    }
    poly([...contour,[size,h],[0,h]],ink);
    g.restore();
  }

  function illumination(level,mini=false) {
    seed=490;
    g.save();
    g.translate(mini?140:cx,mini?194:cy);
    g.scale(mini?1:scale,mini?1:scale);
    for (const {x,y,r,stage} of lamps) {
      seed=3301 + 719*x + 1927*y;
      if (stage>level) continue;
      const gold=stage<4?'#ffba5a':'#ffd482';
      halo(x,y,8*r,8*r,gold+'4d');
      if(y < -65 || x===0) {
        oval(x,y,r,r,'#fff2ac');
      } else {
        rect(x-r,y-r*1.9,2*r,3.8*r,gold);
        rect(x-r*.52,y-r*1.5,r,2.7*r,'#fff6bb');
      }
      // Reflected light pools lengthen in broken strokes with distance.
      const a=76+rand()*12-y*.66;
      halo(x,a+17,r*5,r*24,gold+'28');
      for (let j=0;j<13;j++) {
        const shift=(rand()-.5)*(.35+j*1.7);
        rect(x+shift-r*1.6,a+j*3.4+rand()*3,.8+rand()*r*5,.45+rand()*1.2,gold+'78');
      }
    }
    if(level>=4) {
      halo(0,-22,27,27,'#ffd55b67');
      star(0,-22,10,'#fff1b8');
    }
    if(level===6 && (mini || !document.getElementById('haven').clientWidth)) {
      g.translate(0,mount.y); g.rotate(tilt); g.translate(mount.objective,0);
      // The portrait inset has only 31 local units beyond the objective.
      const length=mini?23:h*.4/scale;
      const glowRadius=mini?29:58;
      halo(0,0,glowRadius,glowRadius,'#ffe79794');
      for(const [spread,ink] of [[.11,'#ffc85f5c'],[.053,'#ffda8688'],[.016,'#ffebadc2']]) {
        const dx=spread*length;
        poly([[0,-6],[length,-dx],[length,dx],[0,6]],linear(0,0,length,0,ink,'#ffdc8600'));
      }
      poly([[0,0],[length*.79,0]],linear(0,0,length,0,'#fff7c8','#fff9c700'),1.5);
      star(0,0,mini?9:19,'#fff8d4');
      star(length*.79,0,mini?6:17,'#ffebbe');
      for(let j=0;j<46;j++) {
        const x=rand()*length*.87;
        oval(x,(rand()-.5)*x*.15,1.04,1.04,'#fff1bc9e');
      }
    }
    g.restore();
  }
  function show(all) {
    g=view;
    const width=all ? base.width : Math.min(base.width,Math.ceil((cx+180*scale+h*.22)*ratio));
    g.setTransform(1,0,0,1,0,0);
    g.drawImage(base,0,0,width,base.height,0,0,width,base.height);
    g.setTransform(ratio,0,0,ratio,0,0);
    if(progress) illumination(progress);
    // Draw a miniature of the same observatory above a tall portrait board.
    const inlet=document.getElementById('haven');
    if(inlet && inlet.clientWidth){
      const saved=lamps.slice();
      inlet.width=336;inlet.height=288;
      g=inlet.getContext('2d',{willReadFrequently:true});
      g.scale(1.2,1.2);seed=586;
      halo(140,140,152,124,'#719db780');
      observatory(140,194,1);
      if(progress) illumination(progress,true);
      g.globalCompositeOperation='destination-in';
      rect(0,0,280,240,vertical(0,10,'#00000000','#000000'));
      lamps.splice(0,lamps.length,...saved);g=view;
    }
  }
  function paint() {
    w=innerWidth; h=innerHeight;
    if(!w || !h) return;
    scale=Math.min(w/1090,h/825);
    waterline=.737*h;
    cx=.117*w; cy=waterline-61*scale;
    ratio=Math.min(2,devicePixelRatio,3480/w,2560/h);
    base.width=canvas.width=Math.ceil(w*ratio);
    base.height=canvas.height=Math.ceil(h*ratio);
    g=still;
    g.setTransform(ratio,0,0,ratio,0,0);
    sky();
    hills();
    water();
    observatory();
    reflections();
    headland(true,false);
    headland(true,true);
    headland(false,true);
    halo(w*.5,h,.433*w,.269*h,'#020a1af7');
    halo(w*.5,h*.883,.36*w,.163*h,'#010819e8');
    rect(0,0,w,h*.23,vertical(0,h*.23,'#030e2168','#030e2100'));
    rect(0,h*.82,w,h*.18,vertical(h*.82,h,'#020b1800','#0109179c'));
    if(w/h<1.25) rect(0,0,w,h,'#06142753');
    show(true);
  }
  window.NightScene = {
    setProgress(completed) {
      const next = Math.min(6,Math.max(0,Math.trunc(completed)||0));
      if(next===progress) return;
      progress=next;
      show(false);
    }
  };
  paint();
  let request;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(request); request=requestAnimationFrame(paint);
  });
})();
