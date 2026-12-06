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
    : await chromium.launch({ channel: process.env.STILLWATER_BROWSER_CHANNEL });
});
after(async () => { await browser?.close(); });

async function openLake(t, options, { clock = false, init } = {}) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
  t.after(() => page.close());
  if (clock) await page.clock.install();
  if (init) await page.addInitScript(init);
  // Exercise a long cast, where the float is closest to a right-aligned panel.
  await page.addInitScript(() => { Math.random = () => 0.99; });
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
