const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script); // Parse the entire delivered script, not only the rules.
const Game = vm.runInNewContext(script.split('// Interface.')[0]+'\nGame;');
const plain = value => JSON.parse(JSON.stringify(value));
const row = values => [...values,...Array(12).fill(0)];
const state = board => ({board,score:0,remaining:3,history:[],won:false,continued:false});
let passed = 0;
function test(name,fn) { fn(); passed++; console.log('PASS '+name); }
test('Fresh game: two tiles, zero score, three undos',() => {
  const s = Game.fresh(); assert.equal(s.board.filter(Boolean).length,2); assert(s.board.every(v=>[0,2,4].includes(v))); assert.equal(s.score,0); assert.equal(s.remaining,3); assert.equal(s.history.length,0);
});
test('Four equal tiles merge as two pairs, not one chain',() => {
  const r = Game.move(row([2,2,2,2]),'left'); assert.deepEqual(plain(r.board),row([4,4,0,0])); assert.equal(r.gain,8);
});
test('Newly merged tile cannot merge again in the same move',() => {
  const r = Game.move(row([2,2,4,0]),'left'); assert.deepEqual(plain(r.board),row([4,4,0,0])); assert.equal(r.gain,4);
});
test('Rightward merge gives priority to the right edge',() => {
  const r = Game.move(row([2,2,2,0]),'right'); assert.deepEqual(plain(r.board),row([0,0,2,4])); assert.equal(r.gain,4);
});
test('Gaps compact before matching',() => {
  const r = Game.move(row([2,0,2,4]),'left'); assert.deepEqual(plain(r.board),row([4,4,0,0]));
});
test('Upward and downward merges preserve columns',() => {
  const b = [2,0,4,0,2,0,4,0,2,0,0,0,0,0,0,0];
  assert.deepEqual(plain(Game.move(b,'up').board),[4,0,8,0,2,0,0,0,0,0,0,0,0,0,0,0]);
  assert.deepEqual(plain(Game.move(b,'down').board),[0,0,0,0,0,0,0,0,2,0,0,0,4,0,8,0]);
});
test('Invalid move does not spawn, add history, or consume undo',() => {
  const s = state(row([2,4,0,0])), original = plain(s);
  assert.equal(Game.advance(s,'left',()=>{throw Error('Must not spawn');}),null); assert.deepEqual(s,original);
});
test('Valid move adds exactly one new tile and saves previous score',() => {
  const s = state(row([2,2,0,0])); s.score = 12;
  const r = Game.advance(s,'left',()=>0); assert.equal(r.state.score,16); assert.equal(r.state.board.filter(Boolean).length,2); assert.equal(r.state.history[0].score,12); assert.equal(s.score,12);
});
test('Spawn chooses empty cells and follows the 90/10 threshold',() => {
  const b = row([2,4,0,0]); let i=0; Game.spawn(b,()=>[0,.899][i++]); assert.equal(b[2],2);
  i=0; Game.spawn(b,()=>[0,.9][i++]); assert.equal(b[3],4); assert.equal(b[0],2);
  assert.equal(Game.spawn(Array(16).fill(2)),-1);
});
test('Undo restores board, score, and victory state before the spawn',() => {
  const s = state(row([1024,1024,0,0])); s.score=50;
  const moved = Game.advance(s,'left',()=>0).state; moved.won=true; moved.continued=true;
  const previous=Game.undo(moved); assert.deepEqual(plain(previous.board),s.board); assert.equal(previous.score,50); assert.equal(previous.won,false); assert.equal(previous.continued,false); assert.equal(previous.remaining,2);
});
test('Exactly three undos total, including new moves between undos',() => {
  let s = state(row([2,2,0,0]));
  for(let i=0;i<3;i++) { s = Game.advance(s,'right',()=>0).state; s = Game.undo(s); assert.equal(s.remaining,2-i); }
  s = Game.advance(s,'right',()=>0).state; assert.equal(Game.undo(s),null); assert.equal(s.remaining,0); assert.equal(Game.fresh().remaining,3);
});
test('Consecutive undos restore each of the last three positions',() => {
  let s=state(row([2,2,0,0])); const snapshots=[];
  for(const d of ['right','down','left']) { snapshots.push(plain(s.board)); s=Game.advance(s,d,()=>0).state; }
  for(let i=2;i>=0;i--) { s=Game.undo(s); assert.deepEqual(plain(s.board),snapshots[i]); }
  assert.equal(Game.undo(s),null);
});
test('Full board with no matching neighbors is game over',() => {
  const b=[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2]; assert.equal(Game.canMove(b),false);
  for(const d of ['left','right','up','down']) assert.equal(Game.move(b,d).changed,false);
  b[1]=2; assert.equal(Game.canMove(b),true); b[1]=0; assert.equal(Game.canMove(b),true);
});
test('2048 can be reached and larger tiles continue normally',() => {
  assert.equal(Game.move(row([1024,1024,0,0]),'left').board[0],2048);
  assert.equal(Game.move(row([2048,2048,0,0]),'left').board[0],4096);
});
test('Randomized boards conserve tile sum, score merges correctly, and keep input intact',() => {
  let seed=731; const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let n=0;n<500;n++) {
    const b=Array.from({length:16},()=>random()<.25?0:2**(1+Math.floor(random()*6))), original=[...b];
    for(const d of ['left','right','up','down']) {
      const r=Game.move(b,d); assert.equal(r.board.reduce((a,v)=>a+v,0),b.reduce((a,v)=>a+v,0));
      assert.equal(r.gain,r.merged.reduce((a,i)=>a+r.board[i],0)); assert.deepEqual(b,original);
      assert.equal(r.motions.length,b.filter(Boolean).length); assert.equal(new Set(r.motions.map(m=>m.from)).size,r.motions.length);
      const a=Game.advance(state(b),d,random); if(a) assert.equal(a.state.board.filter(Boolean).length,r.board.filter(Boolean).length+1);
    }
  }
});
console.log('\n'+passed+' checks passed (including 2,000 randomized directional moves).');
