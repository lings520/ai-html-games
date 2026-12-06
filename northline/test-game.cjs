'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

// Load the same classic-script entry point as the offline HTML page.
const browser = vm.createContext({});
vm.runInContext(readFileSync(path.join(__dirname, 'physics.js'), 'utf8'), browser);
const physics = browser.SkiPhysics;

function skiTo(run, targetZ, inputs, fps = 60) {
  let maxClearance = 0;
  let frames = 0;
  while (!run.crashed && run.z < targetZ) {
    assert.ok(frames++ < 200_000, 'skier keeps moving downhill');
    physics.step(run, typeof inputs === 'function' ? inputs(run) : inputs, 1 / fps);
    const surface = physics.heightAt(run.x, run.z, run.seed);
    assert.ok(run.y >= surface - 1e-8, 'skis stay above snow');
    maxClearance = Math.max(maxClearance, run.y - surface);
  }
  return maxClearance;
}

test('left and right input carve opposite turns and can be released', () => {
  for (const steer of [-1, 1]) {
    const run = physics.createRun(12);
    for (let i = 0; i < 60; i++) physics.step(run, { steer }, 1 / 60);
    assert.ok(run.x * steer > 3);
    assert.ok(run.steering * steer > 0.95);
    assert.ok(run.distance > run.z);
    for (let i = 0; i < 90; i++) physics.step(run, { steer: 0 }, 1 / 60);
    assert.ok(Math.abs(run.vx) < 0.1);
  }
});

test('tucking accelerates more than coasting; braking slows while allowing steering', () => {
  const speeds = [{ tuck: true }, {}, { brake: true, steer: 0.5 }].map(input => {
    const run = physics.createRun(77);
    for (let i = 0; i < 150; i++) physics.step(run, input, 1 / 60);
    if (input.brake) assert.ok(run.x > 1);
    return run.speed;
  });
  assert.ok(speeds[0] > speeds[1] + 1);
  assert.ok(speeds[1] > 10.5 && speeds[2] < 5);
});

test('a fast skier launches and lands; a braking skier follows the same crest on snow', () => {
  for (const seed of [1, 42, 2737, 55555]) {
    const fast = physics.createRun(seed);
    const slow = physics.createRun(seed);
    assert.ok(skiTo(fast, 115, { tuck: true }) > 2.5);
    assert.equal(skiTo(slow, 115, { brake: true }), 0);
    assert.equal(fast.grounded, true);
    assert.equal(fast.airTime, 0);
    assert.ok(fast.maxAirTime >= 1.4);
    assert.equal(fast.crashed || slow.crashed, false);
  }
});

test('a missed obstacle ends a run, and a small carve avoids it', () => {
  for (const seed of [1, 42, 55555]) {
    const straight = physics.createRun(seed);
    skiTo(straight, 180, {});
    assert.ok(straight.crashed && ['pine', 'rock'].includes(straight.crashType));
    assert.ok(straight.z > 140 && straight.z < 162);
    const end = { ...straight };
    physics.step(straight, { steer: 1 }, 1 / 30);
    assert.deepEqual({ ...straight }, end);
    const carved = physics.createRun(seed);
    skiTo(carved, 165, r => ({ steer: r.z > 130 && r.x < 4 ? 0.8 : 0 }));
    assert.equal(carved.crashed, false);
    assert.ok(carved.z >= 165 && carved.x > 3);
    const restarted = physics.createRun(seed);
    assert.equal(restarted.distance, 0);
    assert.equal(restarted.crashed, false);
  }
});

test('passing above an obstacle is clear, while its footprint at snow level collides', () => {
  const seed = 15;
  const rock = physics.obstaclesBetween(400, 750, seed).find(o => o.type === 'rock');
  for (const clearance of [0, rock.size + 2]) {
    const run = physics.createRun(seed);
    run.x = rock.x;
    run.z = rock.z - rock.radius - 0.5;
    run.y = physics.heightAt(run.x, run.z, seed) + clearance;
    run.grounded = clearance === 0;
    physics.step(run, {}, 0.20);
    assert.equal(run.crashed, clearance === 0);
  }
});

test('terrain and obstacle chunks continue deterministically into distant sections', () => {
  const seed = 2026;
  const near = physics.obstaclesBetween(0, 340, seed);
  const farZ = 145 * 20_000;
  const far = physics.obstaclesBetween(farZ, farZ + 400, seed);
  assert.ok(far.length > 80 && far.every(item => item.z >= farZ && item.z <= farZ + 400));
  assert.ok(far.some(item => item.type === 'rock') && far.some(item => item.type === 'pine'));
  assert.ok(far.every((item, i) => i === 0 || item.z >= far[i - 1].z));
  assert.notDeepEqual(far, physics.obstaclesBetween(farZ, farZ + 400, seed + 1));
  assert.deepEqual(near, physics.obstaclesBetween(0, 340, seed));
  const x = physics.trailCenter(farZ, seed);
  const seam = physics.heightAt(x, farZ + 0.0001, seed) - physics.heightAt(x, farZ - 0.0001, seed);
  assert.ok(Math.abs(seam) < 0.0002);
  const run = physics.createRun(seed);
  run.x = x;
  run.z = farZ;
  run.y = physics.heightAt(x, farZ, seed);
  skiTo(run, farZ + 3, { tuck: true });
  assert.ok(Number.isFinite(run.speed) && run.z >= farZ + 3);
});

test('first flight is consistent across 20, 60 and 120 fps', () => {
  const flights = [20, 60, 120].map(fps => {
    const run = physics.createRun(517);
    const clearance = skiTo(run, 115, { tuck: true }, fps);
    return { clearance, time: run.maxAirTime };
  });
  for (const flight of flights) {
    assert.ok(Math.abs(flight.clearance - flights[0].clearance) < 0.12);
    assert.ok(Math.abs(flight.time - flights[0].time) < 0.08);
  }
});
