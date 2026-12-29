(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const {Optics, LEVELS, OpticsArt: art} = window;
  const board = $('board'), guide = document.querySelector('dialog');
  const renderer = art.renderer(board);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ui = {quiet: reduce.matches, hover:-1, cursor:-1, hint:-1, changed:-Infinity, from:[], litAt:[]};
  const machine=Observatory.create($('machine'));
  let words=PRISM_TEXT.en;
  // A page-session preference, independent of level state, history and language.
  let hintsEnabled=false;
  let restoredAt=-Infinity;
  let index=0, state, trace, pastSteps=0, request, lastFrame=0;
  const last = () => index===LEVELS.length-1;
  const two = n => String(n).padStart(2,'0');
  const drawIcon = (id, kind=id) => art.icon($(id).querySelector('canvas'),kind);
  function icons() {
    art.icon($('prism'),'prism'); art.icon($('lamp'),'lamp');
    for(const id of ['help','undo','reset']) drawIcon(id);
    if(hintsEnabled) drawIcon('hint');
    drawIcon('fullscreen',document.fullscreenElement?'exit':'fullscreen');
    drawIcon('next',!trace.solved?'locked':last()?'again':'next');
  }
  function render(t=performance.now()) {
    // A slow first frame should not skip the whole mirror swing. The rule state
    // and the gate still change on click, independently of presentation time.
    if(ui.swing<1) ui.swing=Math.min(1,ui.swing+Math.min(32,Math.max(0,t-lastFrame))/205);
    renderer.frame(t,ui);
    machine(index,trace.solved,Math.max(0,t-restoredAt),ui.quiet);
    lastFrame=t;
  }
  function animate(t) {
    request=0;
    if(ui.quiet || document.hidden || guide.open) return;
    if(t-lastFrame>=(t-ui.changed<900?10:30)) render(t);
    wake();
  }
  function wake() {
    if (!request && !ui.quiet && !document.hidden && !guide.open) request=requestAnimationFrame(animate);
  }
  function resize() {
    art.trim($('trim'), state.level.size, trace.solved);
    renderer.rebuild(state,trace);
    icons(); render(); wake();
    if(guide.open) legend();
  }

  const stages=LEVELS.map((_,i)=>{
    if(i) $('stages').appendChild(document.createElement('span'));
    return $('stages').appendChild(document.createElement('canvas'));
  });
  function label() {
    const selected=ui.cursor>=0?ui.cursor:ui.hint;
    let description=words.label(index+1,trace.lit.length,state.level.targets.length);
    if(selected>=0) {
      const [r,c]=state.level.mirrors[selected];
      description+=words.mirror(r+1,c+1,state.faces[selected]==='/');
    }
    board.setAttribute('aria-label',description);
  }
  function caption() {
    let text=ui.hint>=0?words.hintText:words.intro[index];
    if(trace.solved)text=last()?words.end(pastSteps+state.history.length):words.solved[index];
    $('caption').textContent=text;
    $('hint').setAttribute('aria-pressed',String(ui.hint>=0));
    label();
  }
  function buttonTitle(id,text) {
    $(id).setAttribute('aria-label',text); $(id).title=text;
  }
  function hintControls() {
    $('hintSwitch').setAttribute('aria-checked',String(hintsEnabled));
    $('hintState').textContent=words.hintStates[Number(hintsEnabled)];
    $('hint').hidden=!hintsEnabled;
    $('hint').disabled=!hintsEnabled || !trace || trace.solved;
    const keys=words.keys+(hintsEnabled?words.hintKey:'');
    $('keys').textContent=keys;
    document.querySelector('.shortcuts').textContent=keys;
  }
  $('hintSwitch').onclick=()=>{
    hintsEnabled=!hintsEnabled;
    if(!hintsEnabled) {
      if(ui.cursor===ui.hint)ui.cursor=-1;
      ui.hint=-1;
    }
    hintControls();
    if(hintsEnabled)drawIcon('hint');
    caption(); render();
  };
  function levelText() {
    $('level').textContent=two(index+1);
    $('level').setAttribute('aria-label',words.level(two(index+1)));
    $('name').textContent=words.titles[index];
    $('machineName').textContent=words.devices[index];
    $('function').textContent=(trace.solved?words.result:words.resting)[index];
    $('stepLabel').textContent=words.move(state.history.length);
    $('next').querySelector('span').textContent=words.buttons[last()?4:3];
    caption();
  }
  function localize(code) {
    words=PRISM_TEXT[code];
    document.documentElement.lang=code;
    $('language').lang=words.alternate;
    $('language').textContent=words.lang;
    $('language').setAttribute('aria-label',words.alternate==='en'?'English':'切换中文');
    for(const [selector,value] of [['nav',words.options],['.status',words.status],['.actions',words.actions]])
      document.querySelector(selector).setAttribute('aria-label',value);
    for(const id of ['goal','more','resume','hintLabel','hintDetail']) $(id).textContent=words[id];
    $('litLabel').textContent=words.receivers;
    $('litLabel').parentElement.title=words.receivers;
    $('guide-title').textContent=words.help;
    hintControls();
    for (const id of ['help','close'])buttonTitle(id,words[id]);
    buttonTitle('fullscreen',document.fullscreenElement?words.exit:words.fullscreen);
    document.querySelectorAll('dialog li').forEach((row,i)=>{
      row.querySelector('b').textContent=words.legend[i][0];
      row.querySelector('span').textContent=words.legend[i][1];
    });
    ['undo','reset','hint'].forEach((id,i)=>{
      $(id).querySelector('span').textContent=words.buttons[i];
      $(id).title=words.buttons[i]+' ('+'ZRH'[i]+')';
    });
    if (state)levelText();
  }
  $('language').onclick=()=>localize(words.alternate);
  function update(next, entering=false) {
    const previous=state, wasSolved=trace?.solved;
    const previousLit=entering?[]:trace.lit;
    state=next; trace=Optics.trace(state);
    const {level,history}=state;
    ui.hint=-1;
    ui.from=entering?state.faces:previous.faces;
    ui.changed=entering?-Infinity:performance.now();
    ui.litAt=level.targets.map((_,i)=>previousLit.includes(i)?ui.litAt[i]:ui.changed);
    if(entering) {
      ui.cursor=ui.hover=-1; board.style.cursor='';
    }
    if(trace.solved && !wasSolved)restoredAt=performance.now();
    const complete=index+Number(trace.solved);
    document.body.dataset.restored=complete;
    window.NightScene.setProgress(complete);
    $('lit').textContent=trace.lit.length;
    $('total').textContent=level.targets.length;
    $('steps').textContent=history.length;
    $('undo').disabled=$('reset').disabled=history.length===0;
    $('hint').disabled=!hintsEnabled || trace.solved;
    $('next').disabled=!trace.solved;
    levelText();
    document.body.classList.toggle('solved',trace.solved);
    if (entering || wasSolved!==trace.solved) stages.forEach((dot,i)=>{
      dot.className=i<index || (i===index && trace.solved)?'done':i===index?'current':'';
      Observatory.stamp(dot,i,i<complete,i===index);
      if(i) dot.previousElementSibling.className=i<=index?'done':'';
    });
    if(entering || !previous || $('trim').dataset.lit!==String(trace.solved)) {
      art.trim($('trim'),level.size,trace.solved);
      $('trim').dataset.lit=String(trace.solved);
    }
    if(entering || wasSolved!==trace.solved) drawIcon('next',!trace.solved?'locked':last()?'again':'next');
    renderer.rebuild(state,trace);
    ui.swing=entering || ui.quiet?1:0;
    lastFrame=performance.now();
    render(lastFrame); wake();
  }
  function change(action,i) {
    const next=action(state,i);
    if(next!==state) update(next);
  }
  $('undo').onclick=()=>change(Optics.undo);
  $('reset').onclick=()=>change(Optics.reset);
  $('hint').onclick=()=>{
    if(!hintsEnabled || trace.solved) return;
    ui.hint=ui.hint>=0?-1:Optics.hint(state);
    ui.cursor=document.activeElement===board?Math.max(0,ui.hint):-1;
    caption(); render();
  };
  $('next').onclick=e=>{
    if(!trace.solved) return;
    pastSteps=last()?0:pastSteps+state.history.length;
    index=(index+1)%LEVELS.length;
    update(Optics.start(LEVELS[index]),true);
    if(e.detail===0) board.focus({preventScroll:true});
  };

  // One activation path for mouse, pen and touch. The CSS box excludes the bezel.
  function hit(e) {
    const box=board.getBoundingClientRect(), n=state.level.size;
    const row=Math.floor((e.clientY-box.top)*n/box.height);
    const col=Math.floor((e.clientX-box.left)*n/box.width);
    return state.level.mirrors.findIndex(([r,c])=>r===row && c===col);
  }
  function hover(i) {
    if(i===ui.hover) return;
    board.style.cursor=i<0?'':'pointer'; ui.hover=i;
    // Entering a mirror while focused hands selection back to the pointer.
    if(i>=0 && document.activeElement===board) { ui.cursor=i; label(); }
    render();
  }
  board.onpointermove=e=>{ if(e.pointerType!=='touch') hover(hit(e)); };
  board.onpointerleave=()=>hover(-1);
  board.onclick=e=>{
    const i=hit(e);
    if(i<0) return;
    ui.cursor=i;
    change(Optics.turn,i);
  };
  board.onblur=()=>{ ui.cursor=-1; label(); render(); };
  board.onfocus=()=>{
    if(board.matches(':focus-visible')) { ui.cursor=Math.max(0,ui.hint); label(); render(); }
  };
  board.onkeydown=e=>{
    if(e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.key==='Enter' || e.key===' ') {
      e.preventDefault();
      if(!e.repeat) {
        if(ui.cursor<0) ui.cursor=Math.max(0,ui.hint);
        change(Optics.turn,ui.cursor);
      }
    } else if(e.key.startsWith('Arrow')) {
      e.preventDefault();
      const n=state.faces.length;
      const sign=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
      ui.cursor=ui.cursor<0?0:(ui.cursor+sign+n)%n;
      label(); render();
    }
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.repeat && (e.key==='Enter'||e.key===' ')) e.preventDefault();
    if(guide.open || e.repeat) return;
    const action={h:'hint',r:'reset',z:'undo'}[e.key.toLowerCase()];
    if(action==='hint' && !hintsEnabled) return;
    if(action) {e.preventDefault();$(action).click();}
  });
  function legend() {
    drawIcon('close');
    document.querySelectorAll('li canvas').forEach((canvas,i)=>art.sample(canvas,i));
  }
  $('help').onclick=()=>{guide.showModal();legend();};
  $('close').onclick=$('resume').onclick=()=>guide.close();
  guide.onclose=wake;
  if(!document.fullscreenEnabled) $('fullscreen').hidden=true;
  $('fullscreen').onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { $('fullscreen').hidden=true; }
  };
  document.addEventListener('fullscreenchange',()=>{
    buttonTitle('fullscreen',document.fullscreenElement?words.exit:words.fullscreen);
    resize();
  });
  document.addEventListener('visibilitychange',wake);
  reduce.onchange=()=>{ ui.quiet=reduce.matches; ui.swing=1; restoredAt=-Infinity; render(); wake(); };
  localize('en');
  update(Optics.start(LEVELS[0]),true);
  icons();
  let observedWidth=board.getBoundingClientRect().width;
  new ResizeObserver(()=>{
    const width=board.getBoundingClientRect().width;
    if(width!==observedWidth) { observedWidth=width; resize(); }
  }).observe(board);
  window.addEventListener('resize',()=>{
    observedWidth=board.getBoundingClientRect().width;
    resize();
  });
})();
