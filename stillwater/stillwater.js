'use strict';

const SESSION_KEY = 'stillwater.session.v1';

// Claim the tab at either entry point, before a clone can carry its catches from the arcade to the lake.
(() => {
  try {
    const ownerKey = SESSION_KEY + '.window';
    const previousOwner = sessionStorage.getItem(ownerKey);
    const navigationType = performance.getEntriesByType('navigation')[0]?.type;
    if (window.opener) {
      // Popups copy storage but have their own target name, including across reloads.
      if (!window.name) window.name = 'stillwater-' + crypto.getRandomValues(new Uint32Array(4)).join('-');
      const restoringOldTally = previousOwner === null && ['reload', 'back_forward'].includes(navigationType);
      if (previousOwner !== window.name && !restoringOldTally) sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.setItem(ownerKey, window.name);
    } else {
      // Duplicate tab copies an active document's marker. Leaving this page in the same tab clears it.
      if (navigationType === 'back_forward' && previousOwner !== null) sessionStorage.removeItem(SESSION_KEY);
      const markSessionActive = active => {
        try {
          if (active) sessionStorage.setItem(ownerKey, '');
          else sessionStorage.removeItem(ownerKey);
        } catch { /* Storage can become unavailable after the page loads. */ }
      };
      markSessionActive(true);
      window.addEventListener('pagehide', () => markSessionActive(false));
      window.addEventListener('pageshow', event => { if (event.persisted) markSessionActive(true); });
    }
  } catch { /* The game can still keep this visit in memory. */ }
})();

;
'use strict';

const FISH = [
  {
    id: 'bluegill', name: 'Bluegill', rarity: 'Common', chance: 30,
    minGrams: 140, maxGrams: 820, strength: 0.12,
    note: 'Look for a blue cheek and a copper belly. These small sunfish spend the morning in the reeds beside the dock.'
  },
  {
    id: 'perch', name: 'Yellow Perch', rarity: 'Common', chance: 25,
    minGrams: 220, maxGrams: 1400, strength: 0.26,
    note: 'Dark bars break up a golden flank. Perch often travel together, darting out from the edge of the weed beds.'
  },
  {
    id: 'trout', name: 'Rainbow Trout', rarity: 'Uncommon', chance: 18,
    minGrams: 650, maxGrams: 3400, strength: 0.45,
    note: 'A rose-colored stripe runs along its spotted sides. This quick swimmer is at home in the cool water beyond the dock.'
  },
  {
    id: 'bass', name: 'Black Bass', rarity: 'Uncommon', chance: 14,
    minGrams: 800, maxGrams: 4200, strength: 0.62,
    note: 'Watch for the broad mouth and dark lateral stripe. A bass can turn a quiet stretch of water into a lively fight.'
  },
  {
    id: 'sturgeon', name: 'Lake Sturgeon', rarity: 'Rare', chance: 9,
    minGrams: 4200, maxGrams: 18500, strength: 0.84,
    note: 'Pale bony plates line this long, armored fish. It rises from the deep channel with a slow, powerful pull.'
  },
  {
    id: 'koi', name: 'Golden Koi', rarity: 'Legendary', chance: 4,
    minGrams: 1200, maxGrams: 6800, strength: 1,
    note: 'Its long fins and gold scales catch the first light. Few anglers have seen this elusive resident of Pinefall Lake.'
  }
];

const SHINY_ODDS = 1024;

class FishingGame {
  constructor(random = Math.random) {
    this.random = random;
    this.phase = 'ready';
    this.elapsed = 0;
    this.fish = null;
    this.held = false;
    this.tension = 0;
    this.progress = 0;
    this.reason = '';
  }

  enter(phase) {
    this.phase = phase;
    this.elapsed = 0;
    this.held = false;
  }

  cast() {
    if (!['ready', 'landed', 'missed'].includes(this.phase)) return;
    const roll = this.random() * 100;
    let cumulative = 0;
    this.fish = FISH.find(species => {
      cumulative += species.chance;
      return roll < cumulative;
    }) || FISH[FISH.length - 1];
    const range = this.fish.maxGrams - this.fish.minGrams;
    this.grams = this.fish.minGrams + Math.round(this.random() * range);
    this.waitTime = 1.4 + this.random() * 2.6;
    this.castPosition = 0.60 + this.random() * 0.14;
    this.shiny = this.random() < 1 / SHINY_ODDS;
    this.tension = 0;
    this.progress = 0;
    this.reason = '';
    this.enter('casting');
  }

  hook() {
    if (this.phase !== 'bite') return;
    this.tension = 0.16;
    this.progress = 0.20;
    this.enter('reeling');
  }

  miss(reason) {
    this.reason = reason;
    this.enter('missed');
  }

  step(seconds) {
    this.elapsed += seconds;
    switch (this.phase) {
      case 'casting':
        if (this.elapsed >= 0.72) this.enter('waiting');
        break;
      case 'waiting':
        if (this.elapsed >= this.waitTime) this.enter('bite');
        break;
      case 'bite':
        if (this.elapsed >= 4.3) this.miss('The fish let go. Hook it when the float dips.');
        break;
      case 'reeling':
        this.reel(seconds);
        break;
    }
  }

  reel(seconds) {
    if (this.held) {
      const pull = (1 + Math.sin(this.elapsed * 2.4)) / 2;
      this.tension += seconds * (0.30 + 0.13 * this.fish.strength + pull * 0.09);
      this.progress += seconds * 0.27;
    } else {
      this.tension = Math.max(0.04, this.tension - seconds * 0.62);
      if (this.elapsed > 2) this.progress -= seconds * 0.023;
    }
    if (this.tension >= 1) {
      this.tension = 1;
      this.miss('The line snapped. Release the reel when tension climbs.');
    } else if (this.progress <= 0) {
      this.progress = 0;
      this.miss('The fish swam free. Hold the reel to bring it closer.');
    } else if (this.progress >= 1) {
      this.progress = 1;
      this.enter('landed');
    }
  }
}

const JOURNAL_KEY = 'stillwater.fishing-club.v1';

// Store only completed catches. A damaged entry cannot invalidate other species.
function readJournal(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    saved = null;
  }
  const journal = {};
  for (const fish of FISH) {
    const entry = saved?.[fish.id];
    const valid = Number.isSafeInteger(entry?.count) && entry.count > 0
      && Number.isInteger(entry?.best) && entry.best >= fish.minGrams && entry.best <= fish.maxGrams;
    const shiny = valid && Number.isSafeInteger(entry.shiny) && entry.shiny >= 0 && entry.shiny <= entry.count
      ? entry.shiny : 0;
    journal[fish.id] = valid ? { count: entry.count, best: entry.best, shiny } : { count: 0, best: 0, shiny: 0 };
  }
  return journal;
}

