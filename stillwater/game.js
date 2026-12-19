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
