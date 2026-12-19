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
  },
  {
    id: 'char', name: 'Arctic Char', rarity: 'Common', chance: 30,
    minGrams: 340, maxGrams: 3500, strength: 0.16,
    note: 'Cream spots scatter across the dark blue back. A flash of orange gives this char away beneath the floating ice.'
  },
  {
    id: 'capelin', name: 'Capelin', rarity: 'Common', chance: 25,
    minGrams: 20, maxGrams: 75, strength: 0.09,
    note: 'A whole school can turn together like a single silver ribbon. Watch for tiny ripples along the gravel shore.'
  },
  {
    id: 'cod', name: 'Polar Cod', rarity: 'Uncommon', chance: 18,
    minGrams: 110, maxGrams: 750, strength: 0.37,
    note: 'Three little fins break up the outline of its back. This quiet hunter slips through the shade below the ice.'
  },
  {
    id: 'wolffish', name: 'Wolffish', rarity: 'Uncommon', chance: 14,
    minGrams: 1600, maxGrams: 8600, strength: 0.64,
    note: 'Dark bands help it disappear into rocky crevices. Its jaws can crack open the shells of crabs and sea urchins.'
  },
  {
    id: 'halibut', name: 'Halibut', rarity: 'Rare', chance: 9,
    minGrams: 9000, maxGrams: 46000, strength: 0.83,
    note: 'Both eyes look up from a speckled brown side. A puff of sand marks the spot where it left the seabed.'
  },
  {
    id: 'shark', name: 'Greenland Shark', rarity: 'Legendary', chance: 4,
    minGrams: 170000, maxGrams: 860000, strength: 1,
    note: 'A shadow longer than the dock glides out of the deep. This slow-moving giant may have known the bay for centuries.'
  },
  {
    id: 'piranha', name: 'Piranha', rarity: 'Common', chance: 30,
    minGrams: 230, maxGrams: 1850, strength: 0.27,
    note: 'Look for the bright red belly between the roots. In the still pools, a falling seed is enough to draw a crowd.'
  },
  {
    id: 'tetra', name: 'Neon Tetra', rarity: 'Common', chance: 25,
    minGrams: 1, maxGrams: 2, strength: 0.06,
    note: 'A streak of electric blue cuts through the tea-colored water. These tiny fish gather in the shade of fallen leaves.'
  },
  {
    id: 'discus', name: 'Discus', rarity: 'Uncommon', chance: 18,
    minGrams: 80, maxGrams: 360, strength: 0.38,
    note: 'Seen head-on, it nearly disappears. One turn reveals a round fan of turquoise lines and copper scales.'
  },
  {
    id: 'peacock', name: 'Peacock Bass', rarity: 'Uncommon', chance: 14,
    minGrams: 1200, maxGrams: 7800, strength: 0.65,
    note: 'A gold ring frames the dark spot beside its tail. It waits behind sunken branches before lunging into open water.'
  },
  {
    id: 'catfish', name: 'Redtail Catfish', rarity: 'Rare', chance: 9,
    minGrams: 7800, maxGrams: 42000, strength: 0.88,
    note: 'Long whiskers brush the riverbed as it searches for a meal. Its scarlet tail glows in the shallows.'
  },
  {
    id: 'arapaima', name: 'Arapaima', rarity: 'Legendary', chance: 4,
    minGrams: 48000, maxGrams: 160000, strength: 1,
    note: 'A deep gulp echoes across the pool as this giant surfaces for air. Ruby scales shimmer along its tail.'
  }
];

const WATERS = [
  { id: 'pinefall', name: 'Pinefall Lake', required: 0, fish: FISH.slice(0, 6) },
  { id: 'glacier', name: 'Glacier Bay', required: 3, fish: FISH.slice(6, 12) },
  { id: 'emerald', name: 'Emerald Rainforest', required: 8, fish: FISH.slice(12, 18) }
];

function discovered(journal) {
  return FISH.filter(fish => journal[fish.id].count > 0).length;
}

const SHINY_ODDS = 1024;

class FishingGame {
  constructor(random = Math.random) {
    this.random = random;
    this.travel(WATERS[0]);
  }

