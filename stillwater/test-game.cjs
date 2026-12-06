'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const { FishingGame, FISH, readJournal, recordCatch } = vm.runInNewContext(
  read('game.js') + '\n({ FishingGame, FISH, readJournal, recordCatch })'
);

const delta = 1 / 60;

function advance(game, seconds) {
  for (let frame = 0; frame < Math.ceil(seconds / delta); frame++) game.step(delta);
}

function bite(roll = 0.1, size = 0.5, shinyRoll = 0.5) {
  const choices = [roll, size, 0, 0.4, shinyRoll];
  const game = new FishingGame(() => choices.shift() ?? 0);
  game.cast();
  advance(game, 2.2);
  assert.equal(game.phase, 'bite');
  return game;
}

test('A cast travels, settles, and only then receives a bite', () => {
  const game = new FishingGame(() => 0);
  game.hook();
  assert.equal(game.phase, 'ready');
  game.cast();
  game.hook();
  assert.equal(game.phase, 'casting');
  advance(game, 0.8);
  assert.equal(game.phase, 'waiting');
  game.cast();
  game.hook();
  assert.equal(game.phase, 'waiting');
  advance(game, 1.5);
  assert.equal(game.phase, 'bite');
  game.hook();
  assert.equal(game.phase, 'reeling');
  assert.equal(game.held, false);
});

test('Missing a bite allows a clean recast', () => {
  const game = bite();
  advance(game, 4.4);
  assert.equal(game.phase, 'missed');
  assert.match(game.reason, /let go/);
  game.cast();
  assert.equal(game.phase, 'casting');
  assert.equal(game.progress, 0);
  assert.equal(game.tension, 0);
});

test('Continuous reeling snaps the line and idling lets the fish escape', () => {
  for (const held of [true, false]) {
    const game = bite();
    game.hook();
    game.held = held;
    advance(game, 18);
    assert.equal(game.phase, 'missed');
    assert.match(game.reason, held ? /snapped/ : /swam free/);
    assert.equal(game.held, false);
  }
});

test('Every species is attainable at both ends of its weight range', () => {
  let start = 0;
  for (const fish of FISH) {
    for (const size of [0, 1 - Number.EPSILON]) {
      const game = bite((start + fish.chance / 2) / 100, size);
      assert.equal(game.fish.id, fish.id);
      assert.equal(game.grams, size === 0 ? fish.minGrams : fish.maxGrams);
      game.hook();
      game.held = true;
      for (let frame = 0; frame < 1200 && game.phase === 'reeling'; frame++) {
        if (game.tension > 0.72) game.held = false;
        if (game.tension < 0.32) game.held = true;
        game.step(delta);
      }
      assert.equal(game.phase, 'landed');
      assert.equal(game.held, false);
      advance(game, 5);
      assert.equal(game.phase, 'landed');
      game.cast();
      assert.equal(game.phase, 'casting');
    }
    start += fish.chance;
  }
  assert.equal(start, 100);
});

test('Each species has an independent one-in-1024 shiny roll', () => {
  let start = 0;
  for (const fish of FISH) {
    const speciesRoll = (start + fish.chance / 2) / 100;
    const shiny = bite(speciesRoll, 0.35, 1 / 1024 - Number.EPSILON);
    const regular = bite(speciesRoll, 0.35, 1 / 1024);
    assert.equal(shiny.shiny, true);
    assert.equal(regular.shiny, false);
    assert.equal(shiny.fish.id, fish.id);
    assert.equal(regular.fish.id, fish.id);
    assert.equal(shiny.grams, regular.grams);
    start += fish.chance;
  }
});

test('Older journals retain counts and weights when shiny catches are added', () => {
  const journal = readJournal(JSON.stringify({ bluegill: { count: 2, best: 520 } }));
  assert.equal(journal.bluegill.shiny, 0);
  recordCatch(journal, FISH[0], 430, true);
  recordCatch(journal, FISH[0], 640);
  const saved = readJournal(JSON.stringify(journal)).bluegill;
  assert.deepEqual([saved.count, saved.best, saved.shiny], [4, 640, 1]);
  for (const shiny of [-1, 2.5, 5, 'two']) {
    const recovered = readJournal(JSON.stringify({ bluegill: { ...saved, shiny } })).bluegill;
    assert.deepEqual([recovered.count, recovered.best, recovered.shiny], [4, 640, 0]);
  }
});

test('Journal stores catches and personal bests and recovers damaged entries separately', () => {
  for (const raw of [null, '{bad', '42', '[]']) {
    assert.equal(readJournal(raw).bluegill.count, 0);
  }
  const journal = readJournal(null);
  recordCatch(journal, FISH[0], 530);
  recordCatch(journal, FISH[0], 270);
  assert.equal(journal.bluegill.count, 2);
  assert.equal(journal.bluegill.best, 530);
  journal.perch = { count: 3, best: -1 };
  journal.koi = { count: 'two', best: 1800 };
  const restored = readJournal(JSON.stringify(journal));
  assert.equal(restored.bluegill.count, 2);
  assert.equal(restored.bluegill.best, 530);
  assert.equal(restored.perch.count, 0);
  assert.equal(restored.koi.count, 0);
});

test('All browser scripts parse as standalone classic scripts', () => {
  for (const file of ['session.js','game.js','art.js','lake.js','app.js']) new vm.Script(read(file));
});

test('The scene skips collapsed layouts and draws again when the lake becomes visible', () => {
  const bounds = { width: 0, height: 0 };
  let frames = 0;
  const ctx = {
    clearRect() { frames++; }, drawImage() {}, fillRect() {}, save() {}, restore() {}, translate() {}
  };
  const canvas = () => ({ getContext: () => ctx, getBoundingClientRect: () => bounds });
  const sandbox = vm.createContext({ screenCanvas: canvas(), document: { createElement: canvas } });
  // A timeout catches a nonterminating pixel loop without hanging the test runner.
  const run = code => vm.runInContext(code, sandbox, { timeout: 1000 });
  run(read('art.js') + '\n' + read('lake.js') + '\nconst scene = new LakeScene(screenCanvas);');
  for (const [width, height, visible] of [
    [0, 0, false], [320, 218, true], [0, 218, false], [320, 0, false], [640, 188, true]
  ]) {
    Object.assign(bounds, { width, height });
    const before = frames;
    run("scene.resize(); scene.draw({ phase: 'ready', tension: 0 }, 0);");
    assert.equal(frames - before, visible ? 1 : 0, width + 'x' + height);
  }
});
