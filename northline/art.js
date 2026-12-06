/* Locally painted billboards and the first-person ski deck. */
(function () {
  'use strict';

  const sprites = new Map();
  const skiDecks = [];
  const firs = [];
  const TAU = 2 * Math.PI;
  const clamp = (number, low, high) => Math.max(low, Math.min(high, number));

  function randomSource(seed) {
    let state = seed >>> 0;
    return function () {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // A data URI keeps the cropped canvases origin-clean when the game is opened
  // directly from disk. The scene uploads textures after this promise settles.
  function loadFirAtlas() {
    const atlas = window.SkiFirAtlas;
    if (!atlas) return Promise.resolve();
    return new Promise(resolve => {
      const sheet = new Image();
      sheet.onload = () => {
        for (const [left, width] of atlas.frames) {
          const tree = surface(width, sheet.naturalHeight);
          tree.getContext('2d').drawImage(sheet, left, 0, width, tree.height, 0, 0, width, tree.height);
          firs.push(tree);
        }
        resolve();
      };
      // The procedural firs still work if the image decoder is unavailable.
      sheet.onerror = () => resolve();
      sheet.src = atlas.source;
    });
  }
  const ready = loadFirAtlas();

  // Preserve the world anchor at the centre of the base, even on an asymmetric tree.
  function crop(sprite, center) {
    const ctx = sprite.getContext('2d');
    const {width, height} = sprite;
    const data = ctx.getImageData(0, 0, width, height).data;
    let extent = 0, top = height, bottom = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] < 12) continue;
        extent = Math.max(extent, Math.abs(x - center));
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    const left = Math.max(0, center - extent - 1);
    top = Math.max(0, top - 1);
    const result = surface(Math.min(width - left, 2 * (center - left) + 1), bottom - top + 2);
    result.getContext('2d').drawImage(sprite, -left, -top);
    return result;
  }

  function paintFir(variant) {
    const random = randomSource(14007 + variant * 5137);
    const canvas = surface(288, 446);
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    const root = 144, top = 8, tall = 419;
    const crown = 85 + random() * 27;
    const lean = (random() - 0.5) * 12;
    const trunkX = (fraction) => root + lean * (1 - fraction);
    const snowLoad = 0.4 + random() * 0.4;
    ctx.lineCap = 'round';
    const trunk = ctx.createLinearGradient(root - 5, 0, root + 6, 0);
    trunk.addColorStop(0, '#777569');
    trunk.addColorStop(0.32, '#514e43');
    trunk.addColorStop(1, '#2a3534');
    ctx.fillStyle = trunk;
    ctx.beginPath();
    ctx.moveTo(trunkX(0), top);
    ctx.lineTo(root + 5, top + tall);
    ctx.quadraticCurveTo(root, top + tall + 2, root - 5.5, top + tall);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 32; i++) {
      const y = top + tall * (0.7 + random() * 0.29);
      const x = root - 4 + random() * 7;
      ctx.strokeStyle = i % 3 ? '#363d376b' : '#9a92816b';
      ctx.lineWidth = 0.6 + random();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + random(), y + 2 + random() * 8);
      ctx.stroke();
    }

    // Each radial limb carries drooping sprays and an irregular deposit on its upper edge.
    const whorls = 25 + variant % 4;
    let rotation = random() * TAU;
    for (let level = whorls; level >= 0; level--) {
      const fraction = (level + 0.6) / (whorls + 1);
      const baseY = top + fraction * tall * 0.84;
      const length = crown * Math.pow(fraction, 0.75) * (level === whorls ? 0.85 : 1);
      const count = 5 + Math.floor(fraction * 6);
      const limbs = [];
      rotation += 2.39;
      for (let i = 0; i < count; i++) {
        const angle = rotation + (i + random() * 0.65) * TAU / count;
        limbs.push({angle, length: length * (0.77 + random() * 0.36)});
      }
      limbs.sort((a, b) => Math.sin(a.angle) - Math.sin(b.angle));
      for (const limb of limbs) {
        const dx = Math.cos(limb.angle), dz = Math.sin(limb.angle);
        const light = clamp(0.5 - dx * 0.24 + dz * 0.18, 0, 1);
        const radius = limb.length;
        const amount = snowLoad * (0.5 + random() * 0.6);
        const tipDrop = radius * (0.13 + random() * 0.17);
        const sourceX = trunkX(fraction);
        function branchPoint(t) {
          return [
            sourceX + dx * radius * t,
            baseY + tipDrop * Math.sin(t * 2.05) + dz * radius * 0.17 * t
          ];
        }
        const [endX, endY] = branchPoint(1);
        ctx.strokeStyle = dz < 0 ? '#2c3b3b' : '#414d46';
        ctx.lineWidth = 0.7 + 2 * fraction;
        ctx.beginPath();
        ctx.moveTo(sourceX, baseY);
        ctx.quadraticCurveTo((sourceX + endX) / 2, baseY + tipDrop * 0.9, endX, endY);
        ctx.stroke();
        for (let joint = 0; joint < 9; joint++) {
          const t = 0.08 + joint * 0.102;
          const [ax, ay] = branchPoint(t);
          for (const side of [-1, 1]) {
            const splay = limb.angle + side * (0.55 + random() * 0.44);
            const span = (2.8 + radius * (0.3 - 0.21 * t)) * (0.74 + random() * 0.53);
            const ex = ax + Math.cos(splay) * span;
            const ey = ay + (0.22 + random() * 0.45 + 0.14 * Math.sin(splay)) * span;
            const width = (1.1 + 0.105 * span) * (0.78 + random() * 0.5);
            const shade = Math.round(15 * light + random() * 15);
            ctx.fillStyle = 'rgb(' + (16 + shade) + ',' + (37 + shade) + ',' + (39 + shade) + ')';
            ctx.beginPath();
            ctx.moveTo(ax, ay - width);
            ctx.quadraticCurveTo((ax + ex) / 2, ay - width * 0.3, ex, ey);
            // Ragged needle ends break up both backlit and shaded silhouettes.
            for (let k = 7; k > 0; k--) {
              const u = k / 8;
              const x = ax + (ex - ax) * u;
              const y = ay + (ey - ay) * u * u;
              ctx.lineTo(x + Math.cos(splay) * (1 + random() * 2.5), y + width * (1 + random() * 1.55));
              ctx.lineTo(x, y + width * 0.72);
            }
            ctx.closePath();
            ctx.fill();
            if (random() > amount + 0.18) continue;
            const cover = 0.58 + random() * 0.4;
            const snowX = ax + (ex - ax) * cover;
            const snowY = ay + (ey - ay) * cover * cover;
            const value = Math.round(134 + 76 * light + 28 * random());
            ctx.fillStyle = 'rgb(' + (value - 11) + ',' + (value + 3) + ',' + (value + 10) + ')';
            ctx.beginPath();
            ctx.moveTo(ax - 0.3, ay - width * 0.8);
            ctx.quadraticCurveTo(ax + (snowX - ax) * 0.42, ay - width * (1.2 + amount), snowX, snowY);
            ctx.quadraticCurveTo(ax + (snowX - ax) * 0.72, ay + width * 1.8, ax - 0.3, ay + width * 0.25);
            ctx.fill();
          }
        }
      }
    }
    return crop(canvas, root);
  }

  // A faceted granite outcrop with snow pooling on the flatter, upward-facing surfaces.
  function paintRock(variant) {
    const canvas = surface(248, 153);
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    const random = randomSource(5551 + variant * 2843);
    const image = ctx.createImageData(canvas.width, canvas.height);
    const pixels = image.data;
    const depth = new Float32Array(canvas.width * canvas.height).fill(-Infinity);
    const table = Float32Array.from({length: 64 * 64}, random);
    const grain = (x, y) => table[((y & 63) << 6) + (x & 63)];
    function noise(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      let fx = x - ix, fy = y - iy;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = grain(ix, iy) * (1 - fx) + grain(ix + 1, iy) * fx;
      const b = grain(ix, iy + 1) * (1 - fx) + grain(ix + 1, iy + 1) * fx;
      return a * (1 - fy) + b * fy;
    }
    const layers = [], slices = 11;
    const rotation = random() * TAU, lean = (random() - 0.5) * 72;
    const height = 75 + random() * 35;
    const tilt = (random() - 0.5) * 0.46;
    const ribs = Array.from({length: slices}, () => 0.79 + random() * 0.32);
    for (let row = 0; row < 5; row++) {
      const t = row / 4, ring = [];
      const radius = [0.85, 0.98, 0.89, 0.57, 0.15][row];
      for (let i = 0; i < slices; i++) {
        const angle = rotation + TAU * (i + 0.27 * (row % 2) + random() * 0.19) / slices;
        const scale = radius * ribs[i] * (0.9 + random() * 0.18);
        const x = Math.cos(angle) * scale * 106 + lean * t;
        const z = Math.sin(angle) * scale * 72;
        const y = t * height + tilt * x * t + (random() - 0.5) * (row === 0 ? 2.5 : 17);
        ring.push({x, y, z, sx: 124 + x, sy: 131 - y + z * 0.14, ny: 0, light: 0, count: 0});
      }
      layers.push(ring);
    }
    const faces = [];
    function face(a, b, c) {
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
      const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mag = Math.hypot(nx, ny, nz) || 1;
      nx /= mag; ny /= mag; nz /= mag;
      const light = clamp(-nx * 0.52 + ny * 0.79 + nz * 0.31, 0, 1);
      for (const point of [a, b, c]) {
        point.ny += ny;
        point.light += light;
        point.count++;
      }
      faces.push({a, b, c, ny, light});
    }
    function paintFace({a, b, c, ny, light}) {
      const x0 = Math.max(0, Math.floor(Math.min(a.sx, b.sx, c.sx)));
      const x1 = Math.min(canvas.width - 1, Math.ceil(Math.max(a.sx, b.sx, c.sx)));
      const y0 = Math.max(0, Math.floor(Math.min(a.sy, b.sy, c.sy)));
      const y1 = Math.min(canvas.height - 1, Math.ceil(Math.max(a.sy, b.sy, c.sy)));
      const det = (b.sy - c.sy) * (a.sx - c.sx) + (c.sx - b.sx) * (a.sy - c.sy);
      if (Math.abs(det) < 0.01) return;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const v = ((b.sy - c.sy) * (x - c.sx) + (c.sx - b.sx) * (y - c.sy)) / det;
          const w = ((c.sy - a.sy) * (x - c.sx) + (a.sx - c.sx) * (y - c.sy)) / det;
          const u = 1 - v - w;
          if (v < 0 || u < 0 || w < 0) continue;
          const z = a.z * v + b.z * w + c.z * u;
          const index = y * canvas.width + x;
          if (z < depth[index]) continue;
          depth[index] = z;
          const folds = noise(x * 0.037, y * 0.07);
          const sheet = noise(x * 0.061 + y * 0.043, y * 0.39 + 1.9 * folds);
          const fine = grain(x, y);
          const normalY = ny * 0.4 + (a.ny * v + b.ny * w + c.ny * u) * 0.6;
          const illuminated = light * 0.45 + (a.light * v + b.light * w + c.light * u) * 0.55;
          const deposit = normalY * 0.56 + (123 - y) / height * 0.40 + folds * 0.31 + sheet * 0.11 + fine * 0.045;
          const frost = clamp((deposit - 0.70) * 16, 0, 1);
          let stone = 43 + illuminated * 41 + folds * 30 + sheet * 29 + fine * 27;
          if (sheet + 0.08 * fine < 0.23) stone *= 0.65;
          const snow = 170 + illuminated * 52 + folds * 13 + sheet * 4 + fine * 7;
          const color = stone * (1 - frost) + snow * frost;
          const offset = index * 4;
          pixels[offset] = color - 6 * frost;
          pixels[offset + 1] = color + 4;
          pixels[offset + 2] = color + 7 + 3 * frost;
          pixels[offset + 3] = 255;
        }
      }
    }
    for (let j = 0; j < layers.length - 1; j++) {
      for (let i = 0; i < slices; i++) {
        const next = (i + 1) % slices;
        face(layers[j][i], layers[j + 1][i], layers[j][next]);
        face(layers[j][next], layers[j + 1][i], layers[j + 1][next]);
      }
    }
    const summit = {x: lean, y: height + 1, z: 0, sx: 124 + lean, sy: 130 - height, ny: 0, light: 0, count: 0};
    for (let i = 0; i < slices; i++) face(layers[4][i], summit, layers[4][(i + 1) % slices]);
    for (const point of [...layers.flat(), summit]) {
      point.ny /= point.count;
      point.light /= point.count;
    }
    faces.forEach(paintFace);
    ctx.putImageData(image, 0, 0);
    return crop(canvas, 124);
  }

  function sprite(type, variant = 0) {
    const id = (Math.abs(Math.floor(variant)) || 0) % 5;
    if (type === 'pine' && firs.length) return firs[id % firs.length];
    const key = type + id;
    if (!sprites.has(key)) sprites.set(key, type === 'rock' ? paintRock(id) : paintFir(id));
    return sprites.get(key);
  }

  function skiShape(ctx) {
    ctx.beginPath();
    ctx.moveTo(65, 3);
    ctx.bezierCurveTo(85, 3, 101, 21, 103, 42);
    ctx.bezierCurveTo(107, 71, 101, 144, 105, 215);
    ctx.bezierCurveTo(107, 320, 119, 410, 128, 510);
    ctx.lineTo(1, 510);
    ctx.bezierCurveTo(13, 407, 23, 309, 25, 215);
    ctx.bezierCurveTo(29, 133, 22, 66, 27, 40);
    ctx.bezierCurveTo(30, 20, 46, 4, 65, 3);
    ctx.closePath();
  }

  function paintDeck(side) {
    const canvas = surface(132, 510);
    const ctx = canvas.getContext('2d');
    const random = randomSource(8922 + side);
    skiShape(ctx);
    ctx.fillStyle = '#26323b';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const lacquer = ctx.createLinearGradient(20, 0, 115, 0);
    lacquer.addColorStop(0, '#d85d1e');
    lacquer.addColorStop(0.13, '#ff913d');
    lacquer.addColorStop(0.49, '#ff8640');
    lacquer.addColorStop(0.53, '#ee7734');
    lacquer.addColorStop(0.9, '#f87b2d');
    lacquer.addColorStop(1, '#c35820');
    ctx.fillStyle = lacquer;
    ctx.fillRect(0, 0, 132, 510);
    // The cap has a raised, black shovel and a diagonal race livery.
    ctx.fillStyle = '#20292f';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(132, 0); ctx.lineTo(132, 53);
    ctx.lineTo(0, 119); ctx.closePath(); ctx.fill();
    const slope = side === 0 ? 1 : -1;
    ctx.save();
    if (slope < 0) { ctx.translate(132, 0); ctx.scale(-1, 1); }
    ctx.beginPath();
    ctx.moveTo(-5, 243); ctx.lineTo(144, 142); ctx.lineTo(145, 216);
    ctx.lineTo(-5, 318); ctx.closePath();
    ctx.fillStyle = '#243038'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, 323); ctx.lineTo(145, 221); ctx.lineTo(145, 229);
    ctx.lineTo(-5, 331); ctx.closePath();
    ctx.fillStyle = '#34444a'; ctx.fill();
    ctx.restore();
    // Fine engraved contours cross the dark band.
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#d4e6e327';
    for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      ctx.moveTo(-7, 189 + i * 4);
      ctx.bezierCurveTo(32, 147 + i * 4, 58, 248 + i * 2, 139, 163 + i * 3);
      ctx.stroke();
    }
    // Stamped mountain mark on the shovel.
    ctx.strokeStyle = '#eef5f1'; ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(45, 57); ctx.lineTo(57, 41); ctx.lineTo(63, 48); ctx.lineTo(72, 33); ctx.lineTo(85, 54);
    ctx.moveTo(60, 58); ctx.lineTo(72, 42); ctx.lineTo(79, 54); ctx.stroke();
    ctx.save();
    ctx.translate(74, 451); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#20292f';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('NORTHLINE', 0, 0, 138);
    ctx.restore();
    const bend = ctx.createLinearGradient(0, 0, 0, 90);
    bend.addColorStop(0, '#b8d9eea0');
    bend.addColorStop(0.17, '#e6f7ff47');
    bend.addColorStop(0.45, '#58779122');
    bend.addColorStop(1, '#ffffff00');
    ctx.fillStyle = bend; ctx.fillRect(0, 0, 132, 92);
    // Ice grains and fine use marks gather at the edges of the top sheet.
    for (let i = 0; i < 700; i++) {
      const x = random() * 132, y = random() * 510;
      ctx.fillStyle = i % 4 ? '#effaff4a' : '#12273338';
      ctx.fillRect(x, y, random() * 1.3 + 0.3, random() * 2.7 + 0.5);
    }
    ctx.restore();
    skiShape(ctx);
    ctx.strokeStyle = '#3b454b'; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, 506); ctx.bezierCurveTo(33, 283, 27, 178, 28, 71);
    ctx.quadraticCurveTo(27, 16, 60, 6);
    ctx.strokeStyle = '#d0e1e8'; ctx.lineWidth = 2.4; ctx.stroke();
    return canvas;
  }

  function drawSkis(canvas, run) {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const targetW = Math.round(width * ratio), targetH = Math.round(height * ratio);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW; canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!run) return;
    if (!skiDecks.length) skiDecks.push(paintDeck(0), paintDeck(1));
    const steer = run.steering || 0, distance = run.z || 0;
    const airborne = run.grounded === false;
    const air = airborne ? Math.min(1, 4 * (run.airTime || 0)) : 0;
    const scale = Math.min(width * 1.14, height);
    const shift = steer * scale * 0.028;
    const speed = Math.min(1, (run.speed || 0) / 22);
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? -1 : 1;
      const chatter = Math.sin(distance * 0.82 + i * 0.8) * speed * (1 - air) * 0.0017;
      const tipY = height - scale * (0.248 + air * 0.044 + steer * sign * 0.008 + chatter);
      const span = height + scale * 0.039 - tipY;
      const wedge = run.braking && !airborne ? 0.027 : 0;
      const tipX = width / 2 + shift + sign * scale * (0.081 + air * 0.009 - wedge);
      const baseX = width / 2 - shift * 0.23 + sign * scale * (0.118 + wedge);
      const beam = scale * 0.077;
      ctx.setTransform(ratio * beam / 132, 0, ratio * (baseX - tipX) / 510, ratio * span / 510,
        ratio * (tipX - beam / 2), ratio * tipY);
      ctx.drawImage(skiDecks[i], 0, 0);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  window.SkiArt = Object.freeze({sprite, drawSkis, ready});
})();
