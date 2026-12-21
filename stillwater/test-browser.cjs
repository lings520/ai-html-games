'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

const gameURL = pathToFileURL(path.join(__dirname, 'index.html')).href;
let browser;

before(async () => {
  browser = process.env.STILLWATER_BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ executablePath: process.env.STILLWATER_CHROMIUM, channel: process.env.STILLWATER_BROWSER_CHANNEL });
});
after(async () => { await browser?.close(); });

async function openLake(t, options, { clock = false, init, random = 0.99 } = {}) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  if (clock) await page.clock.install();
  if (init) await page.addInitScript(init);
  // Exercise a long cast, where the float is closest to a right-aligned panel.
  await page.addInitScript(value => { Math.random = () => value; }, random);
  await page.goto(gameURL);
  return page;
}

test('Only the key that starts reeling can release the hold', async t => {
  const page = await openLake(t);
  const action = page.locator('#action');
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Hook fish' }).waitFor();
  await page.keyboard.press('Space');

  for (const [owner, other] of [['Space', 'Enter'], ['Enter', 'Space']]) {
    if (owner === 'Enter') await action.focus();
    await page.keyboard.down(owner);
    await page.keyboard.press(other);
    assert.equal(await action.getAttribute('aria-pressed'), 'true', owner + ' is still held');
    await page.keyboard.up(owner);
    assert.equal(await action.getAttribute('aria-pressed'), 'false');
  }
});

