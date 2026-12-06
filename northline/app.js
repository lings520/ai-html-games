(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const panel = el('panel');
  const world = el('world');
  const held = new Set();
  const touches = new Map();
  const playKeys = new Set(['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS']);
  const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const bestKey = 'northline.best-metres.v1';
  const audioKey = 'northline.sound.v1';
  let best = 0, soundOn = true;
  try {
    best = Math.max(0, Number(localStorage.getItem(bestKey)) || 0);
    soundOn = localStorage.getItem(audioKey) !== 'off';
  } catch { /* A private or file-origin session can keep its records in memory. */ }

  let run = SkiPhysics.createRun();
  let scene, frame = 0, lastFrame = 0, lastReadout = 0;
  let mode = 'summit', panelMode = '', steerPointer = null, dragStart = 0, drag = 0;
  const distanceText = metres => number.format(Math.floor(metres)) + ' m';

  function showBest() {
    document.querySelector('[data-best]').textContent = best ? distanceText(best) : '—';
  }

  function drawProfile() {
    const canvas = el('profile'), ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height, left = 8, right = w - 8;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(218,235,242,.17)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let row = 0; row < 4; row++) {
      const y = 9 + row * (h - 25) / 3; ctx.moveTo(left, y); ctx.lineTo(right, y);
    }
    for (let col = 0; col < 7; col++) {
      const x = left + col * (right - left) / 6; ctx.moveTo(x, 6); ctx.lineTo(x, h - 9);
    }
    ctx.stroke();
    const profile = [];
    for (let z = 0; z <= 300; z += 2) {
      const height = SkiPhysics.heightAt(SkiPhysics.trailCenter(z, run.seed), z, run.seed);
      profile.push([left + z / 300 * (right - left), 10 - height * (h - 23) / 76]);
    }
    function trace() {
      ctx.beginPath();
      profile.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    }
    trace(); ctx.lineTo(right, h - 5); ctx.lineTo(left, h - 5); ctx.closePath();
    const wash = ctx.createLinearGradient(0, 8, 0, h);
    wash.addColorStop(0, 'rgba(255,120,61,.3)'); wash.addColorStop(1, 'rgba(255,120,61,.03)');
    ctx.fillStyle = wash; ctx.fill();
    trace(); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ff8c54'; ctx.stroke();
    ctx.fillStyle = '#fff5da'; ctx.beginPath(); ctx.arc(left, profile[0][1], 5, 0, Math.PI * 2); ctx.fill();
  }

  // Speed raises wind pitch. Carving and braking add the noise of the ski edge.
  let audio, wind;
  function startAudio() {
    if (!soundOn) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audio) {
        audio = new Audio();
        const samples = audio.createBuffer(1, Math.floor(audio.sampleRate * 2), audio.sampleRate);
        const data = samples.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const source = audio.createBufferSource();
        source.buffer = samples; source.loop = true;
        const filter = audio.createBiquadFilter(), gain = audio.createGain();
        filter.type = 'lowpass'; filter.frequency.value = 500; filter.Q.value = 0.4;
        gain.gain.value = 0;
        source.connect(filter); filter.connect(gain); gain.connect(audio.destination); source.start();
        wind = { filter, gain };
      }
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch { /* Sound is optional on devices that disable Web Audio. */ }
  }
  function hush() {
    if (wind) wind.gain.gain.setTargetAtTime(0, audio.currentTime, .055);
  }
  function soundFrame(input) {
    if (!soundOn || !wind) return;
    const scrape = run.grounded ? Math.abs(run.steering) * .45 + Number(input.brake) * .6 : 0;
    wind.filter.frequency.setTargetAtTime(320 + 32 * run.speed + scrape * 1250, audio.currentTime, .12);
    wind.gain.gain.setTargetAtTime(.035 + run.speed * .0025 + scrape * .065, audio.currentTime, .12);
  }
  function updateAudioButton() {
    const button = el('audio');
    button.querySelector('use').setAttribute('href', soundOn ? '#sound' : '#muted');
    button.setAttribute('aria-pressed', String(soundOn));
    button.title = soundOn ? 'Mute sound' : 'Enable sound';
  }
  el('audio').addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(audioKey, soundOn ? 'on' : 'off'); } catch { }
    if (soundOn && mode === 'play') startAudio();
    else hush();
    updateAudioButton();
  });

  function clearInput() {
    held.clear(); touches.clear(); steerPointer = null; drag = 0;
    el('carve-pad').querySelector('i').style.transform = '';
    el('brake').dataset.held = el('tuck').dataset.held = 'false';
  }
  function inputState() {
    const left = held.has('ArrowLeft') || held.has('KeyA');
    const right = held.has('ArrowRight') || held.has('KeyD');
    return {
      steer: steerPointer === null ? Number(right) - Number(left) : drag,
      tuck: held.has('ArrowUp') || held.has('KeyW') || touches.has('tuck'),
      brake: held.has('ArrowDown') || held.has('KeyS') || touches.has('brake')
    };
  }
  function drawWorld() {
    scene.draw(run);
    SkiArt.drawSkis(el('skis'), run);
    el('panorama').style.transform = 'translateX(' + (-1.55 * run.steering).toFixed(2) + 'vw)';
  }
  function readout() {
    el('speed').textContent = Math.round(run.speed * 3.6);
    el('distance').textContent = number.format(Math.floor(run.distance));
    el('flight').hidden = run.grounded;
    if (!run.grounded) el('air').textContent = run.airTime.toFixed(1) + ' s';
  }
  function setMode(next) {
    mode = next;
    document.body.dataset.mode = mode;
    el('summit').hidden = mode !== 'summit';
    el('hud').hidden = mode !== 'play';
    el('pause').hidden = mode !== 'play';
  }
  function closePanel() {
    if (panel.open) panel.close();
    panelMode = '';
  }
  function openPanel(kind) {
    panelMode = kind;
    const help = kind === 'controls', paused = kind === 'paused';
    el('panel-title').textContent = help ? 'Controls' : paused ? 'Run paused' : 'Run complete';
    el('dismiss').hidden = !help;
    el('instructions').hidden = !help;
    el('result-copy').hidden = help || paused;
    el('results').hidden = help;
    el('summit-return').hidden = help;
    el('panel-action').textContent = help ? 'Got it' : paused ? 'Resume run' : 'Ski again';
    if (!help) {
      if (!paused) el('result-copy').textContent =
        'You hit a ' + (run.crashType === 'pine' ? 'pine' : 'rock') + '. Personal best · ' + distanceText(best);
      el('final-distance').textContent = distanceText(run.distance);
      el('final-speed').textContent = Math.round(run.maxSpeed * 3.6) + ' km/h';
      el('final-air').textContent = run.maxAirTime.toFixed(1) + ' s';
    }
    if (!panel.open) panel.showModal();
    el('panel-action').focus({ preventScroll: true });
  }
  function stopFrames() {
    cancelAnimationFrame(frame);
    lastFrame = 0; clearInput(); hush();
  }
  function finish() {
    stopFrames();
    best = Math.max(best, Math.floor(run.distance));
    try {
      best = Math.max(best, Number(localStorage.getItem(bestKey)) || 0);
      localStorage.setItem(bestKey, String(best));
    } catch { }
    showBest(); setMode('over'); openPanel('over');
  }
  function animate(now) {
    if (mode !== 'play') return;
    const input = inputState();
    if (lastFrame) SkiPhysics.step(run, input, Math.min((now - lastFrame) / 1000, .12));
    lastFrame = now;
    drawWorld();
    if (run.crashed) { finish(); return; }
    if (now - lastReadout > 65) { readout(); soundFrame(input); lastReadout = now; }
    frame = requestAnimationFrame(animate);
  }
  function play(fresh) {
    if (el('start').disabled) return;
    const fromSummit = mode === 'summit';
    closePanel(); clearInput();
    if (fresh && !fromSummit) run = SkiPhysics.createRun();
    setMode('play'); startAudio();
    scene ??= SkiScene.create(world);
    scene.resize(); lastFrame = 0; lastReadout = 0;
    drawWorld(); readout();
    el('pause').focus({ preventScroll: true });
    frame = requestAnimationFrame(animate);
  }
  function pause() {
    if (mode !== 'play') return;
    stopFrames(); setMode('paused'); openPanel('paused');
  }
  function summit() {
    stopFrames(); closePanel(); setMode('summit');
    run = SkiPhysics.createRun();
    el('panorama').style.transform = ''; drawProfile(); showBest();
    el('start').focus({ preventScroll: true });
  }
  el('start').addEventListener('click', () => play(true));
  el('controls').addEventListener('click', () => openPanel('controls'));
  el('pause').addEventListener('click', pause);
  el('dismiss').addEventListener('click', closePanel);
  el('panel-action').addEventListener('click', () => {
    if (panelMode === 'controls') closePanel();
    else play(panelMode === 'over');
  });
  el('summit-return').addEventListener('click', summit);
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    if (panelMode === 'controls') closePanel();
    else if (panelMode === 'paused') play(false);
    else summit();
  });
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (mode === 'play' && playKeys.has(event.code)) {
      event.preventDefault(); held.add(event.code); return;
    }
    if (event.repeat) return;
    if (mode === 'play' && (event.code === 'Escape' || event.code === 'KeyP')) {
      event.preventDefault(); pause();
    } else if (mode === 'paused' && event.code === 'KeyP') {
      event.preventDefault(); play(false);
    } else if (mode === 'summit' && !panel.open && event.code === 'Enter' &&
        !event.target.closest('a,button')) {
      event.preventDefault(); play(true);
    }
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function moveDrag(event) {
    const range = Math.min(90, Math.max(42, innerWidth * .12));
    drag = Math.max(-1, Math.min(1, (event.clientX - dragStart) / range));
    el('carve-pad').querySelector('i').style.transform = 'translateX(' + (drag * 25) + 'px)';
  }
  const game = el('game');
  game.addEventListener('pointerdown', event => {
    if (mode !== 'play' || event.button !== 0 || event.target.closest('button,a,dialog') || steerPointer !== null) return;
    steerPointer = event.pointerId; dragStart = event.clientX; drag = 0;
    game.setPointerCapture(event.pointerId);
  });
  game.addEventListener('pointermove', event => {
    if (event.pointerId === steerPointer) moveDrag(event);
  });
  function release(event) {
    if (steerPointer === event.pointerId) {
      steerPointer = null; drag = 0; el('carve-pad').querySelector('i').style.transform = '';
    }
    for (const [kind, pointer] of touches) {
      if (pointer === event.pointerId) { touches.delete(kind); el(kind).dataset.held = 'false'; }
    }
  }
  for (const kind of ['tuck', 'brake']) {
    el(kind).addEventListener('pointerdown', event => {
      if (mode !== 'play' || event.button !== 0 || touches.has(kind)) return;
      event.preventDefault();
      touches.set(kind, event.pointerId); el(kind).dataset.held = 'true';
      el(kind).setPointerCapture(event.pointerId);
    });
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) game.addEventListener(name, release);

  const fullscreen = el('fullscreen');
  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { /* The browser can decline a full-screen request. */ }
    });
    document.addEventListener('fullscreenchange', () => {
      const label = document.fullscreenElement ? 'Exit full screen' : 'Enter full screen';
      fullscreen.setAttribute('aria-label', label); fullscreen.title = label;
    });
  }
  window.addEventListener('resize', () => {
    if (scene && mode !== 'summit') { scene.resize(); drawWorld(); }
  });
  showBest(); updateAudioButton(); drawProfile();
  SkiArt.ready.then(() => { el('start').disabled = false; });
})();
