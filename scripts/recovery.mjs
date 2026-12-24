import assert from 'node:assert/strict';

// Start at /recovery on a fresh sample profile. Change the recovery input,
// then follow its effect through the planner all the way to the activity form.
export async function checkRecovery(page) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  const field = (name) => page.getByLabel(name, { exact: true });
  const seen = (text) => page.getByText(text, { exact: true }).first().waitFor();

  await click('How recovery is calculated');
  await seen('Your recovery estimate');
  await click('Close');
  await click('Show 14 days');
  await click('HRV');
  await seen('14 of 14 days logged');
  await click('Resting HR');
  await click('Garmin simulator');
  await click('Enable and sync sample');
  await seen('Simulation enabled');
  await click('Garmin simulator');
  await click('Remove simulator');
  await seen('Preview');

  await page
    .getByRole('button', { name: /^Delete reading for / })
    .first()
    .click();
  await click('Delete reading');
  await click('Log reading');
  await field('Sleep (hours)').fill('25');
  await field('Heart rate variability (ms)').fill('54');
  await field('Resting heart rate (bpm)').fill('58');
  await click('Save reading');
  await seen('Use 0–24 hours of sleep, 1–500 ms HRV and 20–240 bpm.');
  await field('Sleep (hours)').fill('5');
  await click('Save reading');
  await seen('Take it easy');

  await click('View coaching plan');
  await seen('You logged less than six hours of sleep. Keep the effort easy or take a rest day.');
  await click('Adjust plan');
  await click('Build strength');
  await click('4');
  await click('Update plan');
  await seen('Build strength · Intermediate');
  await click('See alternatives');
  await click('Preview Upper body');
  await seen('Warm up');
  await click('Close');
  await click('Start session');
  assert.equal(await field('Activity name').inputValue(), 'Recovery walk');
  await click('Close');
}