test('The reel gauges leave the float visible on a landscape phone', async t => {
  const page = await openLake(t, { viewport: { width: 640, height: 320 }, isMobile: true, hasTouch: true });
  await page.getByRole('button', { name: 'Cast line' }).tap();
  await page.getByRole('button', { name: 'Hook fish' }).tap();
  const gauges = page.locator('#reel-hud');
  await gauges.waitFor();
  for (const [width, height] of [[640, 320], [568, 320], [844, 390], [480, 240], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const lake = await page.locator('#lake').boundingBox();
    const panel = await gauges.boundingBox();
    // The float and its antenna occupy the band below 74% of the scene height.
    assert.ok(panel.y + panel.height <= lake.y + 0.74 * lake.height, width + 'x' + height);
  }
});

const phone = { viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true };

test('A shiny catch updates this tab and the lifetime species record exactly once', async t => {
  const page = await openLake(t, phone, {
    clock: true, random: 0,
    init: () => {
      if (localStorage.getItem('stillwater.fishing-club.v1') === null) {
        localStorage.setItem('stillwater.fishing-club.v1', JSON.stringify({ bluegill: { count: 2, best: 690 } }));
      }
    }
  });
  const action = page.locator('#action'), session = page.locator('#session-toggle');
  const card = page.getByRole('button', { name: /^Bluegill,/ });
  assert.equal(await card.locator('.species-count').innerText(), '2 caught');
  assert.equal(await card.locator('.species-best').innerText(), 'Best 0.69 kg');
  assert.equal(await page.locator('#total-caught').innerText(), '0');

  await action.tap();
  await page.clock.runFor(2400);
  await session.tap();
  assert.equal(await page.locator('#session-tally').innerText(), '0 fish · 0 species');
  await page.clock.runFor(5000);
  assert.equal(await page.locator('.game-frame').getAttribute('data-phase'), 'bite');
  await page.keyboard.press('Escape');
  assert.equal(await session.getAttribute('aria-expanded'), 'false');
  await action.tap();
  await action.focus();
  await page.keyboard.down('Space');
  await page.clock.runFor(1350);
  await page.keyboard.up('Space');
  await page.clock.runFor(950);
  await page.keyboard.down('Space');
  await page.clock.runFor(1850);
  await page.keyboard.up('Space');

  assert.equal(await page.locator('#status-title').innerText(), 'Shiny Bluegill landed!');
  await session.tap();
  assert.equal(await page.locator('#session-tally').innerText(), '1 fish · 1 species');
  assert.equal(await page.locator('#session-species li').textContent(), 'Bluegill1');
  await card.tap();
  assert.equal(await session.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#entry-count').innerText(), '3');
  assert.equal(await page.locator('#entry-best').innerText(), '0.69 kg');
  assert.equal(await page.locator('#entry-shiny').innerText(), '1');
  assert.equal(await page.locator('#entry-shiny-art').isVisible(), true);
  assert.equal(await page.evaluate(() => document.querySelector('#entry-sprite').toDataURL()
    !== document.querySelector('#entry-shiny-sprite').toDataURL()), true);

  await page.reload();
  assert.equal(await page.locator('#total-caught').innerText(), '1');
  assert.equal(await card.locator('.shiny-count').innerText(), '✦ 1 shiny');
  const freshTab = await page.context().newPage();
  try {
    await freshTab.goto(gameURL);
    assert.equal(await freshTab.locator('#total-caught').innerText(), '0');
    assert.equal(await freshTab.locator('.species-count').first().innerText(), '3 caught');
  } finally { await freshTab.close(); }
});

test('Pressing Hook fish before the deadline hooks once, even if released after it', async t => {
  const page = await openLake(t, phone, { clock: true, random: 0 });
  const frame = page.locator('.game-frame'), action = page.locator('#action');
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  await page.keyboard.press('Space');
  // With this cast the bite starts just after 2.12 s and expires about 4.3 s later.
  await page.clock.runFor(6300);
  assert.equal(await frame.getAttribute('data-phase'), 'bite');
  await action.hover();
  await page.mouse.down();
  assert.equal(await frame.getAttribute('data-phase'), 'reeling');
  await page.clock.runFor(300);
  await page.mouse.up();
  assert.equal(await frame.getAttribute('data-phase'), 'reeling');
  assert.equal(await action.getAttribute('aria-pressed'), 'false');
});

test('An opened tab starts its own tally and keeps it on reload', async t => {
  const parent = await openLake(t, phone);
  const seed = async (page, count) => page.evaluate(n => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ bluegill: { count: n, best: 520, shiny: 0 } }));
  }, count);
  await seed(parent, 2);
  await parent.reload();
  assert.equal(await parent.locator('#total-caught').innerText(), '2');
  const opened = parent.waitForEvent('popup');
  await parent.evaluate(() => { window.open(location.href, '_blank'); });
  const child = await opened;
  await child.locator('.game-frame[data-phase="ready"]').waitFor();
  assert.equal(await child.locator('#total-caught').innerText(), '0');
  await seed(child, 1);
  await child.reload();
  assert.equal(await child.locator('#total-caught').innerText(), '1');
  await child.goto(new URL('../index.html', gameURL).href);
  await child.getByRole('link', { name: 'Play Stillwater Fishing Club' }).click();
  assert.equal(await child.locator('#total-caught').innerText(), '1');

  const nextPopup = child.waitForEvent('popup');
  await child.evaluate(() => { window.open(location.href, 'fishing-trip'); });
  const namedTab = await nextPopup;
  await namedTab.locator('.game-frame[data-phase="ready"]').waitFor();
  assert.equal(await namedTab.locator('#total-caught').innerText(), '0');
  assert.equal(await namedTab.evaluate(() => window.name), 'fishing-trip');
  await seed(namedTab, 3);
  await namedTab.evaluate(() => sessionStorage.removeItem(SESSION_KEY + '.window'));
  await namedTab.reload();
  assert.equal(await namedTab.locator('#total-caught').innerText(), '3');

  // Chromium's Duplicate tab restores history and storage into an unnamed tab without an opener.
  async function duplicateCurrentTab() {
    const snapshot = await parent.evaluate(() => Object.entries(sessionStorage));
    const duplicate = await parent.context().newPage();
    const initialURL = parent.url();
    await duplicate.addInitScript(({ snapshot, initialURL }) => {
      if (location.href !== initialURL) return;
      for (const [key, value] of snapshot) sessionStorage.setItem(key, value);
      const getEntries = performance.getEntriesByType.bind(performance);
      performance.getEntriesByType = type => type === 'navigation' ? [{ type: 'back_forward' }] : getEntries(type);
    }, { snapshot, initialURL });
    await duplicate.goto(initialURL);
    return duplicate;
  }
  const duplicateLake = await duplicateCurrentTab();
  assert.equal(await duplicateLake.locator('#total-caught').innerText(), '0');
  await parent.goto(new URL('../index.html', gameURL).href);
  const duplicateArcade = await duplicateCurrentTab();
  await duplicateArcade.getByRole('link', { name: 'Play Stillwater Fishing Club' }).click();
  assert.equal(await duplicateArcade.locator('#total-caught').innerText(), '0');
  await parent.goBack();
  assert.equal(await parent.locator('#total-caught').innerText(), '2');
  await parent.reload();
  assert.equal(await parent.locator('#total-caught').innerText(), '2');
});

