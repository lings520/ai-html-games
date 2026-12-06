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

function bite(roll = 0.1, size = 0.5) {
  const choices = [roll, size, 0, 0.4];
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
  for (const file of ['game.js','art.js','lake.js','app.js']) new vm.Script(read(file));
});