function recordCatch(journal, fish, grams, shiny = false) {
  const entry = journal[fish.id];
  entry.count += 1;
  if (shiny) entry.shiny += 1;
  entry.best = Math.max(entry.best, grams);
}

function weightLabel(grams) {
  return (grams / 1000).toFixed(2) + ' kg';
}

;
'use strict';

const LakeArt = (() => {
  // Draw on a low-resolution grid, including outlines and diagonals.
  function line(ctx, x1, y1, x2, y2, color) {
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    x2 = Math.round(x2);
    y2 = Math.round(y2);
    const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
    let error = dx + dy;
    ctx.fillStyle = color;
    if (x1 === x2 || y1 === y2) {
      ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), dx + 1, 1 - dy);
      return;
    }
    for (;;) {
      ctx.fillRect(x1, y1, 1, 1);
      if (x1 === x2 && y1 === y2) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x1 += sx; }
      if (twice <= dx) { error += dx; y1 += sy; }
    }
  }

  function polygon(ctx, points, color, edge) {
    const ys = points.map(point => point[1]);
    ctx.fillStyle = color;
    for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          cuts.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 1; i < cuts.length; i += 2) {
        const left = Math.ceil(cuts[i - 1]);
        ctx.fillRect(left, y, Math.floor(cuts[i]) - left + 1, 1);
      }
    }
    if (edge) {
      points.forEach((p, i) => line(ctx, ...p, ...points[(i + 1) % points.length], edge));
    }
  }

  function bitmap(ctx, rows, colors, left = 0, top = 0) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = colors[row[x]];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(left + x, top + y, 1, 1);
        }
      }
    });
  }

  const fishStyles = {
    bluegill: {
      shinyColors: ['#352744','#655088','#ac82cd','#dab1e5','#fae2cf','#edaa92','#765289'],
      profile: [[10,13,15],[14,9,18],[19,6,21],[25,5,22],[30,7,20],[34,10,18],[37,12,15]],
      dorsal: [[14,10],[15,5],[17,7],[18,3],[20,5],[21,2],[23,4],[26,3],[29,7]],
      colors: ['#273b40','#497682','#72a7a7','#a6cbaf','#ecbc76','#d68952','#9a7149']
    },
    perch: {
      shinyColors: ['#492c3b','#995166','#eb846e','#ffb585','#ffdbac','#e59772','#713e57'],
      profile: [[10,13,15],[15,10,17],[21,7,19],[28,7,19],[34,9,17],[39,12,15]],
      dorsal: [[14,10],[15,5],[17,7],[19,2],[20,5],[22,2],[23,6],[26,4],[28,8]],
      colors: ['#343f30','#74824a','#c0ac56','#e7ca68','#f6df92','#d98a48','#637044']
    },
    trout: {
      shinyColors: ['#29374f','#426492','#76b6d4','#a5e2df','#e0f2e6','#8a9ed5','#455b8e'],
      profile: [[10,13,15],[16,10,17],[24,8,19],[31,8,18],[38,10,17],[43,12,14]],
      dorsal: [[18,10],[21,5],[24,4],[25,8],[29,9]],
      colors: ['#283d43','#637e77','#91b7a3','#c3d4ae','#dfd9b1','#d28981','#596e67']
    },
    bass: {
      shinyColors: ['#252d4d','#414d86','#768bc3','#b1bde6','#e5e2cd','#8a78ae','#45375e'],
      profile: [[9,13,15],[13,11,17],[19,7,20],[26,6,21],[33,7,20],[38,9,18],[42,12,15]],
      dorsal: [[13,11],[15,6],[17,8],[19,3],[21,6],[23,2],[25,5],[29,4],[32,7]],
      colors: ['#2a392e','#61774c','#99ab67','#bdc791','#e1d7a3','#a99b64','#516840']
    },
    sturgeon: {
      shinyColors: ['#412d35','#85504c','#bc7b67','#eebd9a','#ffdbac','#c38276','#714758'],
      profile: [[9,13,15],[15,11,16],[23,9,18],[31,9,18],[37,10,16],[41,12,15],[46,13,13]],
      dorsal: [[11,12],[13,7],[16,5],[17,11]],
      colors: ['#2b3948','#526982','#8199aa','#c2cbbd','#d2d2b9','#718597','#44596f']
    },
    koi: {
      shinyColors: ['#203d42','#387c78','#70c7a9','#b0e8c6','#f1efd0','#83cfc1','#347e78'],
      profile: [[11,13,16],[16,10,19],[22,7,20],[28,6,20],[35,8,18],[40,11,16],[42,12,14]],
      dorsal: [[15,11],[18,6],[22,4],[27,3],[30,5],[30,8]],
      colors: ['#573d2a','#be803b','#eeb750','#ffdc79','#ffebaf','#f3c16a','#b77537']
    }
  };

  const fishCache = new Map();
  function fishSprite(id, shiny = false) {
    const key = shiny ? id + '-shiny' : id;
    if (fishCache.has(key)) return fishCache.get(key);
    const sprite = document.createElement('canvas');
    sprite.width = 49;
    sprite.height = 29;
    const ctx = sprite.getContext('2d');
    const { profile, dorsal, colors, shinyColors } = fishStyles[id];
    const [ink, back, flank, light, belly, fin, marks] = shiny ? shinyColors : colors;
    const tail = id === 'koi' ? [[13,12],[7,10],[1,6],[2,12],[6,15],[1,22],[8,20],[14,16]]
      : [[12,12],[7,11],[2,id === 'sturgeon' ? 4 : 8],[3,13],[5,15],[2,20],[7,19],[13,16]];
    polygon(ctx, tail, fin, ink);
    line(ctx, 4, 10, 9, 13, light);
    line(ctx, 4, 18, 10, 15, back);
    polygon(ctx, dorsal, fin, ink);
    for (let x = 17; x < 26; x += 3) line(ctx, x, 6, x + 1, 9, marks);
    const maxBottom = Math.max(...profile.map(p => p[2]));
    polygon(ctx, [[16,maxBottom-3],[23,maxBottom-1],[19,maxBottom+3],[16,maxBottom+3]], fin, ink);
    polygon(ctx, [[26,maxBottom-2],[30,maxBottom-2],[27,maxBottom+4],[24,maxBottom+2]], fin, ink);

    for (let segment = 1; segment < profile.length; segment++) {
      const a = profile[segment - 1], b = profile[segment];
      for (let x = a[0]; x <= b[0]; x++) {
        const mix = (x - a[0]) / (b[0] - a[0]);
        const top = Math.round(a[1] + (b[1] - a[1]) * mix);
        const bottom = Math.round(a[2] + (b[2] - a[2]) * mix);
        for (let y = top; y <= bottom; y++) {
          const depth = (y - top) / (bottom - top || 1);
          let color = depth < 0.28 ? back : depth < 0.65 ? flank : depth < 0.8 ? light : belly;
          if (id === 'perch' && x < 32 && (x + Math.floor(y / 4)) % 6 < 2 && depth < 0.60) color = marks;
          if (id === 'bluegill' && x < 27 && x % 5 < 2 && depth < 0.56) color = back;
          if (id === 'trout' && depth > 0.42 && depth < 0.64) color = '#dca09a';
          if (id === 'bass' && depth > 0.35 && depth < 0.59 && x % 7 !== 0) color = marks;
          if (id === 'sturgeon' && (x + y) % 5 < 2 && (y === top + 1 || depth > 0.4 && depth < 0.62)) color = belly;
          if (id === 'koi' && (x + Math.floor(y / 3)) % 9 < 3 && depth < 0.76) color = light;
          if ((x * 3 + y * 7) % 17 === 0 && depth < 0.37) color = marks;
          if (y === top || y === bottom) color = ink;
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    const nose = profile[profile.length - 1][0];
    const eye = id === 'sturgeon' ? nose - 9 : nose - 5;
    line(ctx, eye - 4, 11, eye - 5, 14, light);
    line(ctx, eye - 5, 14, eye - 3, 17, back);
    polygon(ctx, [[eye-6,14],[eye-3,15],[eye-8,19],[eye-10,18]], fin, marks);
    ctx.fillStyle = '#f8e6ad'; ctx.fillRect(eye - 1,10,3,3);
    ctx.fillStyle = ink; ctx.fillRect(eye,10,2,2);
    line(ctx, nose - 3, 14, nose, 13, marks);
    if (id === 'bluegill') line(ctx, eye - 4, 12, eye - 3, 14, '#365f79');
    if (id === 'sturgeon' || id === 'koi') line(ctx, nose - 2, 15, nose - 3, 17, light);
    if (shiny) {
      bitmap(ctx, ['..*..','..*..','**+**','..*..','..*..'], { '*':'#f4db98', '+':'#fff9de' }, 38, 2);
    }
    fishCache.set(key, sprite);
    return sprite;
  }

  const icons = {
    book: ['............','.####..####.','##...##...##','##...##...##','##...##...##','##...##...##','##...##...##','##...##...##','##...##...##','.####..####.','.....##.....','............'],
    pin: ['....####....','...######...','..###..###..','..##....##..','..###..###..','...######...','...######...','....####....','....####....','.....##.....','............','............'],
    help: ['...######...','..#......#..','.#...##...#.','#...#..#...#','#......#...#','#.....#....#','#....#.....#','#..........#','.#...#....#.','..#......#..','...######...','............'],
    sound: ['......#.....','.....##..#..','....###...#.','.######.#..#','.######..#.#','.######..#.#','.######.#..#','....###...#.','.....##..#..','......#.....','............','............'],
    muted: ['......#.....','.....##.....','....###.....','.######.#..#','.######..##.','.######..##.','.######.#..#','....###.....','.....##.....','......#.....','............','............'],
    fish: ['............','.....##.....','....####....','#..######...','###.#####.#.','.###########','.##########.','###.######..','#...####....','.....##.....','............','............'],
    rod: ['.......####.','......##..##','.....##....#','....##.....#','...##......#','..##.......#','..###......#','.##.#.....##','##.##......#','##..........','............','............'],
    close: ['............','............','..##....##..','..###..###..','...######...','....####....','....####....','...######...','..###..###..','..##....##..','............','............'],
    check: ['............','............','..........##','.........##.','........##..','..#....##...','.###..##....','..#####.....','...###......','....#.......','............','............'],
    trophy: ['...######...','.##########.','.#.######.#.','.#.######.#.','..########..','....####....','.....##.....','.....##.....','....####....','...######...','............','............'],
    save: ['............','.#########..','.##.....###.','.##.....###.','.##########.','.##########.','.##.....###.','.##.###.###.','.##.....###.','.##########.','............','............']
  };

  function icon(canvas, name, color = '#d7decb') {
    canvas.width = 12;
    canvas.height = 12;
    bitmap(canvas.getContext('2d'), icons[name], { '#': color });
  }

  function floatSprite(ctx, x, y) {
    bitmap(ctx, [
      '...d...','...y...','...y...','..rrr..','.rhrrs.','rhhrrrs',
      'rwwwwds','.wwwwd.','..wwd..','...d...','...d...'
    ], { d:'#38433d', y:'#ffd28a', r:'#e9774f', s:'#a4473a', h:'#ffb478', w:'#f7f0ca' }, x - 3, y - 7);
  }

  function wordmark(canvas) {
    const letters = {
      S:['..#####.','.##...##','###.....','.####...','...####.','.....###','##...###','.######.'],
      t:['..##.','..##.','#####','..##.','..##.','..##.','..##.','...##'],
      i:['##','..','##','##','##','##','##','##'],
      l:['##.','##.','##.','##.','##.','##.','##.','.##'],
      w:['.........','.........','##.....##','##..#..##','##.###.##','#########','.#######.','.##...##.'],
      a:['.......','.......','.#####.','....###','.######','##...##','##...##','.######'],
      e:['.......','.......','.#####.','##...##','#######','##.....','###..##','.#####.'],
      r:['......','......','##.###','###..#','##....','##....','##....','##....']
    };
    const name = [...'Stillwater'].map(letter => letters[letter]);
    canvas.width = name.reduce((width, letter) => width + letter[0].length + 1, -1);
    canvas.height = 8;
    let x = 0;
    for (const letter of name) {
      bitmap(canvas.getContext('2d'), letter, { '#':'#f5efdb' }, x);
      x += letter[0].length + 1;
    }
  }

  function drawBrand(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.translate(22, 20);
    ctx.rotate(-0.32);
    ctx.drawImage(fishSprite('koi'), -23, -15);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    line(ctx, 3, 29, 10, 29, '#79aaa0');
    line(ctx, 8, 32, 21, 32, '#79aaa0');
    line(ctx, 11, 34, 16, 34, '#547d75');
    ctx.fillStyle = '#abd2b7'; ctx.fillRect(2,25,2,1); ctx.fillRect(6,24,1,1);
  }

  function statusArt(canvas, fishId, shiny = false) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    if (fishId) {
      ctx.drawImage(fishSprite(fishId, shiny), 0, 3, 30, 20);
      return;
    }
    ctx.save();
    ctx.translate(17, 13);
    ctx.rotate(0.32);
    ctx.scale(1.5, 1.5);
    floatSprite(ctx, 0, 0);
    ctx.restore();
    line(ctx, 5, 20, 13, 20, '#81aea1');
    line(ctx, 15, 21, 23, 21, '#547f78');
    line(ctx, 9, 23, 16, 23, '#7aa498');
  }

  return { line, polygon, bitmap, fishSprite, icon, floatSprite, wordmark, drawBrand, statusArt };
})();