test('A long press on the action label cannot select its text', async t => {
  const page = await openLake(t, phone);
  const selection = await page.locator('#action-label').evaluate(label => {
    const style = getComputedStyle(label);
    return style.webkitUserSelect || style.userSelect;
  });
  assert.equal(selection, 'none');
});

test('Cast again accepts the next tap after an interrupted reel gesture', async t => {
  const page = await openLake(t, phone, {
    clock: true,
    init: () => {
      // A system gesture can swallow the release before it reaches the game.
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        window.addEventListener(type, event => {
          if (window.interruptTouch) event.stopImmediatePropagation();
        }, true);
      }
    }
  });
  const action = page.locator('#action');
  await action.tap();
  await page.clock.runFor(5000);
  await action.tap();
  assert.equal(await page.locator('.game-frame').getAttribute('data-phase'), 'reeling');

  await page.evaluate(() => { window.interruptTouch = true; });
  await action.tap();
  await page.evaluate(() => { window.interruptTouch = false; });
  await page.clock.runFor(3000);
  assert.equal(await action.innerText(), 'Cast again');
  await action.tap();
  assert.equal(await page.locator('.game-frame').getAttribute('data-phase'), 'casting');
});

test('Steady reel gauges leave their displayed labels alone', async t => {
  const page = await openLake(t, phone, { clock: true });
  await page.locator('#action').tap();
  await page.clock.runFor(5000);
  await page.locator('#action').tap();
  assert.equal(await page.locator('.game-frame').getAttribute('data-phase'), 'reeling');
  await page.evaluate(() => {
    const records = [];
    const observer = new MutationObserver(mutations => records.push(...mutations));
    for (const label of document.querySelectorAll('#reel-hud strong')) {
      observer.observe(label, { childList: true, characterData: true, subtree: true });
    }
    window.countLabelChanges = () => { observer.disconnect(); return records.length; };
  });
  await page.clock.runFor(250);
  assert.equal(await page.evaluate(() => window.countLabelChanges()), 0);
});

async function landFish(lake, total = 1) {
  await lake.bringToFront();
  // Target the fishing control directly. Dialog focus restoration is asynchronous.
  const action = lake.locator('#action');
  await action.tap();
  await lake.clock.runFor(2400);
  assert.equal(await action.innerText(), 'Hook fish');
  await action.tap();
  await action.focus();
  await lake.keyboard.down('Space');
  await lake.clock.runFor(1350);
  await lake.keyboard.up('Space');
  await lake.clock.runFor(950);
  await lake.keyboard.down('Space');
  await lake.clock.runFor(1850);
  await lake.keyboard.up('Space');
  assert.equal(await lake.locator('#total-caught').innerText(), String(total));
}

test('Uncaught journal art stays hidden until a landing, and recasting clears the reveal', async t => {
  const page = await openLake(t, phone, { clock: true, random: 0.04 });
  const art = page.locator('.specimen-art canvas').first();
  const banner = page.locator('#catch-celebration');
  assert.equal(await page.locator('.specimen-art [data-silhouette]').count(), 6);
  const silhouette = await art.evaluate(canvas => canvas.toDataURL());
  await page.locator('.specimen').first().tap();
  assert.equal(await page.locator('#entry-sprite').evaluate(canvas => canvas.toDataURL()), silhouette);
  await page.locator('#entry [data-dismiss]').tap();
  await landFish(page);
  assert.equal(await page.locator('.specimen-art [data-silhouette]').count(), 5);
  assert.notEqual(await art.evaluate(canvas => canvas.toDataURL()), silhouette);
  assert.equal(await banner.getAttribute('data-kind'), 'new');
  assert.equal(await banner.evaluate(node => getComputedStyle(node).animationName), 'none');
  await page.locator('#action').tap();
  assert.equal(await banner.count(), 0);
  assert.equal(await page.locator('.game-frame').getAttribute('data-phase'), 'casting');
});

