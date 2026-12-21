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
  let firstOfSpecies = false, recordBroken = false;
  let strained = false, holdOwner = null, activePointer = null, pointerPhase = null;
  let frame = 0, previousTime = null, lastPaint = 0, lakeTime = 0;

  try {
    journal = storedJournal(localStorage).journal;
    scheduleCompaction();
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
  // During restoration, leave the known-good Pinefall scene playable. If
  // fishing starts before the saved image loads, never redirect that cast.
  let restoring = initial !== WATERS[0];
  setWater(WATERS[0]);
  if (restoring) {
    const image = new Image();
    image.onload = () => {
      if (!restoring || discovered(journal) < initial.required) return;
      restoring = false;
      setWater(initial);
      updateAmbience();
      updateJournal();
      phaseChanged();
    };
    image.onerror = () => {
      if (!restoring) return;
      restoring = false;
      byId('status-detail').textContent = 'Couldn’t restore your last stop. Try again from the map.';
    };
    image.src = background(initial);
  }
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
    restoring = false;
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

  function soundButton({ paused = false } = {}) {
    const supported = Boolean(window.AudioContext || window.webkitAudioContext);
    if (!supported) soundOn = false;
    const label = paused ? 'Paused' : soundOn ? 'Sound on' : 'Sound off';
    byId('sound-label').textContent = label;
    byId('sound').setAttribute('aria-pressed', String(soundOn));
    byId('sound').disabled = !supported;
    byId('sound').title = supported ? (soundOn ? 'Turn sound off' : 'Turn sound on') : 'Sound unavailable';
    if (paused) byId('sound').title = 'Audio paused. Play to retry or tap here to mute.';
    LakeArt.icon(byId('sound-icon'), soundOn && !paused ? 'sound' : 'muted', soundOn ? '#f5c880' : '#d7decb');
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

  // Mobile WebKit can route Web Audio as ambient sound. Request media
  // playback only while the player has opted in and the game is visible.
  function playback(active) {
    try {
      const session = navigator.audioSession;
      if (session && session.type === (active ? 'auto' : 'playback')) {
        session.type = active ? 'playback' : 'auto';
      }
    } catch { /* Audio Session is optional, including in embedded browsers. */ }
  }

  let resumeTimer = null;
  function releaseAudio() {
    clearTimeout(resumeTimer);
    resumeTimer = null;
    if (audio && audio.state !== 'closed') audio.close().catch(() => {});
    audio = ambience = null;
    playback(false);
  }

  function saveSound() {
    try { localStorage.setItem('stillwater.sound', soundOn ? 'on' : 'off'); } catch { /* Session only. */ }
  }

  function enableAudio(turningOn = false) {
    // The capture listener and the game action can both see the same gesture.
    if (!soundOn || document.hidden || resumeTimer !== null) return;
    if (audio?.state === 'running' && ambience) return;

    function failed() {
      releaseAudio();
      // A failed first start should offer a retry. Once enabled, keep the
      // player's preference and let the next gesture reopen the audio device.
      if (turningOn) soundOn = false;
      soundButton({ paused: soundOn });
    }

    playback(true);
    try {
      if (!audio || audio.state === 'closed') {
        ambience = null;
        audio = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (!ambience) updateAmbience();
      const context = audio;
      function ready() {
        if (turningOn) saveSound();
        soundButton();
      }
      if (context.state === 'running') return ready();

      // Ignore a late result once the player muted or another attempt began.
      const deadline = setTimeout(finish, 2500);
      resumeTimer = deadline;
      function finish() {
        if (context !== audio || resumeTimer !== deadline) return;
        clearTimeout(deadline);
        resumeTimer = null;
        if (context.state === 'running') ready();
        else failed();
      }
      context.resume().then(finish, finish);
    } catch {
      failed();
    }
  }

  // A saved preference still needs activation inside the new iframe.
  document.addEventListener('click', event => {
    if (!byId('sound').contains(event.target) && audio?.state !== 'running') enableAudio();
  }, true);

  function tones(notes) {
    if (!soundOn || !audio || audio.state === 'closed') return;
    for (const [frequency, start, duration] of notes) {
      const when = audio.currentTime + start;
      const oscillator = audio.createOscillator(), volume = audio.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, when);
      volume.gain.exponentialRampToValueAtTime(0.105, when + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, when + duration);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(when);
      oscillator.stop(when + duration + 0.01);
      oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
    }
  }

  byId('sound').addEventListener('click', event => {
    soundOn = !soundOn;
    soundButton();
    if (soundOn) {
      enableAudio(true);
      tones([[523,0,0.22],[784,0.15,0.34]]);
    } else {
      releaseAudio();
      saveSound();
    }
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
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sprite, 0, 0);
    const hidden = !journal[id].count;
    canvas.toggleAttribute('data-silhouette', hidden);
    if (!hidden) return;

    // Keep each species' pixel outline without changing the shared sprite.
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#77988c';
    ctx.fillRect(0, 0, canvas.width, 9);
    ctx.fillStyle = '#57796f';
    ctx.fillRect(0, 9, canvas.width, 9);
    ctx.fillStyle = '#47665f';
    ctx.fillRect(0, 18, canvas.width, canvas.height - 18);
    ctx.globalCompositeOperation = 'source-over';
    LakeArt.bitmap(ctx, ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
      { '#': '#d5e6cb' }, 23, 10);
  }

  function showEntry(fish) {
    const entry = byId('entry');
    entry.dataset.fish = fish.id;
    entry.dataset.rarity = fish.rarity;
    entry.querySelector('.entry-label').textContent = WATERS.find(place => place.fish.includes(fish)).name;
    byId('entry-name').textContent = fish.name;
    byId('entry-rarity').textContent = fish.rarity;
    byId('entry-note').textContent = fish.note;
    byId('entry-count').textContent = journal[fish.id].count;
    byId('entry-best').textContent = journal[fish.id].best ? weightLabel(journal[fish.id].best) : '—';
    const shiny = journal[fish.id].shiny;
    byId('entry-shiny').textContent = shiny;
    byId('entry-shiny-art').hidden = shiny === 0;
    const caption = byId('regular-caption');
    caption.textContent = journal[fish.id].count ? 'Regular' : 'Undiscovered';
    caption.hidden = journal[fish.id].count > 0 && shiny === 0;
    if (shiny) drawFishTile(byId('entry-shiny-sprite'), fish.id, true);
    drawFishTile(byId('entry-sprite'), fish.id);
    if (!entry.open) openDialog(entry);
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
    JournalBadges.render(journal);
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
      const fish = FISH.find(item => item.id === byId('entry').dataset.fish);
      if (fish) showEntry(fish);
    }
  }

  function scheduleCompaction() {
    // If unavailable or interrupted, the individual records remain readable.
    try {
      navigator.locks?.request(JOURNAL_KEY, () => compactJournal(localStorage))
        .catch(() => { /* Retry on a future visit or catch. */ });
    } catch { /* Some embedded contexts deny access to the lock manager. */ }
  }

  function readLatest() {
    try { journal = storedJournal(localStorage).journal; }
    catch { canSave = false; }
  }

  function landFish() {
    const { fish, grams, shiny } = game;
    viewing = game.water;
    milestone = '';
    if (canSave) readLatest();
    if (canSave) {
      try { saveCatch(localStorage, fish, grams, shiny); }
      catch { canSave = false; }
    }
    firstOfSpecies = journal[fish.id].count === 0;
    recordBroken = !firstOfSpecies && grams > journal[fish.id].best;
    const previousLevel = JournalBadges.level(journal);
    recordCatch(journal, fish, grams, shiny);
    if (canSave) scheduleCompaction();
    recordCatch(session, fish, grams, shiny);
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* Keep this visit in memory. */ }

    const level = JournalBadges.level(journal);
    const award = level > previousLevel ? (level === 2 ? 'Master Angler' : 'Explorer') : '';
    if (firstOfSpecies) {
      const count = discovered(journal);
      const unlocked = WATERS.find(place => place.required === count);
      if (unlocked) {
        byId('open-map').classList.add('available');
        milestone = unlocked.name + ' unlocked! Open the map.';
      } else if (award) {
        milestone = award === 'Explorer' ? 'Explorer earned! A fish from every spot.' : 'Master Angler earned! All 18 species found.';
      } else {
        const next = WATERS.find(place => place.required > count);
        if (next) milestone = 'New species! ' + (next.required - count) + ' more to reach ' + next.name + '.';
      }
    }
    updateSession();
    refreshJournal();
    CatchCelebration.show({ fish, shiny, firstOfSpecies, recordBroken, award });
  }

  window.addEventListener('storage', event => {
    if (!canSave) return;
    if (event.key === null || event.key === JOURNAL_KEY || event.key === LEGACY_KEY
        || event.key.startsWith(CATCH_PREFIX) || isImportKey(event.key)) {
      readLatest();
      if (event.key === LEGACY_KEY) scheduleCompaction();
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
        detail = weightLabel(game.grams);
        if (game.fish.rarity === 'Legendary') detail += ' · Legendary';
        if (!canSave) detail += ' · This visit only.';
        if (milestone) detail += ' · ' + milestone;
        else if (firstOfSpecies) detail += ' · New species in your journal.';
        else if (recordBroken) detail += ' · A personal best for this species.';
        else if (canSave) detail += ' · Added to your journal.';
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
    if (game.phase !== 'landed') CatchCelebration.clear();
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
    restoring = false;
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
    playback(Boolean(audio) && soundOn && !document.hidden);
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
