import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

// Start with the local sample at /social. Exercise actual controls, including
// a picker upload, then reload before asserting storage and visibility.
export async function checkCommunity(page) {
  const button = (name) => page.getByRole('button', { name, exact: true }).first();
  const click = (name) => button(name).click();
  const field = (label) => page.getByLabel(label, { exact: true });
  const seen = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('formbrio.local.v1')));
  await click('Save routine');
  await click('View routine');
  await click('Start routine');
  assert.equal(await field('Workout name').inputValue(), 'Full body express');
  await field('Minutes').fill('25');
  await click('Save workout');
  await button('Save workout').waitFor({ state: 'detached' });
  await click('Social');
  await click('Save recipe');
  await click('View recipe');
  await click('Log a serving');
  await field('Servings eaten').fill('0.5');
  await seen('Meal total · 220 kcal');
  await click('Save meal');
  await button('Save meal').waitFor({ state: 'detached' });
  await click('Social');
  await click('Like post');
  await click('Show comments');
  await field('Add a comment').fill('Trying this on Saturday!');
  await click('Send comment');
  await seen('Trying this on Saturday!');
  await click('People');
  await click('Accept');
  await button('Message Tess Ali').waitFor();
  await click('Inbox');
  await click('Chat with Maya Chen');
  await field('Write a message').fill('Saturday works for me.');
  await click('Send message');
  await seen('Saturday works for me.');
  await click('Close');
  await click('Clubs');
  await click('Join club');
  await button('Leave club').waitFor();
  await click('Request access');
  await button('Cancel request').waitFor();
  await click('New club');
  await field('Club name').fill('Pace partners');
  await click('Create club');
  await seen('Pace partners');
  await click('View posts');
  await click('New post');
  await field('Caption').fill('A private training update');
  await click('Attach a log');
  await click('Routine');
  await click('Full body express');
  const picker = page.waitForEvent('filechooser');
  await click('Photo or video');
  await (await picker).setFiles(fileURLToPath(new URL('../assets/lift.png', import.meta.url)));
  await button('Remove media').waitFor();
  await click('Publish post');
  await field('Caption').waitFor({ state: 'detached' });
  await seen('A private training update');
  await page.reload();
  await seen('A private training update');
  await page.locator('img[src^="blob:"]').first().waitFor({ state: 'attached' });
  const { state, community } = await saved();
  assert(state.training.routines.some((r) => r.id === 'routine-post-post1'));
  assert.equal(state.training.workouts[0].name, 'Full body express');
  assert.equal(state.training.workouts[0].minutes, 25);
  assert.equal(state.meals[0].name, 'Blueberry chia oats');
  assert.equal(state.meals[0].portion, 0.5);
  assert(state.recipes.some((r) => r.id === 'recipe-post-post2'));
  assert(community.replies.some((r) => r.body === 'Trying this on Saturday!'));
  assert(community.messages.some((m) => m.body === 'Saturday works for me.'));
  assert(community.likes.some((l) => l.user_id === 'me' && l.post_id === 'post1'));
  const post = community.posts[0];
  assert.equal(post.attachment.kind, 'routine');
  assert.equal(post.audience, 'group');
  assert(
    community.groups.some((g) => g.id === post.group_id && g.name === 'Pace partners' && g.private),
  );
  assert.match(post.media, /\.jpg$/);
  await click('Delete post');
  await click('Confirm delete');
  await page.getByText('A private training update', { exact: true }).waitFor({ state: 'detached' });
  const bytes = await page.evaluate(async () => {
    // Capture two color swatches for a tiny, silent video picker fixture.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const drawing = canvas.getContext('2d');
    const stream = canvas.captureStream(10);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
    const clip = new Promise((resolve, reject) => {
      recorder.ondataavailable = (event) => resolve(event.data);
      recorder.onerror = reject;
    });
    recorder.start();
    for (const color of ['#191C1D', '#c0f65a']) {
      drawing.fillStyle = color;
      drawing.fillRect(0, 0, 48, 48);
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
    recorder.stop();
    const blob = await clip;
    stream.getTracks().forEach((track) => track.stop());
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await click('New post');
  await field('Caption').fill('Studio clip');
  const clipPicker = page.waitForEvent('filechooser');
  await click('Photo or video');
  await (
    await clipPicker
  ).setFiles({ name: 'clip.webm', mimeType: 'video/webm', buffer: Buffer.from(bytes) });
  await button('Remove media').waitFor();
  await click('Publish post');
  await field('Caption').waitFor({ state: 'detached' });
  await seen('Studio clip');
  await page.reload();
  await page.waitForFunction(() => document.querySelector('video')?.videoWidth === 48);
  assert.equal((await saved()).community.posts[0].video, true);
  await click('Compete');
  await click('How scoring works');
  await seen('Your score breakdown');
  for (const filter of ['Friends', 'City', 'County', 'State', 'Country', 'World'])
    await click(filter);
  await click('Verified only');
  await seen('Maya Chen');
  assert.equal(await page.getByText('Sam Flores', { exact: true }).count(), 0);
  await click('Join challenge');
  await button('Leave challenge').waitFor();
  await click('Join North');
  await seen('North · your team');
  await page.reload();
  await seen('North · your team');
  assert.equal((await saved()).community.enrollments.filter((e) => e.user_id === 'me').length, 2);
  await click('Leave challenge');
}