test('A better weight earns a ribbon, an ordinary repeat does not', async t => {
  const page = await openLake(t, phone, { clock: true, random: 0.04 });
  await page.evaluate(() => localStorage.setItem(JOURNAL_KEY, JSON.stringify({
    bluegill: { count: 3, best: 140 }
  })));
  await page.reload();
  await landFish(page);
  const banner = page.locator('#catch-celebration');
  assert.equal(await banner.getAttribute('data-kind'), 'best');
  await page.clock.runFor(2500);
  assert.equal(await banner.count(), 0);
  await landFish(page, 2);
  assert.equal(await banner.count(), 0);
});

for (const [award, initialCount, earned] of [['Explorer', 12, 1], ['Master Angler', 17, 2]]) {
  test(award + ' is awarded on the qualifying catch and retained silently across reloads', async t => {
    const page = await openLake(t, phone, { clock: true, random: 0.04 });
    await page.evaluate(index => {
      const journal = readJournal(null);
      // Start one Piranha short of each badge in an isolated browser context.
      for (const fish of FISH.slice(0, index + 1)) {
        if (fish.id !== 'piranha') recordCatch(journal, fish, fish.minGrams);
      }
      localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
      sessionStorage.setItem('stillwater.destination', 'emerald');
    }, initialCount);
    await page.reload();
    await page.locator('#lake[data-water=emerald]').waitFor();
    const badges = page.locator('#journal-badges [data-earned=true]');
    assert.equal(await badges.count(), earned - 1);
    await landFish(page);
    assert.match(await page.locator('#status-detail').innerText(), new RegExp(award));
    assert.equal(await page.locator('#catch-celebration').innerText(), award + ' earned!');
    assert.equal(await badges.count(), earned);
    await page.reload();
    assert.equal(await badges.count(), earned);
    assert.equal(await page.locator('#catch-celebration').count(), 0);
  });
}

test('A catch survives reload with a pending lock and merges once with the competing writer', async t => {
  const lake = await openLake(t, phone, { clock: true, random: 0 });
  const other = await lake.context().newPage();
  await other.goto(gameURL);
  if (!await other.evaluate(() => Boolean(navigator.locks))) return t.skip('Web Locks unavailable');
  // Suspend the second tab between its read and write while we land a shiny.
  await other.evaluate(() => new Promise(ready => {
    window.writer = navigator.locks.request(JOURNAL_KEY, async () => {
      const data = readJournal(localStorage.getItem(JOURNAL_KEY));
      recordCatch(data, FISH.find(f => f.id === 'bluegill'), 690);
      await new Promise(resolve => { window.finishWrite = resolve; ready(); });
      localStorage.setItem(JOURNAL_KEY, JSON.stringify(data));
    });
  }));
  await landFish(lake);
  // The session and lifetime UI must agree even before the lock is released.
  assert.equal(await lake.locator('.species-count').first().innerText(), '1 caught');
  await lake.reload();
  assert.equal(await lake.locator('.shiny-count').first().innerText(), '✦ 1 shiny');
  assert.equal(await lake.locator('#total-caught').innerText(), '1');
  await other.evaluate(() => { window.finishWrite(); return window.writer; });
  await other.waitForFunction(() => readJournal(localStorage.getItem(JOURNAL_KEY)).bluegill.count === 2,
    null, { timeout: 2000 });
  const entry = await other.evaluate(() => readJournal(localStorage.getItem(JOURNAL_KEY)).bluegill);
  assert.deepEqual(entry, { count: 2, best: 690, shiny: 1 });
  assert.equal(await other.locator('#total-caught').innerText(), '0');
  await lake.reload();
  assert.equal(await lake.locator('.species-count').first().innerText(), '2 caught');
  assert.equal(await lake.locator('.shiny-count').first().innerText(), '✦ 1 shiny');
});

