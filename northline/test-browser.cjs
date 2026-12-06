'use strict';

const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

const engine = process.env.NORTHLINE_BROWSER === 'webkit' ? webkit : chromium;
const directory = pathToFileURL(path.join(__dirname, 'index.html'));
let browser;
before(async () => {
  browser = await engine.launch({ channel: process.env.NORTHLINE_BROWSER_CHANNEL });
});
after(async () => { await browser?.close(); });

async function openGame(t, options = {}) {
  // WebKit's offline simulation also blocks file: navigations. Deny network
  // requests directly so both engines can exercise the local HTML entry point.
  const context = await browser.newContext({ viewport: { width: 900, height: 510 }, ...options });
  const errors = [];
  const network = [];
  await context.route(/^https?:\/\//, route => {
    network.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, [], 'game runs without JavaScript errors');
    assert.deepEqual(network, [], 'game plays entirely from local assets');
  });
  await page.goto(directory.href);
  return page;
}

test('arcade link opens the offline game and the controls can be dismissed', async t => {
  const page = await openGame(t);
  await page.goto(new URL('../index.html', directory).href);
  await page.getByRole('link', { name: 'Play Northline' }).click();
  await page.getByRole('button', { name: 'Controls', exact: true }).click();
  await page.getByText('Tuck to accelerate').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Start run' }).isVisible(), true);
});

test('the Sound toggle announces and remembers its enabled state', async t => {
  const page = await openGame(t);
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  assert.equal(await sound.getAttribute('aria-pressed'), 'true');
  await sound.click();
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  await page.reload();
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  assert.equal(await sound.getAttribute('title'), 'Enable sound');
});

test('keyboard carves both ways, tucks, brakes, pauses and resumes', async t => {
  const page = await openGame(t);
  await page.getByRole('button', { name: 'Start run' }).click();
  const initial = Number(await page.locator('#speed').innerText());
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('KeyA');
  await page.waitForFunction(() => parseFloat(document.querySelector('#panorama').style.transform.slice(11)) > .8);
  await page.keyboard.up('KeyA');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => parseFloat(document.querySelector('#panorama').style.transform.slice(11)) < -.8);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(v => +document.querySelector('#speed').textContent >= v + 2, initial);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('KeyS');
  await page.waitForFunction(v => +document.querySelector('#speed').textContent < v - 2, initial);
  await page.keyboard.up('KeyS');

  await page.keyboard.press('Escape');
  await page.getByRole('heading', { name: 'Run paused' }).waitFor();
  const frozen = await page.locator('#final-distance').innerText();
  await page.waitForTimeout(240);
  assert.equal(await page.locator('#final-distance').innerText(), frozen);
  await page.getByRole('button', { name: 'Resume run' }).click();
  const previous = Number(frozen.replace(/[^0-9]/g, ''));
  await page.waitForFunction(m => +document.querySelector('#distance').textContent > m + 3, previous);
});

test('a tucked straight run catches air, lands, crashes, saves a best and restarts', async t => {
  const page = await openGame(t);
  await page.getByRole('button', { name: 'Start run' }).click();
  await page.keyboard.down('KeyW');
  const flight = page.locator('#flight');
  await flight.waitFor({ state: 'visible' });
  await flight.waitFor({ state: 'hidden' });
  await page.getByRole('heading', { name: 'Run complete' }).waitFor();
  await page.keyboard.up('KeyW');
  const distance = await page.locator('#final-distance').innerText();
  assert.ok(parseFloat(distance) > 130);
  assert.ok(parseFloat(await page.locator('#final-air').innerText()) > .5);
  await page.getByRole('button', { name: 'Ski again' }).click();
  assert.ok(Number(await page.locator('#distance').innerText()) < 30);
  await page.reload();
  assert.equal(await page.locator('[data-best]').innerText(), distance);
});

test('the software slope follows the game screen after a WebGL context loss', async t => {
  const page = await openGame(t);
  await page.getByRole('button', { name: 'Start run' }).click();
  const lost = await page.locator('#world').evaluate(canvas => {
    const extension = canvas.getContext('webgl')?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext();
    return true;
  });
  if (!lost) return t.skip('The browser cannot trigger a WebGL context loss');
  const fallback = page.locator('#world[data-renderer="canvas2d"] + canvas:not(#skis)');
  await fallback.waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Pause run' }).click();
  await page.getByRole('button', { name: 'Back to summit' }).click();
  assert.equal(await fallback.isVisible(), false, 'the summit panorama is clear');
  await page.getByRole('button', { name: 'Start run' }).click();
  await fallback.waitFor({ state: 'visible' });
  await page.waitForFunction(() => Number(document.querySelector('#distance').textContent) >= 3);
});

test('two fingers can steer and hold a pedal at once in both phone orientations', {
  skip: engine !== chromium && 'Native multi-touch injection uses the Chromium debugging protocol'
}, async t => {
  const page = await openGame(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.getByRole('button', { name: 'Start run' }).tap();
  const cdp = await page.context().newCDPSession(page);
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  for (const viewport of [{ width: 390, height: 844 }, { width: 740, height: 360 }]) {
    await page.setViewportSize(viewport);
    const pedal = await page.locator('#tuck').boundingBox();
    const pad = await page.locator('#carve-pad').boundingBox();
    assert.ok(pedal.x + pedal.width <= viewport.width && pad.y + pad.height <= viewport.height);
    const onPedal = { x: pedal.x + pedal.width / 2, y: pedal.y + pedal.height / 2, id: 1 };
    const onSnow = { x: pad.x + 28, y: pad.y + 13, id: 2 };
    await send('touchStart', [onPedal, onSnow]);
    await send('touchMove', [onPedal, { ...onSnow, x: onSnow.x + 70 }]);
    await page.waitForFunction(() =>
      document.querySelector('#tuck').dataset.held === 'true' &&
      parseFloat(document.querySelector('#panorama').style.transform.slice(11)) < -.4);
    await send('touchEnd', []);
    await page.waitForFunction(() => document.querySelector('#tuck').dataset.held === 'false');
    const brake = await page.locator('#brake').boundingBox();
    await send('touchStart', [{ id: 3, x: brake.x + 20, y: brake.y + 20 }]);
    await page.waitForFunction(() => document.querySelector('#brake').dataset.held === 'true');
    await send('touchEnd', []);
  }
  await page.getByRole('button', { name: 'Pause run' }).tap();
  await page.getByRole('button', { name: 'Resume run' }).tap();
  assert.equal(await page.locator('body').getAttribute('data-mode'), 'play');
});
