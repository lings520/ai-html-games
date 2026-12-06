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
const SESSION_KEY = 'stillwater.session.v1';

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