test('Explorer map pauses casts, previews locked regions and keeps three distinct discoveries after travel', async t => {
  const page = await openLake(t, phone, { clock: true, random: 0 });
  page.setDefaultTimeout(5000);
  const tap = selector => page.locator(selector).tap();
  const phase = () => page.locator('.game-frame').getAttribute('data-phase');
  const seed = n => page.evaluate(count => {
    const journal = readJournal(null);
    for (const fish of FISH.slice(0, count)) recordCatch(journal, fish, fish.minGrams);
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
  }, n);
  await tap('#action');
  await page.clock.runFor(2400);
  await tap('#open-map');
  await tap('[data-pin="glacier"]');
  assert.ok(await page.locator('#travel').isDisabled());
  assert.match(await page.locator('#travel-info').innerText(), /3 more/);
  await page.clock.runFor(8000);
  await page.keyboard.press('Escape');
  assert.equal(await phase(), 'bite');

  // Use isolated older records and land a shiny Bluegill through the normal action.
  await page.evaluate(() => localStorage.setItem(JOURNAL_KEY, JSON.stringify({
    perch: { count: 7, best: 480 }, trout: { count: 1, best: 740 }
  })));
  await page.reload();
  await tap('#action');
  await page.clock.runFor(2400);
  await tap('#action');
  await page.locator('#action').focus();
  await page.keyboard.down('Space');
  await page.clock.runFor(1350);
  await page.keyboard.up('Space');
  await page.clock.runFor(950);
  await page.keyboard.down('Space');
  await page.clock.runFor(1850);
  await page.keyboard.up('Space');
  await page.getByText(/Glacier Bay unlocked/).waitFor();
  await tap('[data-region="glacier"]');
  await tap('#journal-route');
  assert.equal(await page.locator('[data-pin="glacier"]').getAttribute('aria-pressed'), 'true');
  await tap('#travel');
  await page.locator('#lake[data-water="glacier"]').waitFor();
  assert.equal(await phase(), 'ready');
  assert.equal(await page.locator('#collection-text').textContent(), '3 / 18 species');
  assert.equal(await page.locator('.specimen-name').first().innerText(), 'Arctic Char');
  await page.reload();
  assert.equal(await page.locator('#water-name').innerText(), 'Glacier Bay');
  await tap('.location');
  await tap('[data-pin="emerald"]');
  assert.ok(await page.locator('#travel').isDisabled());
  assert.match(await page.locator('#travel-info').innerText(), /5 more/);

  await seed(8);
  await page.reload();
  await tap('#action');
  await tap('#open-map');
  await tap('[data-pin="emerald"]');
  assert.match(await page.locator('#travel-info').innerText(), /ends this cast/);
  await tap('#travel');
  await page.locator('#lake[data-water="emerald"]').waitFor();
  assert.equal(await phase(), 'ready');
  assert.equal(await page.locator('#total-caught').innerText(), '1');
  assert.equal(await page.locator('.specimen-name').last().innerText(), 'Arapaima');
  await tap('[data-region="pinefall"]');
  assert.equal(await page.locator('.species-count').first().innerText(), '1 caught');
  await tap('#action');
  await page.clock.runFor(2400);
  await tap('#action');
  assert.equal(await phase(), 'reeling');
  assert.equal(await page.locator('#water-name').innerText(), 'Emerald Rainforest');
});

test('A six-species writer cannot erase a new shiny or relock Emerald Rainforest', async t => {
  const lake = await openLake(t, phone, { clock: true, random: 0, init: () => {
    Object.defineProperty(navigator, 'locks', { value: undefined });
  } });
  const old = await lake.context().newPage();
  await old.goto(gameURL);
  // Keep the origin but remove Explorer's storage listeners from the old writer.
  await old.evaluate(() => { document.open(); document.close(); });
  await old.evaluate(() => {
    const records = {};
    for (const f of FISH.slice(0, 6)) records[f.id] = { count: 1, best: f.minGrams };
    // An earlier Explorer preview also used v1. Preserve its extra discoveries.
    records.capelin = { count: 1, best: 50, shiny: 1 };
    localStorage.setItem('stillwater.fishing-club.v1', JSON.stringify(records));
  });
  await lake.reload();
  await lake.locator('#open-map').tap();
  await lake.locator('[data-pin=glacier]').tap();
  await lake.locator('#travel').tap();
  await lake.locator('#lake[data-water=glacier]').waitFor();
  await landFish(lake);
  assert.match(await lake.locator('#status-title').innerText(), /Shiny Arctic Char/);
  await old.evaluate(() => {
    // Model the old writer rebuilding its six known entries before saving.
    const key = 'stillwater.fishing-club.v1';
    const oldData = JSON.parse(localStorage.getItem(key));
    const next = Object.fromEntries(FISH.slice(0, 6).map(f => [f.id, oldData[f.id]]));
    next.bluegill.count++;
    localStorage.setItem(key, JSON.stringify(next));
  });
  await lake.reload();
  await lake.locator('#lake[data-water=glacier]').waitFor();
  assert.equal(await lake.locator('#collection-text').innerText(), '8 / 18 species');
  assert.equal(await lake.locator('.shiny-count:visible').count(), 2);
  await lake.locator('[data-region=pinefall]').tap();
  assert.equal(await lake.locator('.species-count').first().innerText(), '2 caught');
  await lake.locator('#open-map').tap();
  await lake.locator('[data-pin=emerald]').tap();
  assert.equal(await lake.locator('#travel').isEnabled(), true);
});