;
'use strict';

const LakeScene = (() => {
  const { line, polygon, bitmap, fishSprite, floatSprite } = LakeArt;
  const clamp = (number, low, high) => Math.min(high, Math.max(low, number));

  function dock(ctx, end, height) {
    const far = Math.round(height * 0.745);
    const near = far + 10;
    const backAt = x => far + Math.round(16 * (1 - x / end));
    const frontAt = x => near + Math.round(26 * (1 - x / end));
    const timber = ['#a37654','#ae8058','#b28660','#b88b60','#ab8059'];
    for (const position of [0.23, 0.66, 0.96]) {
      const x = Math.round(end * position), y = frontAt(x);
      const width = position < 0.5 ? 6 : 4;
      const foot = y + 20;
      ctx.fillStyle = '#163e42aa'; ctx.fillRect(x - 6, foot, width + 10, 1);
      ctx.fillStyle = '#19454188'; ctx.fillRect(x, foot + 2, width - 1, 6);
      ctx.fillStyle = '#473e36'; ctx.fillRect(x, y, width + 1, 20);
      ctx.fillStyle = '#735b42'; ctx.fillRect(x, y + 3, width - 1, 16);
      ctx.fillStyle = '#a07b51'; ctx.fillRect(x + width - 2, y + 6, 1, 12);
    }
    polygon(ctx, [[-8,frontAt(-8)],[end,near],[end,near+5],[-8,frontAt(-8)+7]], '#604733', '#413d34');
    line(ctx, 0, frontAt(0)+3, end, near+2, '#8c6849');
    for (let x = -16, i = 0; x < end; i++) {
      const next = Math.min(end, x + Math.max(7, Math.round(14 - 5 * x / end)));
      const a = [x - 9, backAt(x)], b = [next - 9, backAt(next)];
      const c = [next, frontAt(next)], d = [x, frontAt(x)];
      polygon(ctx, [a,b,c,d], timber[i % timber.length]);
      line(ctx, ...b, ...c, '#6e523e');
      line(ctx, a[0]+1, a[1], b[0]-1, b[1], '#d6a775');
      line(ctx, d[0]+1, d[1], c[0]-1, c[1], '#c69668');
      const mid = Math.round((x + next) / 2);
      line(ctx, mid-5, backAt(mid)+3, mid-2, backAt(mid)+8, '#916d4f');
      if (i % 3 !== 0) {
        ctx.fillStyle = '#685c49'; ctx.fillRect(x + 1, frontAt(x) - 2, 1, 1);
        line(ctx, mid-2, frontAt(mid)-5, mid, frontAt(mid)-3, '#c3986e');
      }
      x = next;
    }
    // A tackle box and its little brass latch sit behind the angler.
    const boxX = Math.round(end * 0.48) - 7, boxY = frontAt(boxX) - 7;
    polygon(ctx, [[boxX-2,boxY],[boxX+12,boxY-2],[boxX+15,boxY],[boxX+1,boxY+3]], '#514f3e');
    ctx.fillStyle = '#30443d'; ctx.fillRect(boxX, boxY-8, 14, 9);
    ctx.fillStyle = '#54786c'; ctx.fillRect(boxX+1, boxY-6, 12, 6);
    ctx.fillStyle = '#84a294'; ctx.fillRect(boxX, boxY-8, 14, 3);
    ctx.fillStyle = '#b7c0a0'; ctx.fillRect(boxX+1, boxY-8, 12, 1);
    ctx.fillStyle = '#414b3e'; ctx.fillRect(boxX+4,boxY-11,6,1);
    ctx.fillRect(boxX+4,boxY-10,1,2); ctx.fillRect(boxX+9,boxY-10,1,2);
    ctx.fillStyle = '#e0b469'; ctx.fillRect(boxX+6, boxY-5, 2, 2);
    return backAt(end - 18) + 6;
  }

  function angler(ctx, left, top) {
    ctx.save();
    ctx.translate(left, top);
    const edge = '#323a36';
    // Boots, waders, amber jacket, pack, then the forward sleeve and hands.
    polygon(ctx, [[9,25],[16,24],[16,30],[13,35],[7,35],[8,31]], '#4e6558', edge);
    polygon(ctx, [[15,24],[21,24],[21,31],[23,35],[17,35],[15,30]], '#71806a', edge);
    line(ctx, 19,27,20,31,'#98a088');
    polygon(ctx, [[7,33],[13,33],[13,35],[16,36],[16,37],[6,37],[6,36]], '#51483c', edge);
    polygon(ctx, [[17,33],[22,33],[23,35],[26,35],[27,37],[16,37]], '#584c3c', edge);
    line(ctx, 7,34,12,34,'#9d8257'); line(ctx, 18,34,21,34,'#ad8b5c');
    polygon(ctx, [[11,14],[17,13],[21,15],[23,21],[20,26],[12,27],[7,25],[7,18]], '#c28a42', edge);
    polygon(ctx, [[13,15],[18,15],[20,18],[19,24],[12,24],[10,20]], '#e0aa58');
    line(ctx, 13,16,12,20,'#f4ca78');
    line(ctx, 10,25,19,25,'#715538');
    polygon(ctx, [[9,16],[12,15],[14,15],[13,23],[11,23]], '#745936');
    polygon(ctx, [[6,16],[10,16],[11,18],[10,25],[6,27],[3,25],[3,20]], '#61735a', edge);
    ctx.fillStyle = '#93a17a'; ctx.fillRect(4,18,5,3);
    ctx.fillStyle = '#ad9164'; ctx.fillRect(4,21,6,2);
    ctx.fillStyle = '#d4bb88'; ctx.fillRect(7,21,1,2);
    polygon(ctx, [[12,7],[19,6],[21,9],[21,10],[23,11],[22,12],[21,12],[20,15],[16,16],[12,13]], '#e6af7c', edge);
    ctx.fillStyle = '#f5c991'; ctx.fillRect(17,8,3,3); ctx.fillRect(18,11,4,2);
    ctx.fillStyle = '#805e43'; ctx.fillRect(11,8,4,5); ctx.fillRect(14,12,2,2);
    ctx.fillStyle = edge; ctx.fillRect(20,9,1,2);
    line(ctx, 17,14,19,14,'#b27a52');
    polygon(ctx, [[8,7],[9,3],[12,1],[18,1],[20,3],[21,6],[25,6],[25,7],[18,8],[9,8]], '#cb6447', edge);
    line(ctx, 11,3,16,2,'#ef9c6b');
    ctx.fillStyle = '#e7885d'; ctx.fillRect(10,4,8,2);
    ctx.fillStyle = '#a6513f'; ctx.fillRect(8,6,12,2);
    line(ctx, 16,6,25,6,'#ef9e6b');
    polygon(ctx, [[17,15],[20,16],[21,19],[24,19],[25,17],[27,18],[26,22],[22,23],[18,21]], '#cd934d', edge);
    line(ctx, 19,17,20,19,'#f3c777');
    ctx.fillStyle = '#e4b37b'; ctx.fillRect(24,18,3,3);
    ctx.fillStyle = '#f6c891'; ctx.fillRect(26,17,2,3);
    ctx.restore();
  }

  function curve(ctx, from, middle, to, color) {
    const count = Math.max(8, Math.ceil(Math.abs(to.x - from.x) / 4));
    let last = from;
    for (let i = 1; i <= count; i++) {
      const t = i / count, s = 1 - t;
      const x = s*s*from.x + 2*s*t*middle.x + t*t*to.x;
      const y = s*s*from.y + 2*s*t*middle.y + t*t*to.y;
      line(ctx, last.x, last.y, x, y, color);
      last = { x, y };
    }
  }

  function ripple(ctx, x, y, width, color) {
    x = Math.round(x); y = Math.round(y); width = Math.round(width);
    ctx.fillStyle = color;
    ctx.fillRect(x-width,y,Math.max(2,width/2|0),1);
    ctx.fillRect(x+width/2,y+1,Math.max(2,width/2|0),1);
    ctx.fillRect(x-width/2,y+2,width-1,1);
  }

  function drawWater(ctx, width, height, time) {
    for (let i = 0; i < 22; i++) {
      const cycle = (time * 0.28 + i * 0.273) % 1;
      const x = width * ((i * 0.327 + 0.07) % 1) + cycle * 3;
      const y = height * (0.56 + ((i * 0.731) % 1) * 0.41);
      const sunlight = Math.abs(x / width - 0.68) < 0.13;
      ctx.globalAlpha = Math.sin(Math.PI * cycle) * (sunlight ? 0.6 : 0.35);
      line(ctx, x, y, x + 2 + (i % 4), y, sunlight ? '#ffe2a1' : '#8acbb4');
    }
    ctx.globalAlpha = 1;
    // Submerged silhouettes drift between the dock and the deeper water.
    for (let i = 0; i < 2; i++) {
      const x = Math.round(width * (0.43 + 0.42 * i) + Math.sin(time*0.12+i)*9);
      const y = Math.round(height * (0.90 - i * 0.17) + Math.sin(time*0.16+i));
      ctx.fillStyle = '#174b4b55'; ctx.fillRect(x,y,7,2); ctx.fillRect(x+2,y-1,4,1);
      ctx.fillRect(x-2,y-1,2,4);
    }
  }

  class Scene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.foreground = document.createElement('canvas');
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const h = 172;
      const w = rect.height > 0 ? Math.round(h * rect.width / rect.height) : 0;
      if (this.hand && this.canvas.width === w && this.canvas.height === h) return;
      this.end = Math.round(w * (w < 290 ? 0.32 : 0.29));
      // A collapsed preview has no dock to project onto the pixel grid.
      if (this.end < 1) {
        this.hand = null;
        return;
      }
      this.canvas.width = this.foreground.width = w;
      this.canvas.height = this.foreground.height = h;
      const ctx = this.foreground.getContext('2d');
      const feet = dock(ctx, this.end, h);
      const left = this.end - 35, top = feet - 38;
      line(ctx, left+4, feet, left+25, feet-1, '#6e6048');
      angler(ctx, left, top);
      this.hand = { x: left+27, y: top+18 };
      this.ctx.imageSmoothingEnabled = false;
    }

    draw(game, time) {
      if (!this.hand) return;
      const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawWater(ctx, w, h, time);
      ctx.drawImage(this.foreground, 0, 0);
      const phase = game.phase, hand = this.hand;
      const rodLength = clamp(w * 0.15, 24, 44);
      let angle = -0.86 + 0.015 * Math.sin(time * 1.4);
      if (phase === 'casting') {
        const t = clamp(game.elapsed / 0.72, 0, 1);
        angle = t < 0.32 ? -0.86 - 1.12 * Math.sin(t / 0.32 * Math.PI/2)
          : -1.98 + 1.41 * Math.sin((t - 0.32) / 0.68 * Math.PI/2);
      } else if (['waiting','bite','reeling'].includes(phase)) {
        angle = phase === 'reeling' ? -1.05 + game.tension*0.30 : -0.57;
      }
      const bend = phase === 'reeling' ? 2 + game.tension * 6 : 1;
      const tip = {x: hand.x+Math.cos(angle)*rodLength, y: hand.y+Math.sin(angle)*rodLength+bend};
      const mid = {x: hand.x+(tip.x-hand.x)*0.42, y: hand.y+(tip.y-hand.y)*0.68-4};
      curve(ctx, hand, mid, tip, '#37403c');
      line(ctx, hand.x+2,hand.y-2,hand.x+Math.cos(angle)*rodLength*0.38,hand.y+Math.sin(angle)*rodLength*0.45-2,'#e3b773');
      line(ctx, hand.x-3,hand.y+4,hand.x+1,hand.y-1,'#614c38');
      ctx.fillStyle = '#434c48'; ctx.fillRect(hand.x+1,hand.y+1,3,3);
      ctx.fillStyle = '#c0b99b'; ctx.fillRect(hand.x+2,hand.y+1,1,2);

      const rest = {x: tip.x+3, y: hand.y+14+Math.sin(time*1.6)};
      const target = {x: w * (game.castPosition || 0.65), y: h*0.79};
      let lure = { ...rest };
      const onWater = ['waiting','bite','reeling'].includes(phase);
      if (phase === 'casting') {
        const t = clamp((game.elapsed / 0.72 - 0.24) / 0.76, 0, 1);
        lure.x = rest.x + (target.x-rest.x)*t;
        lure.y = rest.y + (target.y-rest.y)*t - Math.sin(t*Math.PI)*h*0.30;
      } else if (onWater) {
        const reel = phase === 'reeling' ? game.progress : 0;
        lure.x = target.x - reel * (target.x - this.end - 13) + Math.sin(time * (reel ? 4 : 1)) * (reel ? 4 : 1);
        lure.y = target.y + Math.sin(time * (phase === 'bite' ? 9 : 2.2)) * (phase === 'bite' ? 2.3 : 0.8);
      } else if (phase === 'landed') {
        lure = { x:tip.x+1, y:hand.y+3+Math.sin(time*2) };
      }
      const slack = onWater ? 8*(1-game.tension) : 2;
      curve(ctx, tip, { x:(tip.x+lure.x)/2-1, y:(tip.y+lure.y)/2+slack }, lure, '#ffecd0c9');
      const x = Math.round(lure.x), y = Math.round(lure.y);
      if (onWater) {
        const cycle = (time * (phase === 'waiting' ? 0.75 : 1.5)) % 1;
        ctx.globalAlpha = 1-cycle*0.8;
        ripple(ctx, x, y+2, 4+cycle*9, '#d1e5c5');
        ctx.globalAlpha = 1;
      }
      if (phase === 'landed') {
        ctx.drawImage(fishSprite(game.fish.id, game.shiny), x-21, y-5, 25, 15);
        for (const [dx,dy] of [[-15,-8],[5,5]]) {
          line(ctx, x+dx-1,y+dy,x+dx+1,y+dy,'#fff1b2');
          line(ctx, x+dx,y+dy-1,x+dx,y+dy+1,'#fff1b2');
        }
      } else {
        floatSprite(ctx, x, y);
      }
      if (phase === 'bite') {
        bitmap(ctx, ['.#####.','#######','###.###','###.###','###.###','#######','###.###','.#####.','...#...'],
          { '#':'#ffcb70', '.':undefined }, x-3, y-21);
        line(ctx, x,y-19,x,y-17,'#3a392e');
        ctx.fillStyle = '#3a392e'; ctx.fillRect(x,y-15,1,1);
      }
    }
  }
  return Scene;
})();

