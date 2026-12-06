'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const gameURL = pathToFileURL(path.join(__dirname, 'index.html')).href;
let browser;

before(async () => {
  browser = await chromium.launch({ channel: process.env.STILLWATER_BROWSER_CHANNEL });
});
after(async () => { await browser?.close(); });

async function openLake(t, options) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
  t.after(() => page.close());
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