test('Independent catch records survive without Web Locks and cleanup is idempotent', async t => {
  const page = await openLake(t, phone, { clock: true, random: 0, init: () => {
    Object.defineProperty(navigator, 'locks', { value: undefined });
  } });
  await landFish(page);
  await page.reload();
  assert.equal(await page.locator('.shiny-count').first().innerText(), '✦ 1 shiny');
  await page.evaluate(() => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = () => { throw new Error('interrupted'); };
    try { compactJournal(localStorage); }
    catch (e) { if (e.message !== 'interrupted') throw e; }
    finally { Storage.prototype.removeItem = remove; }
  });
  await page.reload();
  assert.equal(await page.locator('.species-count').first().innerText(), '1 caught');
  await page.evaluate(() => compactJournal(localStorage));
  await page.reload();
  assert.equal(await page.locator('.species-count').first().innerText(), '1 caught');
  assert.equal(await page.locator('.shiny-count').first().innerText(), '✦ 1 shiny');
});

test('A failed storage write reports visit-only play while retaining the catch', async t => {
  const lake = await openLake(t, phone, { clock: true, random: 0, init: () => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage) throw new DOMException('full', 'QuotaExceededError');
      return write.call(this, key, value);
    };
  } });
  await landFish(lake);
  assert.match(await lake.locator('#status-detail').innerText(), /This visit only/);
  assert.equal(await lake.locator('#save-label').innerText(), 'This visit only');
  assert.equal(await lake.locator('.species-count').first().innerText(), '1 caught');
});

test('A delayed backdrop failure during reload does not interrupt a cast', async t => {
  const page = await openLake(t, phone, { clock: true, random: 0 });
  await page.evaluate(() => {
    const records = readJournal(null);
    for (const f of FISH.slice(0, 3)) recordCatch(records, f, f.minGrams);
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(records));
    sessionStorage.setItem('stillwater.destination', 'glacier');
  });
  await page.addInitScript(() => {
    const NativeImage = window.Image;
    window.Image = class extends NativeImage {
      set src(url) {
        if (url.includes('glacier.webp')) window.failBackdrop = () => this.onerror();
        else super.src = url;
      }
    };
  });
  await page.reload();
  await page.locator('#action').tap();
  await page.evaluate(() => window.failBackdrop());
  await page.clock.runFor(2400);
  assert.equal(await page.locator('.game-frame').getAttribute('data-phase'), 'bite');
  assert.equal(await page.locator('#water-name').innerText(), 'Pinefall Lake');
  assert.ok(await page.locator('.landscape').evaluate(img => img.naturalWidth > 0));
});

test('Later v1 discoveries, better weights and shinies survive an old six-fish save', async t => {
  const page = await openLake(t, phone, { init: () => {
    Object.defineProperty(navigator, 'locks', { value: undefined });
  } });
  const result = await page.evaluate(() => {
    const old = {};
    for (const f of FISH.slice(0, 6)) old[f.id] = { count: 1, best: f.minGrams };
    const write = data => localStorage.setItem(LEGACY_KEY, JSON.stringify(data));
    write(old);
    storedJournal(localStorage);
    compactJournal(localStorage);
    // A later v1 preview has the same Bluegill count but different records.
    write({ ...old, bluegill: { count: 1, best: 700, shiny: 1 },
      capelin: { count: 1, best: 50, shiny: 1 } });
    storedJournal(localStorage);
    old.bluegill.count++;
    write(old);
    const read = () => {
      const { journal } = storedJournal(localStorage);
      return [discovered(journal), journal.bluegill, journal.capelin];
    };
    const pending = read();
    compactJournal(localStorage);
    return [pending, read(), read()];
  });
  const expected = [7, { count: 2, best: 700, shiny: 1 }, { count: 1, best: 50, shiny: 1 }];
  for (const state of result) assert.deepEqual(state, expected);
});

