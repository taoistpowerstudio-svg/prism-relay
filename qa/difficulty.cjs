'use strict';
// Design checks for the supplied boards, separate from scoring a player's code.
// A mask denotes orientations relative to the fixed start. Histories that reach
// the same mask have identical outgoing moves and optical paths.
const assert=require('node:assert/strict');
const O=require('../reference/engine.js');
const levels=require('../reference/levels.js');
const {orientations,distances}=require('../tests/oracle.cjs');
const profile=process.argv[2]==='--observe';
console.log('Node '+process.version+' | '+(profile?'observation only':'RC3 design assertions')+' | all orientations and directed single turns');

function check(board,number) {
  const n=board.mirrors.length, states=[],wins=[], used=new Set(), walls=new Set();
  const at=([r,c])=>r*board.size+c;
  const lookup=new Map(board.mirrors.map((coord,i)=>[at(coord),i]));
  const targets=new Map(board.targets.map((coord,i)=>[at(coord),i]));
  for(const {mask,state,expected} of orientations(board,O.start,O.turn)){
    assert.deepEqual(O.trace(state),expected,'L'+number+' mask '+mask);
    if(expected.solved)wins.push(mask);
    const paths=expected.paths.map(({points,end})=>{
      const sequence=points.filter(([r,c])=>Number.isInteger(r)&&Number.isInteger(c))
        .map(cell=>lookup.get(at(cell))).filter(j=>j!==undefined);
      sequence.forEach(j=>used.add(j));
      if(end==='wall')walls.add(at(points.at(-1)));
      return {sequence,receiver:end==='target'?targets.get(at(points.at(-1))):-1};
    });
    const bright=new Set(paths.filter(p=>p.receiver>=0).flatMap(p=>p.sequence));
    const choices=new Set();
    for(const path of paths){
      if(path.receiver>=0)continue;
      // Explore every choice of an unsuccessful beam. Each mirror is allowed
      // once, so its current bit also says whether it has already been tried.
      const first=path.sequence.findLast(j=>!(mask&(1<<j)));
      if(first!==undefined) choices.add(first);
    }
    states.push({paths,bright,choices,lit:expected.lit,solved:expected.solved});
  }
  const distancesToWin=distances(wins,n);
  const initial=states[0];
  const shared=state=>[...new Set(state.paths.flatMap(p=>p.sequence))]
    .filter(j=>state.paths.filter(p=>p.sequence.includes(j)).length>=2).sort((a,b)=>a-b);
  const sharedSets=[...new Set(wins.map(m=>shared(states[m]).join(',')))];
  const edgeList=states.map((s,mask)=>Array.from({length:n},(_,j)=>mask^(1<<j)));
  function reach(from,allowed){
    const seen=new Set([from]);
    let won=0;
    for(const m of seen){
      if(states[m].solved)won++;
      for(const [j,neighbor] of edgeList[m].entries())
        if(allowed(states[m],states[neighbor],j))seen.add(neighbor);
    }
    return {size:seen.size,won};
  }
  const greedy=reach(0,(s,_,j)=>s.choices.has(j));
  const locked=reach(0,(s,_,j)=>!s.bright.has(j));
  const steady=reach(0,(s,t)=>t.lit.length>=s.lit.length);
  const transfers=Math.min(...wins.map(mask=>initial.lit.filter(receiver=>
    !initial.paths.some((p,i)=>p.receiver===receiver && states[mask].paths[i].receiver===receiver)).length));
  const summary=r=>r.size+' reachable / '+r.won+' winning';
  console.log('L'+number+' | states='+states.length+' directed_edges='+states.length*n+' winners='+wins.length+
    ' min='+distancesToWin[0]+' lit_start='+initial.lit.length+' shared='+shared(states[wins[0]]).length+
    ' reachable_mirrors='+used.size+'/'+n+' walls_hit='+walls.size+'/'+board.walls.length);
  console.log('  last unused: '+summary(greedy)+' | keep lit paths: '+summary(locked)+
    ' | no count drop: '+summary(steady)+' | required receiver transfers='+transfers);
  if(profile)return;
  assert.equal(used.size,n);
  assert.equal(distancesToWin[0],number);
  assert.equal(sharedSets.length,1);
  assert.equal(shared(states[wins[0]]).length,[0,0,0,0,1,3][number-1]);
  assert.equal(initial.lit.length,[0,0,0,0,1,2][number-1]);
  if(number<3){assert.ok(greedy.won>0);return;}
  assert.equal(walls.size,board.walls.length);
  assert.equal(states.at(-1).solved,false);
  assert.equal(greedy.won,0);
  if(number===3){
    const branch=lookup.get(at([2,1]));
    assert.ok(initial.paths[0].sequence.includes(lookup.get(at([4,4]))));
    const wrong=reach(0,(_,__,j)=>j!==branch);
    assert.equal(wrong.size,2**(n-1));assert.equal(wrong.won,0);
    console.log('  L3 keep the initial branch: '+summary(wrong));
  }
  if(number===4){
    let mask=0;
    const example=[5,6,7,2,3,5];
    for(const [step,j] of example.entries()){
      mask^=1<<j;
      assert.deepEqual(states[mask].lit,[[0],[],[1],[1],[1],[0,1]][step]);
      if(step===0){
        const trap=reach(mask,(_,t)=>t.lit.includes(0));
        assert.equal(trap.won,0);
        assert.equal(states[mask].paths[1].receiver,0);
        console.log('  L4 keep the tempting first receiver: '+summary(trap));
      }
      if(step===4)assert.deepEqual(states[mask].paths.map(p=>p.receiver),[1,1]);
    }
    assert.equal(states[mask].paths[0].receiver,0);
  }
  if(number>=5){
    assert.equal(steady.won,0);assert.equal(locked.won,0);
    assert.equal(transfers,initial.lit.length);
    assert.equal(wins.length,1);
  }
}
levels.forEach((board,i)=>check(board,i+1));
console.log(profile?'Observation complete':'PASS RC3 all strategy branches, traps, reachability and transfers');
