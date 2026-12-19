'use strict';

const CatchCelebration = (() => {
  let banner, timer;

  function clear() {
    clearTimeout(timer);
    banner?.remove();
    banner = null;
  }

  function show({ fish, shiny, firstOfSpecies, recordBroken, award }) {
    clear();
    // One quiet ribbon per catch, even if several milestones coincide.
    let kind, label;
    if (award) { kind = 'award'; label = award + ' earned!'; }
    else if (shiny) { kind = 'shiny'; label = 'Shiny catch!'; }
    else if (fish.rarity === 'Legendary') { kind = 'legendary'; label = 'Legendary catch!'; }
    else if (firstOfSpecies) { kind = 'new'; label = 'New species!'; }
    else if (recordBroken) { kind = 'best'; label = 'Personal best!'; }
    else return;

    const sprite = LakeArt.fishSprite(fish.id, shiny);
    const art = document.createElement('canvas');
    art.width = sprite.width;
    art.height = sprite.height;
    art.getContext('2d').drawImage(sprite, 0, 0);

    banner = document.createElement('div');
    banner.id = 'catch-celebration';
    banner.dataset.kind = kind;
    banner.setAttribute('aria-hidden', 'true');
    banner.append(art, label);
    document.getElementById('lake').append(banner);
    timer = setTimeout(clear, 2400);
  }

  return { show, clear };
})();
