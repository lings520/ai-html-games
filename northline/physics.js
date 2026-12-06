/* World distances are metres. Positive z points downhill; y is elevation. */
(function (root) {
  'use strict';

  const GRAVITY = 9.81;
  const ROLLER_LENGTH = 145;
  const OBJECT_LENGTH = 34;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // Terrain and scenery can be sampled in any order, independent of frame rate.
  function noise(seed, index, channel) {
    let bits = seed ^ Math.imul(index, 0x45d9f3b) ^ Math.imul(channel, 0x119de1f3);
    bits = Math.imul(bits ^ (bits >>> 16), 0x21f0aaad);
    bits = Math.imul(bits ^ (bits >>> 15), 0x735a2d97);
    return ((bits ^ (bits >>> 15)) >>> 0) / 0x100000000;
  }

  function trailCenter(z, seed = 1) {
    const phase = (seed & 255) * 0.02454;
    return 7.5 * (Math.sin(z / 88 + phase) - Math.sin(phase))
      + 3.5 * (Math.sin(z / 44 - phase) + Math.sin(phase));
  }

  let previousProfile = {};
  function profileAt(z, seed) {
    // A terrain mesh samples many cross-slope points at the same distance.
    if (previousProfile.z === z && previousProfile.seed === seed) return previousProfile;
    const section = Math.floor(z / ROLLER_LENGTH);
    const crest = section * ROLLER_LENGTH + (section === 0 ? 74 : 54 + 37 * noise(seed, section, 1));
    const halfLength = 14.5 + 3 * noise(seed, section, 2);
    const height = 4.3 + 1.15 * noise(seed, section, 3);
    const phase = (seed & 255) * 0.02454;
    const crownX = section === 0 ? 0 : trailCenter(crest, seed) + 9 * (noise(seed, section, 4) - 0.5);
    const base = -0.245 * z + 1.8 * Math.sin(z / 53) + 0.45 * Math.sin(z / 24);
    previousProfile = {
      z, seed, base, center: trailCenter(z, seed), camber: 0.4 * Math.sin(z / 37),
      crest, height, halfLength, crownX, skew: noise(seed, section, 5) > 0.5 ? 1 : -1,
      leftEdge: 16 + 2.8 * Math.sin(z / 51 + phase), rightEdge: 16 + 3.1 * Math.sin(z / 37 - phase),
      leftRidge: 15.5 + 4.1 * Math.sin(z / 63 + phase) + 1.7 * Math.sin(z / 25),
      rightRidge: 13.8 + 4.8 * Math.cos(z / 83 - phase) + 2.1 * Math.cos(z / 32),
    };
    return previousProfile;
  }

  function heightAt(x, z, seed = 1) {
    const profile = profileAt(z, seed);
    const lateral = x - profile.center;
    // A wind-shaped drift has a rounded crown and a skewed lip. Nearer the
    // edges a skier crosses a shallower roller at a different distance.
    const across = (x - profile.crownX) / 20;
    const crestShift = 12 * profile.skew * Math.sin(across) + 4 * (1 - Math.cos(across * 1.6));
    const u = (z - profile.crest - crestShift) / profile.halfLength;
    const envelope = Math.max(0, 1 - u * u);
    const roller = profile.height * envelope ** 3 / (1 + 0.82 * across * across);

    // The banks rise gently into rolling wooded shoulders, with independent
    // ridgelines on the left and right sides of the valley.
    const edge = lateral < 0 ? profile.leftEdge : profile.rightEdge;
    const shoulder = Math.max(0, Math.abs(lateral) - edge);
    const rise = 1 - Math.exp(-shoulder * shoulder / 1850);
    const ridge = lateral < 0 ? profile.leftRidge : profile.rightRidge;
    const hollows = 1.8 * Math.sin(lateral / 17 + z / 42) + 0.85 * Math.sin(lateral / 8.7 - z / 24);
    const powder = 0.18 * Math.sin(z / 17 + x / 23) * Math.sin(x / 11 + z / 41);
    return profile.base + roller + rise * (ridge + hollows) + profile.camber * Math.sin(lateral / 13) + powder;
  }

  const obstacleCache = new Map();
  function obstaclesInSection(index, seed) {
    const key = seed + '/' + index;
    if (obstacleCache.has(key)) return obstacleCache.get(key);
    const objects = [];
    const random = channel => noise(seed, index, channel);
    function add(type, z, x, size, channel) {
      const radius = type === 'pine' ? 0.24 + size * 0.102 : size * 0.78;
      objects.push({ type, x, z, size, radius, variant: Math.floor(random(channel) * 4) });
    }
    // Eight staggered positions give the woods depth beside the more open piste.
    const baseZ = index * OBJECT_LENGTH;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const channel = 10 + i * 5;
      const z = baseZ + 1 + random(channel) * (OBJECT_LENGTH - 2);
      const lane = Math.floor(i / 2);
      const offset = 17.8 + 7.3 * lane + random(channel + 1) * 5.8;
      const type = lane === 1 && random(channel + 2) < 0.30 ? 'rock' : 'pine';
      const size = type === 'rock' ? 1.1 + random(channel + 3) * 1.7 : 5.8 + random(channel + 3) * 7.1;
      add(type, z, trailCenter(z, seed) + side * offset, size, channel + 4);
    }

    if (index >= 1) {
      const z = baseZ + 10 + 13 * random(69);
      const side = random(70) > 0.5 ? 1 : -1;
      const type = random(71) < 0.50 ? 'rock' : 'pine';
      const size = type === 'rock' ? 1.05 + random(72) * 0.95 : 4.8 + random(72) * 3.5;
      // Leave the first crest open while the player learns the controls.
      let x;
      if (index <= 3) x = side * (8.5 + 3.5 * random(73));
      else if (index === 4) x = 0;
      else x = trailCenter(z, seed) + (random(73) - 0.5) * 24;
      add(type, z, x, size, 74);
    }

    objects.sort((a, b) => a.z - b.z);
    if (obstacleCache.size >= 128) obstacleCache.delete(obstacleCache.keys().next().value);
    obstacleCache.set(key, objects);
    return objects;
  }

  function obstaclesBetween(zMin, zMax, seed = 1) {
    const result = [];
    for (let i = Math.floor(zMin / OBJECT_LENGTH); i <= Math.floor(zMax / OBJECT_LENGTH); i++) {
      for (const object of obstaclesInSection(i, seed)) {
        if (object.z >= zMin && object.z <= zMax) result.push(object);
      }
    }
    return result;
  }

  function createRun(seed = Math.floor(Math.random() * 0x7fffffff) + 1) {
    seed = seed >>> 0;
    const speed = 10.5;
    return {
      seed, x: 0, z: 0, y: heightAt(0, 0, seed), vx: 0, vy: 0, vz: speed,
      speed, maxSpeed: speed, distance: 0, steering: 0, grounded: true,
      braking: false, tucking: false,
      airTime: 0, maxAirTime: 0, crashed: false, crashType: null,
    };
  }

  function findCollision(run, oldX, oldZ, oldY) {
    // Test the swept path, so a narrow rock cannot slip between frames.
    const dx = run.x - oldX;
    const dz = run.z - oldZ;
    const lengthSquared = dx * dx + dz * dz;
    for (let i = Math.floor((oldZ - 3) / OBJECT_LENGTH); i <= Math.floor((run.z + 3) / OBJECT_LENGTH); i++) {
      for (const obstacle of obstaclesInSection(i, run.seed)) {
        const radius = obstacle.radius + 0.30;
        if (obstacle.z < oldZ - radius || obstacle.z > run.z + radius) continue;
        const t = clamp(((obstacle.x - oldX) * dx + (obstacle.z - oldZ) * dz)
          / Math.max(lengthSquared, 1e-9), 0, 1);
        const across = oldX + dx * t - obstacle.x;
        const along = oldZ + dz * t - obstacle.z;
        if (across * across + along * along > radius * radius) continue;
        const top = heightAt(obstacle.x, obstacle.z, run.seed) + obstacle.size;
        if (oldY + (run.y - oldY) * t <= top) return obstacle.type;
      }
    }
    return null;
  }

  function advance(run, input, dt) {
    const oldX = run.x;
    const oldZ = run.z;
    const oldY = run.y;
    const lateral = oldX - trailCenter(oldZ, run.seed);
    const shoulder = Math.max(0, Math.abs(lateral) - 18);
    const targetSteer = clamp(Number(input.steer) || 0, -1, 1);
    const response = run.grounded ? 5.8 : 2.1;
    run.steering += (targetSteer - run.steering) * (1 - Math.exp(-response * dt));

    if (run.grounded) {
      const grade = heightAt(oldX, oldZ - 0.5, run.seed) - heightAt(oldX, oldZ + 0.5, run.seed);
      const drag = run.tucking ? 0.00335 : 0.0085;
      const resistance = 0.26 + 0.75 * Math.abs(run.steering) + Math.min(2.8, shoulder * 0.17);
      const acceleration = GRAVITY * grade - resistance - drag * run.speed * run.speed - (run.braking ? 6.0 : 0);
      run.speed = clamp(run.speed + acceleration * dt, 3.6, 29);
      const bankPull = Math.sign(lateral) * shoulder * shoulder * 0.050;
      const targetVx = clamp(run.speed * 0.68 * run.steering - bankPull, -0.77 * run.speed, 0.77 * run.speed);
      run.vx += (targetVx - run.vx) * (1 - Math.exp(-5.0 * dt));
      run.vx = clamp(run.vx, -0.79 * run.speed, 0.79 * run.speed);
      run.vz = Math.sqrt(run.speed * run.speed - run.vx * run.vx);
    }

    const dx = run.vx * dt;
    const dz = run.vz * dt;
    run.x += dx;
    run.z += dz;
    const ground = heightAt(run.x, run.z, run.seed);
    if (run.grounded) {
      // Snow can push the skier upward. At a convex crest it cannot pull
      // downward faster than gravity, so contact gives way to ballistic flight.
      const behind = heightAt(oldX - dx, oldZ - dz, run.seed);
      const curvatureAcceleration = (ground + behind - 2 * oldY) / (dt * dt);
      run.vy = (ground - behind) / (2 * dt);
      if (curvatureAcceleration < -GRAVITY) run.grounded = false;
    }
    if (run.grounded) {
      run.y = ground;
    } else {
      run.y += run.vy * dt - 0.5 * GRAVITY * dt * dt;
      run.vy -= GRAVITY * dt;
      run.airTime += dt;
      run.maxAirTime = Math.max(run.maxAirTime, run.airTime);
      if (run.y <= ground) {
        run.y = ground;
        run.grounded = true;
        run.airTime = 0;
      }
    }
    run.distance += Math.hypot(dx, dz);
    run.maxSpeed = Math.max(run.maxSpeed, run.speed);
    run.crashType = findCollision(run, oldX, oldZ, oldY);
    run.crashed = run.crashType !== null;
  }

  function step(run, input, dt) {
    if (run.crashed || !Number.isFinite(dt) || dt <= 0) return run;
    run.braking = Boolean(input.brake);
    run.tucking = Boolean(input.tuck) && !run.braking;
    // Bound suspended-tab catch-up and keep contact physics stable at low FPS.
    const elapsed = Math.min(dt, 0.25);
    const steps = Math.ceil(elapsed * 90);
    for (let i = 0; i < steps && !run.crashed; i++) advance(run, input, elapsed / steps);
    return run;
  }

  const api = { createRun, step, heightAt, obstaclesBetween, trailCenter };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SkiPhysics = api;
})(globalThis);