;
'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const game = new FishingGame();
  const action = byId('action');
  const scene = new LakeScene(byId('scene'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const activePhases = ['casting', 'waiting', 'bite', 'reeling'];
  const dialogs = [...document.querySelectorAll('dialog')];
  const inDialog = () => dialogs.some(dialog => dialog.open);
  const sessionPanel = byId('session-panel');
  const sessionToggle = byId('session-toggle');
  let session;
  try { session = readJournal(sessionStorage.getItem(SESSION_KEY)); } catch { session = readJournal(null); }
  let journal, canSave = true, soundOn = false, audio = null;
  let catchNumber = 0;
  let firstOfSpecies = false, recordBroken = false;
  let strained = false, holdOwner = null, activePointer = null, pointerPhase = null;
  let frame = 0, previousTime = null, lastPaint = 0, lakeTime = 0;

  try {
    journal = readJournal(localStorage.getItem(JOURNAL_KEY));
    soundOn = localStorage.getItem('stillwater.sound') === 'on';
  } catch {
    journal = readJournal(null);
    canSave = false;
  }

  function soundButton() {
    const supported = Boolean(window.AudioContext || window.webkitAudioContext);
    if (!supported) soundOn = false;
    const label = soundOn ? 'Sound on' : 'Sound off';
    byId('sound-label').textContent = label;
    byId('sound').setAttribute('aria-pressed', String(soundOn));
    byId('sound').disabled = !supported;
    byId('sound').title = supported ? (soundOn ? 'Turn sound off' : 'Turn sound on') : 'Sound unavailable';
    LakeArt.icon(byId('sound-icon'), soundOn ? 'sound' : 'muted', soundOn ? '#f5c880' : '#d7decb');
  }

  function enableAudio() {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {
      soundOn = false;
      soundButton();
    }
  }

  function tones(notes) {
    if (!soundOn || !audio || audio.state === 'closed') return;
    for (const [frequency, start, duration] of notes) {
      const when = audio.currentTime + start;
      const oscillator = audio.createOscillator(), volume = audio.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, when);
      volume.gain.exponentialRampToValueAtTime(0.056, when + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, when + duration);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(when);
      oscillator.stop(when + duration + 0.01);
      oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
    }
  }

  byId('sound').addEventListener('click', event => {
    soundOn = !soundOn;
    enableAudio();
    soundButton();
    if (soundOn) tones([[440,0,0.10],[660,0.09,0.16]]);
    try { localStorage.setItem('stillwater.sound', soundOn ? 'on' : 'off'); } catch { /* Session preference still works. */ }
    if (event.detail > 0) action.focus({ preventScroll: true });
  });

  LakeArt.drawBrand(byId('brand-fish'));
  LakeArt.wordmark(byId('wordmark'));
  document.querySelectorAll('[data-icon]').forEach(canvas => LakeArt.icon(canvas, canvas.dataset.icon, canvas.dataset.color));
  LakeArt.icon(document.querySelector('.location .icon'), 'pin', '#f0c57e');
  soundButton();

  function setSessionOpen(open) {
    sessionPanel.hidden = !open;
    sessionToggle.setAttribute('aria-expanded', String(open));
    previousTime = null;
    if (open) {
      release();
      cancelAnimationFrame(frame);
      frame = 0;
    } else schedule();
  }

  sessionToggle.addEventListener('click', () => setSessionOpen(sessionPanel.hidden));
  function closeSessionOutside(event) {
    if (!sessionPanel.hidden && !byId('session-catches').contains(event.target)) setSessionOpen(false);
  }
  document.addEventListener('pointerdown', closeSessionOutside, true);
  document.addEventListener('focusin', closeSessionOutside);

  function openDialog(dialog) {
    release();
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
    if (!dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    }
  }

  byId('help').addEventListener('click', () => openDialog(byId('guide')));
  for (const dialog of dialogs) {
    dialog.querySelectorAll('.close, [data-dismiss]').forEach(button => {
      button.addEventListener('click', event => {
        const backToLake = button.hasAttribute('data-dismiss') || event.detail > 0;
        dialog.close(backToLake ? 'lake' : '');
      });
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right
          || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close('lake');
    });
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'lake') {
        action.focus({ preventScroll: true });
        const bounds = action.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
          document.querySelector('.game-frame').scrollIntoView({ block: 'start' });
        }
      }
      previousTime = null;
      schedule();
    });
  }

  function drawFishTile(canvas, id, shiny = false) {
    const sprite = LakeArt.fishSprite(id, shiny);
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    canvas.getContext('2d').drawImage(sprite, 0, 0);
  }

  function showEntry(fish) {
    const entry = byId('entry');
    entry.dataset.rarity = fish.rarity;
    byId('entry-name').textContent = fish.name;
    byId('entry-rarity').textContent = fish.rarity;
    byId('entry-note').textContent = fish.note;
    byId('entry-count').textContent = journal[fish.id].count;
    byId('entry-best').textContent = journal[fish.id].best ? weightLabel(journal[fish.id].best) : '—';
    const shiny = journal[fish.id].shiny;
    byId('entry-shiny').textContent = shiny;
    byId('entry-shiny-art').hidden = byId('regular-caption').hidden = shiny === 0;
    if (shiny) drawFishTile(byId('entry-shiny-sprite'), fish.id, true);
    drawFishTile(byId('entry-sprite'), fish.id);
    openDialog(entry);
  }

  const cards = FISH.map(fish => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'specimen';
    card.dataset.rarity = fish.rarity;
    card.innerHTML = '<span class="specimen-art"><canvas aria-hidden="true"></canvas></span>'
      + '<span class="specimen-name"></span><span class="rarity"></span>'
      + '<span class="specimen-stats"><span class="species-count"></span><span class="species-best"></span><span class="shiny-count" hidden></span></span>'
      + '<canvas class="specimen-mark" aria-hidden="true" hidden></canvas>';
    card.querySelector('.specimen-name').textContent = fish.name;
    card.querySelector('.rarity').textContent = fish.rarity;
    LakeArt.icon(card.querySelector('.specimen-mark'), 'check', '#b9d79e');
    card.addEventListener('click', () => showEntry(fish));
    byId('species-grid').append(card);
    return card;
  });

  function updateSession() {
    const caught = FISH.filter(fish => session[fish.id].count > 0);
    const total = caught.reduce((sum, fish) => sum + session[fish.id].count, 0);
    byId('total-caught').textContent = total;
    byId('session-tally').textContent = total + ' fish · ' + caught.length + ' species';
    byId('session-species').replaceChildren(...caught.map(fish => {
      const row = document.createElement('li'), count = document.createElement('b');
      count.textContent = session[fish.id].count;
      row.append(fish.name, count);
      return row;
    }));
  }

  function updateJournal() {
    let found = 0, best = 0, biggestName = '';
    FISH.forEach((fish, index) => {
      const entry = journal[fish.id], caught = entry.count > 0;
      const card = cards[index];
      card.classList.toggle('collected', caught);
      card.querySelector('.specimen-mark').hidden = !caught;
      const bestLabel = entry.best ? weightLabel(entry.best) : '—';
      card.querySelector('.species-count').textContent = entry.count + ' caught';
      card.querySelector('.species-best').textContent = 'Best ' + bestLabel;
      const shinyLabel = card.querySelector('.shiny-count');
      shinyLabel.hidden = !entry.shiny;
      shinyLabel.textContent = '✦ ' + entry.shiny + ' shiny';
      drawFishTile(card.querySelector('.specimen-art canvas'), fish.id, entry.shiny > 0);
      card.setAttribute('aria-label', fish.name + ', ' + fish.rarity + ', '
        + (caught ? entry.count + ' caught, best ' + bestLabel : 'undiscovered')
        + (entry.shiny ? ', ' + entry.shiny + ' shiny' : '') + '. Open journal entry.');
      if (caught) found++;
      if (entry.best > best) { best = entry.best; biggestName = fish.name; }
    });
    byId('collection-text').textContent = found + ' / ' + FISH.length + ' species';
    [...byId('collection-marks').children].forEach((mark, index) => mark.classList.toggle('filled', index < found));
    byId('best-catch').textContent = best ? biggestName + ' · ' + weightLabel(best) : '—';
    byId('save-label').textContent = canSave ? 'Saves in this browser' : 'This visit only';
  }

  function refreshJournal() {
    updateJournal();
    if (byId('entry').open) {
      const fish = FISH.find(item => item.name === byId('entry-name').textContent);
      if (fish) showEntry(fish);
    }
  }

  function readLatest() {
    try { journal = readJournal(localStorage.getItem(JOURNAL_KEY)); }
    catch { canSave = false; }
  }

  function landFish() {
    const { fish, grams, shiny } = game;
    recordCatch(session, fish, grams, shiny);
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* This visit still counts in memory. */ }
    updateSession();

    // The tab tally is immediate. The shared read, increment and write must run together.
    const currentCatch = ++catchNumber;
    function save() {
      if (canSave) readLatest();
      const entry = journal[fish.id];
      if (currentCatch === catchNumber) {
        firstOfSpecies = entry.count === 0;
        recordBroken = grams > entry.best;
      }
      recordCatch(journal, fish, grams, shiny);
      if (canSave) {
        try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal)); } catch { canSave = false; }
      }
      refreshJournal();
      if (game.phase === 'landed' && currentCatch === catchNumber) controls();
    }
    firstOfSpecies = recordBroken = false;
    if (canSave && navigator.locks) {
      // Only retry a refused request, never replay a callback that already ran.
      let started = false;
      navigator.locks.request(JOURNAL_KEY, () => {
        started = true;
        save();
      }).catch(error => {
        if (started) throw error;
        save();
      });
    } else save();
  }

  window.addEventListener('storage', event => {
    if (canSave && (event.key === JOURNAL_KEY || event.key === null)) {
      // Another write may already have superseded the event's snapshot.
      readLatest();
      refreshJournal();
    }
  });

  function controls() {
    const phase = game.phase;
    let title, detail, label;
    switch (phase) {
      case 'ready':
        title = 'Ready to cast'; detail = 'Watch your float for a bite.'; label = 'Cast line'; break;
      case 'casting':
        title = 'Casting out'; detail = 'Let the float settle on the water.'; label = 'Casting…'; break;
      case 'waiting':
        title = 'Waiting for a bite'; detail = 'Be ready to hook the fish when the float dips.'; label = 'Waiting…'; break;
      case 'bite':
        title = 'A bite!'; detail = 'Hook the fish before it lets go.'; label = 'Hook fish'; break;
      case 'reeling':
        title = strained ? 'Ease off the reel' : 'Fish on the line';
        detail = strained ? 'Let go to lower the line tension.' : 'Hold to reel. Release to ease tension.';
        label = game.held ? (holdOwner === 'assistive' ? 'Release reel' : 'Reeling…') : 'Hold to reel'; break;
      case 'landed':
        title = (game.shiny ? 'Shiny ' : '') + game.fish.name + ' landed!';
        detail = weightLabel(game.grams) + (firstOfSpecies ? ' · New species in your journal.' : recordBroken ? ' · A personal best for this species.' : ' · Added to your journal.');
        label = 'Cast again'; break;
      case 'missed':
        title = 'It got away'; detail = game.reason; label = 'Cast again'; break;
    }
    for (const [id, text] of [['status-title', title], ['status-detail', detail], ['action-label', label]]) {
      if (byId(id).textContent !== text) byId(id).textContent = text;
    }
    action.classList.toggle('held', game.held);
    action.setAttribute('aria-disabled', String(phase === 'casting' || phase === 'waiting'));
    if (phase === 'reeling') action.setAttribute('aria-pressed', String(game.held));
    else action.removeAttribute('aria-pressed');
  }

  function gauges() {
    const progress = Math.round(game.progress * 100), tension = Math.round(game.tension * 100);
    for (const [id, value] of [['progress-meter',progress],['tension-meter',tension]]) {
      const meter = byId(id);
      if (meter.getAttribute('aria-valuenow') !== String(value)) {
        meter.setAttribute('aria-valuenow', value);
        meter.firstElementChild.style.transform = 'scaleX(' + (value / 100) + ')';
      }
    }
    const progressText = byId('progress-text');
    if (progressText.textContent !== progress + '%') progressText.textContent = progress + '%';
    const high = game.tension >= 0.72 || (strained && game.tension >= 0.59);
    if (high !== strained) {
      strained = high;
      if (high) tones([[240,0,0.10],[208,0.11,0.14]]);
      controls();
    }
    byId('reel-hud').classList.toggle('strained', high);
    const tensionText = byId('tension-text'), label = high ? 'High!' : 'Steady';
    if (tensionText.textContent !== label) tensionText.textContent = label;
  }

  function phaseChanged() {
    activePointer = null;
    holdOwner = null;
    strained = false;
    switch (game.phase) {
      case 'casting': tones([[330,0,0.11],[510,0.07,0.13]]); break;
      case 'waiting': tones([[208,0,0.13],[156,0.05,0.12]]); break;
      case 'bite': tones([[698,0,0.13],[932,0.13,0.18]]); break;
      case 'reeling': tones([[392,0,0.08],[523,0.08,0.12]]); break;
      case 'missed': tones([[294,0,0.15],[196,0.14,0.23]]); break;
      case 'landed':
        landFish();
        tones([[523,0,0.15],[659,0.10,0.14],[784,0.20,0.16],[1046,0.31,0.25]]);
        break;
    }
    document.querySelector('.game-frame').dataset.phase = game.phase;
    byId('reel-hud').hidden = game.phase !== 'reeling';
    if (game.phase === 'reeling') gauges();
    LakeArt.statusArt(byId('status-art'), game.phase === 'landed' ? game.fish.id : null, game.shiny);
    controls();
    scene.draw(game, reducedMotion.matches ? 0 : lakeTime);
  }

  function press(owner) {
    if (!sessionPanel.hidden || inDialog() || document.hidden) return;
    enableAudio();
    const before = game.phase;
    if (before === 'bite') game.hook();
    else if (before === 'reeling') {
      if (!holdOwner) { holdOwner = owner; game.held = true; controls(); }
    } else game.cast();
    if (game.phase !== before) phaseChanged();
    schedule();
  }

  function release(owner) {
    if (owner && owner !== holdOwner) return;
    holdOwner = null;
    if (game.held) { game.held = false; controls(); }
  }

  action.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    pointerPhase = game.phase;
    if (pointerPhase === 'bite') {
      press('pointer');
      return;
    }
    if (pointerPhase !== 'reeling') return;
    if (activePointer !== null && action.hasPointerCapture(activePointer)) return;
    event.preventDefault();
    action.focus({ preventScroll: true });
    activePointer = event.pointerId;
    try { action.setPointerCapture(event.pointerId); } catch { /* A window-level release also ends the hold. */ }
    press('pointer');
  });

  function endPointer(event) {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    release('pointer');
  }
  window.addEventListener('pointerup', endPointer, true);
  window.addEventListener('pointercancel', endPointer, true);
  action.addEventListener('lostpointercapture', endPointer);
  action.addEventListener('contextmenu', event => event.preventDefault());
  action.addEventListener('click', event => {
    // Hook and reel gestures already acted on press. A release belongs to that gesture.
    const startedIn = pointerPhase;
    pointerPhase = null;
    if ((event.detail > 0 || event.pointerType) && startedIn
        && (startedIn === 'bite' || startedIn === 'reeling' || startedIn !== game.phase)) return;
    if (holdOwner === 'assistive') release('assistive');
    else press('assistive');
  });

  document.addEventListener('keydown', event => {
    if (!sessionPanel.hidden) {
      if (event.key === 'Escape') { setSessionOpen(false); sessionToggle.focus(); }
      return;
    }
    if (inDialog() || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code !== 'Space' && !(event.key === 'Enter' && event.target === action)) return;
    const otherControl = event.target.closest?.('button, a, input, select, textarea, [contenteditable="true"]');
    if (otherControl && otherControl !== action) return;
    event.preventDefault();
    if (!event.repeat) press(event.code || event.key);
  });
  document.addEventListener('keyup', event => {
    if (event.code === 'Space' || event.key === 'Enter') release(event.code || event.key);
  });

  function schedule() {
    if (frame || document.hidden || inDialog() || !sessionPanel.hidden) return;
    if (reducedMotion.matches && !activePhases.includes(game.phase)) return;
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (document.hidden || inDialog() || !sessionPanel.hidden) return;
    const seconds = previousTime === null ? 0 : Math.min((now - previousTime) / 1000, 0.12);
    previousTime = now;
    const before = game.phase;
    game.step(seconds);
    if (game.phase !== before) phaseChanged();
    if (game.phase === 'reeling') gauges();
    lakeTime += seconds;
    const fps = activePhases.includes(game.phase) ? 24 : 12;
    if (before === game.phase && now - lastPaint >= 1000 / fps) {
      scene.draw(game, reducedMotion.matches ? 0 : lakeTime);
      lastPaint = now;
    }
    schedule();
  }

  function pauseAway() {
    release();
    activePointer = null;
    previousTime = null;
    if (activePhases.includes(game.phase) && !inDialog()) openDialog(byId('pause'));
  }
  window.addEventListener('blur', pauseAway);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame); frame = 0;
      pauseAway();
    } else { previousTime = null; schedule(); }
  });

  function resize() {
    scene.resize();
    scene.draw(game, reducedMotion.matches ? 0 : lakeTime);
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(byId('lake'));
  else window.addEventListener('resize', resize);
  reducedMotion.addEventListener('change', () => { previousTime = null; resize(); schedule(); });
  updateSession();
  updateJournal();
  phaseChanged();
  schedule();
})();
