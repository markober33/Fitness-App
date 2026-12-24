import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import serve from 'serve-handler';
import { checkTraining } from './training.mjs';
import { checkCommunity } from './community.mjs';
import { checkRecovery } from './recovery.mjs';

import { accounts, buildFixture, sessionOutput } from './accounts.mjs';
const configured = process.argv[2] === 'accounts';
if (configured) buildFixture();
const output = configured ? sessionOutput : 'dist';
if (!existsSync(output + '/index.html')) throw new Error('Run npm run build first.');
const server = createServer((req, res) =>
  serve(req, res, { public: output, rewrites: [{ source: '**', destination: '/index.html' }] }),
);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const executablePath =
  process.env.CHROMIUM_PATH ||
  ['/usr/bin/chromium', '/usr/bin/google-chrome', chromium.executablePath()].find((path) =>
    existsSync(path),
  );
let browser;
const actions = (page) => ({
  click: (name) => page.getByRole('button', { name, exact: true }).first().click(),
  seen: (text) => page.getByText(text, { exact: true }).first().waitFor(),
  fill: (label, value) => page.getByLabel(label, { exact: true }).fill(value),
  saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('formbrio.local.v1'))),
  closed: () => page.getByRole('dialog').waitFor({ state: 'detached' }),
});
const routes = [
  '/',
  '/home',
  '/train',
  '/compete',
  '/social',
  '/profile',
  '/nutrition',
  '/recovery',
  '/coach',
  '/welcome',
];
const errors = [];
async function check(path, width, job) {
  const page = await browser.newPage({ viewport: { width, height: 855 } });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => errors.push(path + ' ' + error.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(path + ' ' + entry.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
  });
  try {
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200);
    await job(page);
    assert.deepEqual(errors, []);
    console.log('PASS', job.name, path, width);
  } finally {
    await page.close();
  }
}
async function layout(page) {
  for (const route of routes) {
    if (route !== '/') await page.goto(origin + route);
    await page
      .getByRole('button', {
        name: route === '/welcome' ? 'Preview run' : 'Quick log',
        exact: true,
      })
      .first()
      .waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 840, 1100, 1440]) {
      await page.setViewportSize({ width, height: 855 });
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => requestAnimationFrame(() => r())),
            ),
          ),
      );
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('[role="button"],input,textarea,[dir="auto"]')]
          .filter((el) => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && (rect.right > innerWidth + 1 || rect.x < -1);
          })
          .map((el) => el.getAttribute('aria-label') || el.textContent.slice(0, 30)),
      );
      assert.deepEqual(overflow, [], route + ' overflows at ' + width + 'px: ' + overflow);
    }
  }
}
async function dashboard(page) {
  const { click, seen, saved, closed } = actions(page);
  await seen('Tempo run');
  await click('Next suggestion');
  await seen('Upper body');
  await click('Previous suggestion');
  await click('Start session');
  assert.equal(await page.getByLabel('Activity name').inputValue(), 'Tempo run');
  await click('Close');
  await closed();
  await page.goBack();
  await click('Open Upper body');
  await click('Close');
  await page.goBack();
  await click('Customize');
  await click('Hide Sleep');
  await click('Done');
  await click('Dark mode');
  await page.reload();
  await seen('Light mode');
  const data = await saved();
  assert.deepEqual(data.state.profile.hidden, ['Sleep']);
  assert.equal(data.state.profile.theme, 'dark');
  assert.equal(await page.getByRole('button', { name: 'View sleep' }).count(), 0);
  await click('Notifications');
  await click('Open social');
  await seen('All posts');
  await click('Profile');
  await click('Edit profile');
  await page.getByLabel('Display name').fill('Theo Jones');
  await click('Save profile');
  await closed();
  await click('Ask each time');
  await page.getByLabel('Competition', { exact: true }).click({ force: true });
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('formbrio.local.v1')).state.profile.compete === false,
  );
  const me = (await saved()).community.people.find((p) => p.id === 'me');
  assert.equal(me.name, 'Theo Jones');
  assert.equal(me.score, null);
  assert.equal(me.city, '');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await click('Copy invite link');
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    origin + '/welcome?ref=athlete',
  );
}
async function onboard(page) {
  const { click, seen, fill, saved } = actions(page);
  await click('Preview ride');
  await seen('Easy ride');
  await click('Do I need a subscription?');
  await seen(
    'No. Training, meal logging and challenges are free. Premium is a proposal. There is no checkout or automatic renewal.',
  );
  await click('Start free');
  await click('Continue');
  await seen('Enter a display name up to 48 characters.');
  await fill('Display name', 'Jamie Rivera');
  await click('Build strength');
  await click('Intermediate');
  await click('4');
  await click('Continue');
  await click('Replace demo and start');
  await seen('Your first workout or activity will appear here.');
  await page.reload();
  await seen('Upper body');
  const { state, community } = await saved();
  assert.equal(state.sample, false);
  assert.equal(state.profile.target, 4);
  assert.equal(state.profile.audience, 'private');
  assert.equal(community.posts.length, 0);
  assert.equal(state.training.activities.length + state.meals.length + state.readings.length, 0);
}
async function nutrition(page) {
  const { click, fill, closed, seen, saved } = actions(page);
  await click('Quick log');
  await click('Meal');
  await page.getByRole('dialog').getByRole('button', { name: 'Barcode', exact: true }).click();
  await fill('Barcode number', '999');
  await click('Look up product');
  await seen('No match in the offline catalog. Enter the values from the package.');
  await fill('Barcode number', '3017620422003');
  await click('Look up product');
  await fill('Servings eaten', '0.5');
  await seen('Meal total · 40 kcal');
  await click('Save meal');
  await closed();
  await seen('1,680');
  await click('Food photo');
  const picker = page.waitForEvent('filechooser');
  await click('Choose a food photo');
  await (await picker).setFiles(fileURLToPath(new URL('../assets/icon.png', import.meta.url)));
  await click('Choose Tofu stir-fry');
  await fill('Calories (kcal)', '400');
  await click('Save meal');
  await closed();
  await seen('2,080');
  await click('Open Tofu stir-fry');
  await click('Delete');
  await click('Confirm delete');
  await closed();
  await click('Create recipe');
  await fill('Recipe name', 'Berry shake');
  await fill('Servings made', '2');
  await fill('Ingredients and amounts', '200 g berries, 2 cups milk');
  await fill('Method', 'Blend.');
  for (const [label, value] of [
    ['Calories (kcal)', '165'],
    ['Protein (g)', '9'],
    ['Carbs (g)', '20'],
    ['Fat (g)', '5'],
  ])
    await fill(label, value);
  await click('Save recipe');
  await closed();
  await click('Open Berry shake');
  await click('Log a serving');
  await click('Save meal');
  await closed();
  await seen('1,845');
  await page.reload();
  await seen('1,845');
  await click('Open Berry shake');
  await click('Share meal');
  await click('Publish post');
  await closed();
  const data = await saved();
  const post = data.community.posts[0];
  assert.equal(post.attachment.kind, 'recipe');
  assert.equal(post.attachment.data.name, 'Berry shake');
  assert(!('time' in post.attachment.data));
  assert.equal(post.audience, 'friends');
}
try {
  browser = await chromium.launch({ executablePath });
  const journeys = configured
    ? [['/profile', 390, accounts]]
    : [
        ['/', 1280, dashboard],
        ['/welcome', 390, onboard],
        ['/', 390, nutrition],
        ['/recovery', 320, checkRecovery],
        ['/train', 390, checkTraining],
        ['/social', 390, checkCommunity],
        ['/', 1440, layout],
      ];
  for (const entry of journeys)
    if (!process.argv[2] || entry[2].name === process.argv[2]) await check(...entry);
} finally {
  await browser?.close();
  server.close();
}
