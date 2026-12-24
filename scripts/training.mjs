import assert from 'node:assert/strict';

// Run on a fresh demo page at /train. The browser geolocation fixture is scoped
// to the current document and only supplies deterministic, synthetic positions.
export async function checkTraining(page) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  const field = (label) => page.getByLabel(label, { exact: true });
  const seen = (text) => page.getByText(text, { exact: true }).first().waitFor();

  await click('New routine');
  await field('Routine name').fill('Heavy upper');
  await click('Add exercise');
  await field('Search exercises').fill('bench press');
  await click('Add Bench press');
  await field('Set 1 reps').fill('0');
  await click('Save routine');
  await seen('Enter 1 to 500 whole reps for each set.');
  await field('Set 1 reps').fill('6');
  await field('Set 1 weight').fill('55');
  await click('Repeat set 1');
  assert.equal(await field('Set 2 weight').inputValue(), '55');
  await click('Save routine');
  await click('View Heavy upper');
  await click('Edit routine');
  await field('Set 2 weight').fill('57.5');
  await click('Save routine');
  await click('View Heavy upper');
  await click('Start routine');
  await field('Minutes').fill('28');
  await click('Save workout');
  await click('Records');
  await seen('57.5 kg × 6');
  await click('Volume');
  await click('History');
  await click('Open Heavy upper');
  await seen('2 sets · 675 kg volume');
  await click('Close');

  await click('Log activity');
  await page.getByRole('dialog').getByRole('button', { name: 'Swimming', exact: true }).click();
  await field('Activity name').fill('Pool intervals');
  await field('Distance (km)').fill('1.2');
  await field('Minutes').fill('24');
  await seen('Average · 02:00 / 100 m');
  await click('Save activity');
  await click('Open Pool intervals');
  await seen('Manual entry');
  await click('Close');

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: (receive) => {
          window.sendFix = (latitude, timestamp) =>
            receive({
              coords: { latitude, longitude: 20, accuracy: 4 },
              timestamp,
            });
          window.sendFix(30, 1000);
          return 75;
        },
        clearWatch: (id) => {
          window.removedWatch = id;
        },
      },
    });
  });
  await click('Log activity');
  await field('Activity name').fill('GPS walk');
  await page.getByRole('dialog').getByRole('button', { name: 'Walking', exact: true }).click();
  await click('Start GPS');
  await seen('Recording · Keep this screen open');
  await page.evaluate(() => window.sendFix(30.0001, 6000));
  await seen('0.011 km');
  await seen('00:01');
  await click('Pause GPS');
  await page.waitForFunction(() => window.removedWatch === 75);
  await click('Save activity');
  await click('Open GPS walk');
  await seen('GPS distance · No location saved');
  await click('Close');
  await page.reload();
  await click('History');
  await click('Walking');
  await click('Open GPS walk');
  await seen('0.011 km');
  await click('Delete activity');
  await click('Confirm delete');
  await click('All');
  await click('Open Pool intervals');
  await seen('Average · 02:00 / 100 m');
  await click('Close');
  const persisted = await page.evaluate(() => JSON.stringify(localStorage));
  assert.doesNotMatch(persisted, /latitude|longitude/i);
}