test('Upgrade retains an uncompacted single-record import from the earlier preview', async t => {
  const lake = await openLake(t, phone);
  const counts = await lake.evaluate(() => {
    const base = Object.fromEntries(FISH.slice(0, 6).map(f => [f.id, { count: 1, best: f.minGrams }]));
    localStorage.setItem('stillwater.fishing-club.v2.import', JSON.stringify({
      ...base, capelin: { count: 1, best: 50, shiny: 1 }
    }));
    saveCatch(localStorage, FISH.find(f => f.id === 'char'), 540, true);
    localStorage.setItem(LEGACY_KEY, JSON.stringify(base));
    const read = () => {
      const { journal } = storedJournal(localStorage);
      return [discovered(journal), journal.capelin.shiny, journal.char.shiny];
    };
    const before = read();
    compactJournal(localStorage);
    return [before, read()];
  });
  assert.deepEqual(counts, [[8, 1, 1], [8, 1, 1]]);
});

test('A blocked audio start resets Sound and tapping again resumes interrupted audio', async t => {
  const page = await openLake(t, { hasTouch: true, viewport: { width: 390, height: 844 } }, {
    init: () => {
      window.starts = 0;
      window.AudioContext = class extends AudioContext {
        get state() { return window.starts < 2 ? 'interrupted' : super.state; }
        resume() {
          if (++window.starts === 1) return Promise.reject(new Error('Playback blocked'));
          return super.resume();
        }
      };
    }
  });
  const button = page.locator('#sound');
  await button.tap();
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
  await button.tap();
  assert.equal(await page.evaluate(() => window.starts), 2);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  await button.tap();
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
});

async function interruptAudio(t) {
  const page = await openLake(t, phone, {
    clock: true,
    init: () => {
      window.interrupted = false;
      window.resumes = 0;
      window.AudioContext = class extends AudioContext {
        constructor() {
          super();
          window.context = this;
        }
        get state() {
          return window.interrupted && super.state !== 'closed' ? 'interrupted' : super.state;
        }
        resume() {
          if (!window.interrupted) return super.resume();
          window.resumes++;
          return new Promise(resolve => window.addEventListener('restored', resolve, { once: true }));
        }
      };
    }
  });
  await page.locator('#sound').tap();
  await page.waitForFunction(() => window.context.state === 'running');
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  await page.evaluate(async () => {
    await window.context.suspend();
    window.interrupted = true;
  });
  await page.locator('#action').tap();
  return page;
}

test('A prolonged audio interruption preserves the preference and recovers on the next gesture', async t => {
  const page = await interruptAudio(t);
  await page.clock.fastForward(3000);
  assert.equal(await page.evaluate(() => localStorage.getItem('stillwater.sound')), 'on');
  await page.evaluate(() => {
    window.interrupted = false;
    window.dispatchEvent(new Event('restored'));
  });
  await page.locator('#session-toggle').tap();
  await page.clock.resume();
  await page.waitForFunction(() => window.context.state === 'running', null, { timeout: 3000 });
  assert.equal(await page.locator('#sound-label').textContent(), 'Sound on');
  await page.reload();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true');
});

test('Repeated taps share one audio resume attempt and its original deadline', async t => {
  const page = await interruptAudio(t);
  for (let i = 0; i < 2; i++) {
    await page.clock.fastForward(1000);
    await page.locator('#session-toggle').tap();
  }
  await page.clock.fastForward(600);
  assert.equal(await page.evaluate(() => window.resumes), 1);
  assert.equal(await page.locator('#sound-label').textContent(), 'Paused');
  await page.locator('#sound').tap();
  assert.equal(await page.evaluate(() => localStorage.getItem('stillwater.sound')), 'off');
  await page.evaluate(() => window.dispatchEvent(new Event('restored')));
  await page.locator('#session-toggle').tap();
  assert.equal(await page.evaluate(() => window.resumes), 1);
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
});