  travel(water) {
    this.water = water;
    this.enter('ready');
    this.fish = null;
    this.shiny = false;
    this.grams = 0;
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
    const pool = this.water.fish;
    this.fish = pool.find(species => {
      cumulative += species.chance;
      return roll < cumulative;
    }) || pool[pool.length - 1];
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
  if (grams < 100) return grams + ' g';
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
    },
    char: {
      profile: [[10,13,15],[16,10,17],[24,7,19],[31,8,19],[38,10,16],[43,12,14]],
      dorsal: [[19,9],[20,6],[25,3],[27,9]],
      colors: ['#153145','#2c566e','#638c9b','#f58c57','#ffca8e','#ec7042','#fff2bc'],
      shinyColors: ['#301e52','#594095','#9679d9','#e58fd1','#ffcdbc','#e76393','#fff1ea']
    },
    capelin: {
      profile: [[9,13,15],[16,12,16],[28,10,17],[35,10,16],[42,12,14]],
      dorsal: [[17,12],[21,7],[23,7],[24,11]],
      colors: ['#253c50','#568183','#8cc5b4','#d9f9de','#e6e8e3','#71989f','#3f6871'],
      shinyColors: ['#462b39','#96583a','#e7b756','#fff393','#fff2da','#cb8f47','#a2503f']
    },
    cod: {
      profile: [[10,12,15],[20,10,18],[30,7,20],[37,9,19],[42,12,16],[45,13,14]],
      dorsal: [[12,12],[14,7],[17,6],[17,10],[20,6],[24,5],[24,9],[28,3],[30,4],[32,9]],
      colors: ['#3a3835','#70624e','#ae946e','#dbbf8c','#ffeacb','#978053','#624f45'],
      shinyColors: ['#203c45','#317566','#61b083','#abcf85','#fff5bd','#5d9076','#347565']
    },
    wolffish: {
      profile: [[9,12,16],[16,10,17],[25,8,19],[32,6,20],[39,7,20],[42,9,18],[43,12,17]],
      dorsal: [[10,12],[12,8],[20,5],[29,3],[35,4],[37,8]],
      colors: ['#272443','#524d78','#9089ae','#b3b3d1','#dfd7c6','#77769d','#3b385d'],
      shinyColors: ['#3c283a','#9d4758','#de7b77','#f8a37c','#f9ddb4','#b75763','#752e50']
    },
    halibut: {
      profile: [[10,12,16],[17,8,20],[23,5,23],[28,5,23],[34,8,20],[39,12,16],[42,13,14]],
      dorsal: [[11,12],[17,5],[25,2],[32,3],[38,10],[26,10]],
      colors: ['#40323a','#825842','#b78154','#dbb474','#ffde99','#9e693e','#693e35'],
      shinyColors: ['#162e4b','#345386','#579cb9','#81dce6','#e5f4ff','#5886af','#323965']
    },
    shark: {
      profile: [[9,13,15],[18,10,17],[26,8,19],[34,8,19],[42,9,18],[45,10,16],[47,13,14]],
      dorsal: [[16,11],[20,4],[22,6],[26,9]],
      tail: [[12,12],[6,5],[1,2],[5,13],[2,21],[8,18],[12,16]],
      colors: ['#18283b','#3d4e64','#677c8c','#98adb1','#d2d9cc','#4d627a','#34445b'],
      shinyColors: ['#2f254a','#795097','#bc83c1','#e8b1dd','#ffdeca','#8853a4','#5c3b79']
    },
    piranha: {
      profile: [[10,13,15],[16,9,19],[21,6,22],[27,5,23],[33,7,21],[37,11,18],[39,14,16]],
      dorsal: [[16,10],[19,4],[25,2],[27,6]],
      colors: ['#352635','#556276','#a4acb4','#f34a30','#ff844f','#ab4941','#36384b'],
      shinyColors: ['#1e3144','#40798d','#6ed6c4','#f7bc45','#ffed82','#55b3b4','#344565']
    },
    tetra: {
      profile: [[10,13,15],[16,11,18],[23,8,19],[28,9,18],[33,11,16],[36,13,14]],
      dorsal: [[16,11],[20,5],[22,5],[24,10]],
      colors: ['#1c1741','#274a94','#20dcff','#ff3149','#fbc4ad','#845482','#95fff9'],
      shinyColors: ['#2a2748','#654db4','#e595ff','#62eb9d','#f9eeab','#b271dd','#fff4ff']
    },
    discus: {
      profile: [[11,11,17],[15,6,22],[21,3,25],[27,3,25],[32,6,22],[36,11,17],[38,13,15]],
      dorsal: [[11,12],[14,4],[20,1],[26,1],[30,5],[25,8]],
      colors: ['#3e2330','#933d36','#ed7942','#ffb556','#ffcc78','#e75437','#57efdb'],
      shinyColors: ['#321d55','#533587','#895fc5','#e896e1','#ffbdcf','#b66dce','#ffe985']
    },
    peacock: {
      profile: [[10,13,15],[16,10,18],[21,7,20],[29,6,20],[36,8,19],[42,10,16],[44,13,15]],
      dorsal: [[13,11],[14,7],[19,4],[22,7],[24,3],[26,6],[28,2],[31,7]],
      colors: ['#26302b','#587632','#9eb639','#ebc437','#fff196','#f38733','#343b32'],
      shinyColors: ['#212840','#30717a','#5dc7ba','#87f2d6','#e9efc3','#fe9b77','#283c56']
    },
    catfish: {
      profile: [[9,12,16],[16,10,19],[24,7,21],[31,7,21],[38,9,20],[43,11,18],[45,14,16]],
      dorsal: [[19,10],[24,2],[25,3],[28,9]],
      colors: ['#251b2a','#3e3b4a','#706066','#ffecaa','#ffe4b0','#f24928','#302636'],
      shinyColors: ['#211438','#583d84','#9d6ca7','#ffafa5','#ffcee3','#48dac6','#442964']
    },
    arapaima: {
      profile: [[9,12,16],[17,8,20],[28,7,20],[36,9,19],[42,10,17],[47,12,14]],
      dorsal: [[10,13],[12,7],[16,5],[23,5],[24,9]],
      tail: [[12,11],[6,8],[3,8],[1,11],[1,17],[4,20],[9,19],[13,16]],
      colors: ['#162f31','#205f55','#4e9774','#9fc378','#f3cf8f','#ec533b','#e43d31'],
      shinyColors: ['#35233f','#684779','#a974ae','#eaacc4','#ffdfad','#efab35','#ffcf60']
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
    const tail = fishStyles[id].tail || (id === 'koi' ? [[13,12],[7,10],[1,6],[2,12],[6,15],[1,22],[8,20],[14,16]]
      : [[12,12],[7,11],[2,id === 'sturgeon' ? 4 : 8],[3,13],[5,15],[2,20],[7,19],[13,16]]);
    polygon(ctx, tail, fin, ink);
    line(ctx, 4, 10, 9, 13, light);
    line(ctx, 4, 18, 10, 15, back);
    polygon(ctx, dorsal, fin, ink);
    if (!['shark', 'char', 'capelin', 'cod', 'tetra', 'catfish'].includes(id)) {
      for (let x = 17; x < 26; x += 3) line(ctx, x, 6, x + 1, 9, marks);
    }
    const maxBottom = Math.max(...profile.map(p => p[2]));
    if (id === 'halibut' || id === 'discus') {
      polygon(ctx, [[11,16],[17,23],[24,27],[32,25],[37,18],[25,15]], fin, ink);
    } else if (id !== 'shark') {
      polygon(ctx, [[16,maxBottom-3],[23,maxBottom-1],[19,maxBottom+3],[16,maxBottom+3]], fin, ink);
      polygon(ctx, [[26,maxBottom-2],[30,maxBottom-2],[27,maxBottom+4],[24,maxBottom+2]], fin, ink);
    }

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
          if (id === 'char' && depth < 0.53 && (x * 2 + y * 3) % 9 === 0) color = belly;
          if (id === 'capelin' && y === 13) color = light;
          if (id === 'cod' && depth < 0.56 && (x * y) % 7 < 2) color = marks;
          if (id === 'wolffish' && (x + Math.floor(y / 4)) % 5 < 2 && x < 34 && depth < 0.8) color = marks;
          if (id === 'halibut' && (x * 7 + y * 3) % 11 < 2) color = (x % 2 ? marks : belly);
          if (id === 'piranha' && depth > 0.55 && y > 14) color = light;
          if (id === 'tetra' && depth > 0.28 && depth < 0.53) color = marks;
          if (id === 'tetra' && x < 25 && y > 13) color = light;
          if (id === 'discus' && (x + Math.round(Math.sin(y * 0.7))) % 4 === 0) color = marks;
          if (id === 'peacock' && x < 33 && x % 6 < 3 && depth < 0.63) color = marks;
          if (id === 'catfish' && depth > 0.48 && depth < 0.68) color = light;
          if (id === 'arapaima' && (x + Math.floor(y / 2) % 2) % 3 === 0) color = x < 24 ? marks : back;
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
    if (id === 'cod') line(ctx, nose - 2, 15, nose - 3, 19, belly);
    if (id === 'halibut') {
      ctx.fillStyle = belly; ctx.fillRect(35, 15, 3, 3);
      ctx.fillStyle = ink; ctx.fillRect(36, 15, 2, 2);
    }
    if (id === 'shark') {
      polygon(ctx, [[28,15],[34,15],[26,24],[24,24]], fin, ink);
      for (let x = 34; x <= 38; x += 2) line(ctx, x, 11, x - 1, 15, marks);
    }
    if (id === 'piranha' || id === 'wolffish') {
      line(ctx, nose - 5, 15, nose, 14, ink);
      ctx.fillStyle = '#fff5dc'; ctx.fillRect(nose - 4, 15, 1, 1); ctx.fillRect(nose - 2, 15, 1, 1);
    }
    if (id === 'peacock') {
      ctx.fillStyle = belly; ctx.fillRect(12, 12, 5, 5);
      ctx.fillStyle = ink; ctx.fillRect(13, 13, 3, 3);
    }
    if (id === 'catfish') {
      line(ctx, 43, 15, 32, 23, light); line(ctx, 32, 23, 23, 24, light);
      line(ctx, 44, 16, 40, 21, light); line(ctx, 44, 15, 48, 18, light);
    }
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

  function climate(ctx, id, w, h, time) {
    if (id === 'glacier') {
      for (let i = 0; i < 45; i++) {
        const drift = Math.sin(time * 0.72 + i * 5) * 4;
        const x = (w * ((i * 0.613) % 1) + drift + w) % w;
        const y = (i * 89 + time * (6 + i % 6)) % h;
        ctx.fillStyle = i % 3 ? '#d8f6ff9e' : '#ffffffd9';
        ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      }
    } else if (id === 'emerald') {
      // Fine rain with small, staggered rings away from the float.
      for (let i = 0; i < 56; i++) {
        const cycle = (time * (0.47 + (i % 9) * 0.05) + i * 0.391) % 1;
        const x = Math.floor(w * ((0.08 + i * 0.373) % 1) - 6 * cycle);
        const y = Math.floor(h * cycle);
        ctx.fillStyle = '#c2f6ec55';
        ctx.fillRect(x, y, 1, 2 + i % 3);
        if (i < 9 && cycle < 0.4) {
          ripple(ctx, x, Math.floor(h * (0.57 + (i * 0.16) % 0.41)), 2 + cycle * 7, '#d1f6e87a');
        }
      }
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
      if (time) climate(ctx, game.water?.id, w, h, time);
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

const WorldMap = (() => {
  const ports = [[71, 91], [191, 43], [234, 124]];
  const width = 320, height = 178;

  // This chart has its own repeatable brush strokes. Opening it never rolls a fish.
  function paint(canvas) {
    const c = canvas.getContext('2d');
    let seed = 502;
    const rand = n => (seed = seed * 16807 % 2147483647) % n;
    function box(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    function oval(x, y, rx, ry, color) {
      for (let i = -ry; i <= ry; i++) {
        const span = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2));
        box(x - span, y + i, span * 2 + 1, 1, color);
      }
    }
    function wave(x, y) {
      return Math.sin(x * .11 + Math.cos(y * .1)) * 2 + 1.8 * Math.cos(y * .21 + x * .15)
        + Math.sin(.47 * y - .34 * x) * 1.3 + Math.cos(.91 * x + .64 * y) * .8;
    }
    box(0, 0, width, height, '#215967');
    for (let y = 0; y < height; ++y) {
      for (let x = 0; x < width; ++x) {
        const a = wave(x / 2, y * 2);
        if (a < -1) box(x,y,1,1,'#205460');
        if (a > 1) box(x,y,1,1,'#255f6c');
        if (rand(80) === 1) box(x,y,rand(5)+1,1,rand(5) ? '#387884' : '#65a199');
      }
    }
    // Overlapping contours create shoals, cliffs and ridges along the coast.
    function island(x0,y0,rx,ry,palette) {
      const cliffs = [];
      for (let y = y0 - ry - 14; y <= y0 + ry + 14; ++y) {
        for (let x = x0 - rx - 14; x <= x0 + rx + 14; ++x) {
          const d = (1 - Math.hypot((x - x0) / rx, (y - y0) / ry)) * ry + wave(x,y);
          if (d <= -10) continue;
          if (d < -7) box(x,y,1,1,'#246a74');
          else if (d < -3) box(x,y,1,1,'#338887');
          else if (d < -1) box(x,y,1,1,'#61b0a6');
          else if (d < 0) box(x,y,1,1,'#aae4cc');
          else {
            const level = d < 2 ? 0 : d < 4 ? 1 : d + rand(4) < 11 ? 2 : 3 + rand(2);
            cliffs.push([x,y,level]);
          }
        }
      }
      for (const [x,y,level] of cliffs) {
        box(x,y-3,1,1,palette[level]);
        box(x,y-2,1,3,rand(4) ? '#705647' : '#947152');
      }
    }
    const prairie = ['#ecd69b','#c9ae68','#a6af5a','#84a451','#83a056'];
    const ice = ['#eff4db','#8abaca','#c1ddd9','#e3eee3','#dbe9e5'];
    const tropics = ['#ecc878','#d3ac5c','#acbd4a','#719840','#799940'];
    island(65,88,58,44,prairie);
    island(19,139,8,7,prairie);
    island(190,43,47,28,ice);
    island(250,20,9,5,ice);
    island(235,128,60,36,tropics);
    island(304,90,9,9,tropics);
    island(143,151,12,8,tropics);
    function peak(x,y,h,snow) {
      for (let j = h; j >= 0; --j) {
        const l = Math.round(j * .85 + rand(3)), r = Math.round(j * .94 + rand(3));
        for (let k = -l; k <= r; ++k) {
          const shade = k + j * .25 + Math.sin(j * .5) > 0;
          const cap = j < h * snow + 3 * Math.sin(k * .85) + rand(3);
          const color = cap ? (shade ? '#a9c9d6' : '#fffbea') :
            shade ? (rand(4) ? '#3c5570' : '#49627a') : (rand(4) ? '#778a97' : '#97a6ac');
          box(x+k, y-h+j+rand(2),1,1,color);
        }
      }
    }
    function pine(x,y,h,frost) {
      box(x-3,y,8,2,frost ? '#95b9bf' : '#658347');
      box(x-1,y-4,2,5,'#503e37');
      for (let i = 0; i < 3; ++i) {
        const n = 2 + i;
        for (let j=0;j<=n;j++) {
          const top = y-h+i*3+j;
          box(x-j,top,2*j+1,1,'#154348');
          box(x-j,top,j+1,1,frost ? '#bedbdb' : i === 0 ? '#63a367' : '#338157');
        }
      }
    }
    peak(48,67,25,.21); peak(72,64,19,.24);
    for (let i=0; i<44; ++i) {
      const y=65+Math.floor(i*1.4), x=rand(2)?22+rand(24):94+rand(19);
      pine(x,y,11+rand(3),false);
    }
    oval(69,90,31,20,'#bac367');
    oval(69,90,29,18,'#abd6a4');
    oval(69,90,27,17,'#459f9d');
    oval(69,90,24,15,'#297788');
    for (let i=0;i<28;i++) box(48+rand(37),80+rand(21),rand(6)+2,1,'#7ccdb3');
    for (let i=0;i<11;i++) pine(44+rand(41),116+rand(11),12,false);
    // A tiny lookout above the western pier.
    box(32,92,11,10,'#ab6836');
    box(34,95,3,3,'#fce393'); box(39,96,3,6,'#523f31');
    for (let i=0;i<6;i++) box(33-i,87+i,8+i*2,1,i===5?'#793a25':'#db673a');
    box(43,99,12,2,'#b97948');
    peak(167,42,24,.55); peak(194,40,37,.56); peak(213,52,26,.54); peak(180,54,26,.46);
    for (let i=0;i<15;i++) pine(163+rand(49),56+rand(10),12,true);
    for (const [x,y] of [[220,68],[245,44],[157,65],[139,37],[177,82]]) {
      box(x-4,y,9,3,'#6fa6bf'); box(x-5,y-1,9,2,'#e3faed'); box(x-2,y-3,6,2,'#bcd8df');
    }
    for (let i=0; i<63; ++i) {
      const x=236+11*Math.sin(i*.14)+.16*i;
      box(x-6,i+97,13,1,'#d3c671'); box(x-5,i+97,11,1,'#4faea1'); box(x-4,i+97,9,1,'#28847f');
    }
    for (let i=0;i<110;i++) {
      const y=105+Math.floor(i*.45), x=181+rand(105);
      if (Math.abs(x-236-11*Math.sin((y-97)*.14)-.16*(y-97)) < 10 || Math.hypot((x-235)/53,(y-128)/32) > 1) continue;
      box(x-1,y-7,3,8,'#654936');
      oval(x,y-8,7,6,'#1f5544'); oval(x-1,y-10,6,5,'#408445'); oval(x-2,y-12,4,3,'#80b845');
      if (rand(3) === 0) box(x+2,y-10,2,2,'#f47d46');
    }
    // Broken cream route, hand-placed above the water between ports.
    for (let i=0;i<2;i++) {
      const [x,y]=ports[i], [u,v]=ports[i+1];
      const count = i ? 19 : 26;
      for (let k=2;k<count-1;k++) {
        const t=k/count, arc=Math.sin(Math.PI*t);
        const px=x+(u-x)*t+(i ? 38*arc : 0), py=y+(v-y)*t+(i ? -5 : 13)*arc;
        box(px-1,py-1,4,4,'#164e50');box(px,py,2,2,'#ffdc93');
      }
    }
    // Compass rose
    const cx=28, cy=23;
    for (let i=0;i<48;i++) box(cx+10*Math.sin(i*.131),cy+10*Math.cos(i*.131),1,1,'#85ada0');
    for (let i=0;i<14;i++) {
      const d=Math.floor((13-i)/3);
      box(cx-i,cy-d,1,d*2+1,'#d1b379'); box(cx+i,cy-d,1,d*2+1,'#f5dfa8');
      box(cx-d,cy-i,d*2+1,1,'#fff2bc'); box(cx-d,cy+i,d*2+1,1,'#b5945b');
    }
    box(cx-1,cy-1,3,3,'#185461');
  }

  function render(dialog, currentWater, journal, onTravel) {
    if (!dialog.querySelector('.atlas')) {
      dialog.innerHTML = `
        <div class="atlas-head">
          <h2 id="map-title">World map</h2>
          <span class="atlas-count"></span>
          <button type="button" class="atlas-close" aria-label="Close map" autofocus>×</button>
        </div>
        <div class="atlas" role="group" aria-label="Select a fishing destination">
          <canvas aria-hidden="true" width="${width}" height="${height}"></canvas>
          ${WATERS.map((place, i) => `
            <button type="button" data-pin="${place.id}" style="left:${ports[i][0]*100/width}%;top:${ports[i][1]*100/height}%">
              <span class="atlas-tip" aria-hidden="true"></span>
              <span class="atlas-label">${place.name}</span>
            </button>`).join('')}
        </div>
        <div class="atlas-footer">
          <div aria-live="polite" aria-atomic="true"><strong></strong><p id="travel-info"></p></div>
          <button type="button" class="dialog-action" id="travel" aria-describedby="travel-info"></button>
        </div>`;
      paint(dialog.querySelector('canvas'));
      dialog.querySelector('.atlas-close').onclick = () => dialog.close('lake');
    }
    const pins = [...dialog.querySelectorAll('[data-pin]')];
    const total = discovered(journal);
    const selected = dialog.open && pins.find(pin => pin.getAttribute('aria-pressed') === 'true');
    dialog.querySelector('.atlas-count').textContent = total + ' / 18 species';
    const travel = dialog.querySelector('#travel');
    function select(place) {
      const here = place === currentWater;
      const left = place.required - total;
      const caught = place.fish.filter(f => journal[f.id].count > 0).length;
      dialog.querySelector('.atlas-footer strong').textContent = place.name;
      dialog.querySelector('#travel-info').textContent = left > 0
        ? 'Discover ' + left + ' more species to unlock ' + place.name + '.'
        : (!here && dialog.dataset.casting === 'true' ? 'Travel ends this cast' : here ? 'You’re here' : 'Ready to explore') + ' · ' + caught + ' / ' + place.fish.length + ' species';
      travel.disabled = left > 0;
      travel.textContent = left > 0 ? 'Locked' : here ? 'Back to fishing' : 'Travel here';
      travel.onclick = () => {
        if (here) dialog.close('lake');
        else if (left <= 0) onTravel(place);
      };
      pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin.dataset.pin === place.id)));
    }
    pins.forEach((pin, i) => {
      const place = WATERS[i];
      const locked = total < place.required;
      pin.dataset.locked = String(locked);
      pin.setAttribute('aria-current', String(place === currentWater));
      pin.setAttribute('aria-label', place.name + (locked ? ', locked' : place === currentWater ? ', current location' : ', available'));
      pin.onclick = () => select(place);
    });
    select(selected ? WATERS[pins.indexOf(selected)] : currentWater);
    if (!dialog.open) dialog.scrollTop = 0;
  }
  return { render };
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

  const map = byId('world-map');
  const landscape = document.querySelector('.landscape');
  const homeImage = landscape.getAttribute('src');
  const waterKey = 'stillwater.destination';
  const regions = [...document.querySelectorAll('[data-region]')];
  const route = byId('journal-route');
  let viewing = game.water, milestone = '', pendingTrip = null;
  const scenery = {
    pinefall: 'a mountain lake at sunrise',
    glacier: 'a moonlit bay beneath the northern lights',
    emerald: 'a rainforest pool beneath a waterfall'
  };

  function background(water) {
    return water === WATERS[0] ? homeImage : 'assets/' + water.id + '.webp';
  }

  function setWater(water) {
    game.travel(water);
    viewing = water;
    milestone = '';
    if (landscape.getAttribute('src') !== background(water)) landscape.src = background(water);
    byId('lake').dataset.water = water.id;
    byId('water-name').textContent = water.name;
    document.querySelector('.location').setAttribute('aria-label', water.name + ', open world map');
    document.querySelector('.game-frame').setAttribute('aria-label', 'Fish at ' + water.name);
    byId('scene').setAttribute('aria-label', 'An angler stands on a dock overlooking ' + scenery[water.id] + '.');
  }

  // Remember a destination per tab so travelling never redirects another active angler.
  let initial = WATERS[0];
  try {
    const saved = sessionStorage.getItem(waterKey);
    initial = WATERS.find(place => place.id === saved && place.required <= discovered(journal)) || initial;
  } catch { /* Start at Pinefall when tab storage is unavailable. */ }
  setWater(initial);
  landscape.addEventListener('error', () => {
    // A failed reload of a remote backdrop must not leave a blank fishing scene.
    if (game.water !== WATERS[0] && !activePhases.includes(game.phase)) {
      setWater(WATERS[0]);
      updateJournal();
      phaseChanged();
      byId('status-detail').textContent = 'Couldn’t restore your last stop. Try again from the map.';
    }
  });

  function renderMap() {
    map.dataset.casting = String(activePhases.includes(game.phase));
    WorldMap.render(map, game.water, journal, travel);
  }

  function openMap(target) {
    setSessionOpen(false);
    enableAudio();
    byId('open-map').classList.remove('available');
    renderMap();
    if (target) map.querySelector('[data-pin="' + target.id + '"]').click();
    openDialog(map);
  }

  function cancelTrip() {
    pendingTrip = null;
    map.removeAttribute('aria-busy');
    byId('travel-error')?.remove();
  }

  function travel(water) {
    if (pendingTrip || !map.open || discovered(journal) < water.required) return;
    cancelTrip();
    // Keep the previous scene and paused cast intact while loading, including on error.
    const image = new Image();
    pendingTrip = image;
    map.setAttribute('aria-busy', 'true');
    byId('travel').textContent = 'Travelling…';
    image.onload = () => {
      if (pendingTrip !== image || !map.open) return;
      cancelTrip();
      if (discovered(journal) < water.required) { renderMap(); return; }
      setWater(water);
      updateAmbience();
      try { sessionStorage.setItem(waterKey, water.id); } catch { /* This visit still works. */ }
      updateJournal();
      phaseChanged();
      map.close('lake');
      tones(water.id === 'glacier' ? [[784,0,.35],[1175,.18,.45],[1568,.34,.55]]
        : water.id === 'emerald' ? [[523,0,.23],[659,.13,.25],[880,.27,.35],[988,.40,.44]]
        : [[392,0,.28],[523,.16,.34],[659,.31,.44]]);
    };
    image.onerror = () => {
      if (pendingTrip !== image || !map.open) return;
      cancelTrip();
      renderMap();
      const error = document.createElement('p');
      error.id = 'travel-error';
      error.setAttribute('role', 'alert');
      error.textContent = 'Couldn’t load ' + water.name + '. Try again or return to fishing.';
      map.append(error);
    };
    image.src = background(water);
  }

  map.addEventListener('close', cancelTrip);
  map.addEventListener('click', event => {
    if (event.target.closest('[data-pin]')) cancelTrip();
  }, true);
  byId('open-map').addEventListener('click', () => openMap());
  document.querySelector('.location').addEventListener('click', () => openMap());
  route.addEventListener('click', () => openMap(viewing));
  regions.forEach((button, i) => button.addEventListener('click', () => {
    viewing = WATERS[i];
    updateJournal();
  }));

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

  // One loop of soft filtered noise. Keep its generator independent of the fish rolls.
  let ambience;
  function updateAmbience() {
    if (!audio || audio.state === 'closed') return;
    if (!soundOn || document.hidden) {
      if (ambience) {
        ambience.volume.gain.setTargetAtTime(0, audio.currentTime, .025);
        ambience.source.stop(audio.currentTime + .18);
        ambience = null;
      }
      return;
    }
    if (!ambience) {
      const source = audio.createBufferSource();
      const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
      const samples = buffer.getChannelData(0);
      let seed = 317;
      for (let i = 0; i < samples.length; i++) {
        seed = seed * 16807 % 2147483647;
        samples[i] = seed / 1073741824 - 1;
      }
      source.buffer = buffer;
      source.loop = true;
      const filter = audio.createBiquadFilter(), volume = audio.createGain();
      volume.gain.value = 0;
      source.connect(filter).connect(volume).connect(audio.destination);
      source.onended = () => { source.disconnect(); filter.disconnect(); volume.disconnect(); };
      source.start();
      ambience = { source, filter, volume };
    }
    // Restless shallows, low glacial wind and a brighter curtain of rain.
    const [cutoff, level] = { pinefall: [610, .030], glacier: [310, .040], emerald: [2350, .022] }[game.water.id];
    ambience.filter.frequency.setTargetAtTime(cutoff, audio.currentTime, .45);
    ambience.volume.gain.setTargetAtTime(level, audio.currentTime, .4);
  }

  function enableAudio() {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      if (!ambience) updateAmbience();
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
    if (soundOn) enableAudio();
    else updateAmbience();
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
    entry.querySelector('.entry-label').textContent = WATERS.find(place => place.fish.includes(fish)).name;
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
    const found = discovered(journal);
    let best = 0, biggestName = '';
    const grid = byId('species-grid');
    if (grid.dataset.region !== viewing.id) {
      grid.dataset.region = viewing.id;
      grid.setAttribute('aria-label', viewing.name);
      grid.replaceChildren(...viewing.fish.map(fish => cards[FISH.indexOf(fish)]));
    }
    regions.forEach((button, i) => {
      const place = WATERS[i];
      const count = place.fish.filter(fish => journal[fish.id].count).length;
      button.setAttribute('aria-pressed', String(viewing === place));
      button.setAttribute('aria-label', place.name + ' journal, ' + count + ' of 6 species');
      button.querySelector('span').textContent = count + '/6';
    });
    route.hidden = viewing === game.water;
    route.textContent = found < viewing.required
      ? 'Discover ' + (viewing.required - found) + ' more species to unlock ' + viewing.name
      : 'View ' + viewing.name + ' on the map';
    FISH.forEach((fish, index) => {
      const entry = journal[fish.id], caught = entry.count > 0;
      if (entry.best > best) { best = entry.best; biggestName = fish.name; }
      if (!viewing.fish.includes(fish)) return;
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
    });
    byId('collection-text').textContent = found + ' / ' + FISH.length + ' species';
    byId('collection-text').classList.toggle('complete', found === FISH.length);
    if (found === FISH.length) byId('collection-text').textContent = '★ 18 / 18 complete';
    byId('best-catch').textContent = best ? biggestName + ' · ' + weightLabel(best) : '—';
    byId('save-label').textContent = canSave ? 'Saves in this browser' : 'This visit only';
  }

  function refreshJournal() {
    updateJournal();
    if (map.open) renderMap();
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
    viewing = game.water;
    milestone = '';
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
      const previousCount = discovered(journal);
      recordCatch(journal, fish, grams, shiny);
      const count = discovered(journal);
      if (count > previousCount) {
        const unlocked = WATERS.find(place => place.required === count);
        if (unlocked) byId('open-map').classList.add('available');
        if (currentCatch === catchNumber) {
          if (unlocked) milestone = unlocked.name + ' unlocked! Open the map.';
          else if (count === FISH.length) milestone = 'All 18 species found! Journal complete.';
          else {
            const next = WATERS.find(place => place.required > count);
            if (next) milestone = 'New species! ' + (next.required - count) + ' more to reach ' + next.name + '.';
          }
        }
      }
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
        if (milestone) detail = weightLabel(game.grams) + ' · ' + milestone;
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
    updateAmbience();
    if (document.hidden) {
      cancelAnimationFrame(frame); frame = 0;
      pauseAway();
    } else { previousTime = null; schedule(); }
  });

  function resize() {
    byId('lake').style.setProperty('--lake-height', byId('lake').clientHeight + 'px');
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
