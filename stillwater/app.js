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
  let session = readJournal(null);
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
    session = readJournal(sessionStorage.getItem(SESSION_KEY));
  } catch { /* The session still works in memory when storage is unavailable. */ }
  let journal, canSave = true, soundOn = false, audio = null;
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
    byId('save-label').textContent = canSave ? 'Saves on this device' : 'Session journal';
  }

  function landFish() {
    // Take the latest journal before adding this catch if another tab has been fishing.
    if (canSave) {
      try { journal = readJournal(localStorage.getItem(JOURNAL_KEY)); } catch { canSave = false; }
    }
    const entry = journal[game.fish.id];
    firstOfSpecies = entry.count === 0;
    recordBroken = game.grams > entry.best;
    recordCatch(session, game.fish, game.grams, game.shiny);
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* This visit still counts in memory. */ }
    updateSession();
    recordCatch(journal, game.fish, game.grams, game.shiny);
    if (canSave) {
      try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal)); } catch { canSave = false; }
    }
    updateJournal();
  }

  window.addEventListener('storage', event => {
    if (canSave && (event.key === JOURNAL_KEY || event.key === null)) {
      journal = readJournal(event.newValue);
      updateJournal();
      if (byId('entry').open) {
        const fish = FISH.find(item => item.name === byId('entry-name').textContent);
        if (fish) showEntry(fish);
      }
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
    if (now - lastPaint >= 1000 / 24) {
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
