const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
const source = html.match(/<script id="snake-engine">([\s\S]*?)<\/script>/)[1];
const SnakeGame = vm.runInNewContext(source + '\nSnakeGame;');
let checks = 0;
function test(name, run) { run(); console.log('PASS ' + name); checks++; }
function game() { const g = new SnakeGame(24, () => 0); g.state = 'running'; return g; }
test('Initial state and food on a free square', () => {
 const g = new SnakeGame(); assert.equal(g.state, 'ready'); assert.equal(g.snake.length, 3); assert.equal(g.score, 0);
 assert.ok(!g.snake.some(p => p.x === g.food.x && p.y === g.food.y));
});
test('Fixed movement preserves length', () => { const g = game(); g.step(); assert.equal(g.snake[0].x, 13); assert.equal(g.snake.length, 3); });
test('Eating adds ten points and one segment', () => {
 const g = game(); g.food = {x:13,y:12}; g.step(); assert.equal(g.score, 10); assert.equal(g.snake.length, 4);
 assert.ok(!g.snake.some(p => p.x === g.food.x && p.y === g.food.y));
});
test('Reverse and duplicate directions rejected', () => { const g = game(); assert.equal(g.turn(-1,0), false); assert.equal(g.turn(1,0), false); assert.equal(g.turn(0,-1), true); });
test('Rapid turns queue safely across separate ticks', () => {
 const g = game(); g.turn(0,-1); assert.equal(g.turn(0,1), false); assert.equal(g.turn(-1,0), true); assert.equal(g.turn(0,1), false);
 g.step(); assert.equal(g.snake[0].y, 11); g.step(); assert.equal(g.snake[0].x, 11); assert.equal(g.state, 'running');
});
test('All four walls end a run', () => {
 for (const [x,y,dx,dy] of [[0,4,-1,0],[23,4,1,0],[4,0,0,-1],[4,23,0,1]]) {
  const g = game(); g.snake = [{x,y}]; g.direction = {x:dx,y:dy}; g.step(); assert.equal(g.state, 'over');
 }
});
test('Body collision ends a run', () => { const g = game(); g.snake=[{x:2,y:2},{x:2,y:3},{x:3,y:3},{x:3,y:2},{x:4,y:2}]; g.step(); assert.equal(g.state,'over'); });
test('Moving into the departing tail remains legal', () => { const g = game(); g.snake=[{x:2,y:2},{x:2,y:3},{x:3,y:3},{x:3,y:2}]; g.step(); assert.equal(g.state,'running'); assert.equal(g.snake[0].x,3); });
test('Pause and terminal states freeze movement and input', () => {
 for (const state of ['ready','paused','over','won']) { const g=game(); g.state=state; const before=JSON.stringify(g.snake); g.step(); assert.equal(JSON.stringify(g.snake),before); assert.equal(g.turn(0,-1),false); }
});
test('Last food wins without spawning on a full board', () => {
 const g = game(); g.size=3; g.snake=[{x:1,y:0},{x:0,y:0},{x:0,y:1},{x:1,y:1},{x:2,y:1},{x:2,y:2},{x:1,y:2},{x:0,y:2}]; g.food={x:2,y:0}; g.step();
 assert.equal(g.state,'won'); assert.equal(g.food,null); assert.equal(g.snake.length,9); assert.equal(g.score,10);
});
test('Restart clears score, turns and terminal state', () => { const g=game(); g.score=80; g.turn(0,-1); g.state='over'; g.reset(); assert.equal(g.score,0); assert.equal(g.queue.length,0); assert.equal(g.snake.length,3); assert.equal(g.state,'ready'); });
test('Randomized games maintain unique segments and valid food', () => {
 let seed=271828; const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let run=0;run<100;run++){const g=new SnakeGame(24,rng);g.state='running';for(let i=0;i<200&&g.state==='running';i++){const d=[[0,-1],[1,0],[0,1],[-1,0]][Math.floor(rng()*4)];g.turn(...d);g.step();assert.equal(new Set(g.snake.map(p=>`${p.x},${p.y}`)).size,g.snake.length);assert.equal(g.snake.length,3+g.score/10);if(g.food)assert.ok(!g.snake.some(p=>p.x===g.food.x&&p.y===g.food.y));}}
});
for (const script of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
console.log(`${checks} checks passed; both embedded scripts parse successfully.`);
