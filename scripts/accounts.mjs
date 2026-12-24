import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

export const sessionOutput = '.expo/session-test';
const api = 'https://api.formbrio.invalid';

export function buildFixture() {
  const require = createRequire(import.meta.url);
  execFileSync(
    process.execPath,
    [
      require.resolve('expo/bin/cli'),
      'export',
      '--platform',
      'web',
      '--output-dir',
      sessionOutput,
      '--max-workers',
      '2',
    ],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        EXPO_PUBLIC_SUPABASE_URL: api,
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      },
    },
  );
}

// Supabase's real JS client sends requests to this in-memory service. No
// test accounts, credentials or requests leave the browser.
export async function accounts(page) {
  const user = { id: '4b8bc3d5-69ac-4b06-b288-b66a6aaa0001', email: 'test@example.invalid' };
  const community = {
    people: [],
    messages: [],
    posts: [],
    likes: [],
    replies: [],
    friendships: [],
    groups: [],
    memberships: [],
    enrollments: [],
  };
  let snapshot = null,
    revision = 0;
  const unexpected = [];
  await page.route(api + '/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const response = (json) =>
      route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
    if (path === '/auth/v1/signup') return response(user);
    if (path === '/auth/v1/token')
      return response({
        user,
        access_token: 'fixture',
        refresh_token: 'refresh',
        token_type: 'bearer',
        expires_in: 3600,
      });
    if (path === '/auth/v1/logout') return response({});
    if (path === '/rest/v1/athlete_snapshots')
      return response(snapshot ? [{ payload: snapshot, revision }] : []);
    if (path === '/rest/v1/rpc/read_community') return response(community);
    if (path === '/rest/v1/rpc/save_snapshot') {
      const body = request.postDataJSON();
      if (body.expected_revision !== revision || body.account_id !== user.id) unexpected.push(body);
      snapshot = body.snapshot;
      return response(++revision);
    }
    if (path === '/rest/v1/athletes') {
      community.people = [{ ...request.postDataJSON(), verified: false }];
      return response({});
    }
    unexpected.push(path);
    return route.abort();
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const seen = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const fill = (label, value) => page.getByLabel(label, { exact: true }).fill(value);
  const dialog = page.getByRole('dialog');
  async function auth(action) {
    await click(action);
    await fill('Email', user.email);
    await fill('Password', 'fixture-only-123');
    await dialog.getByRole('button', { name: action, exact: true }).click();
  }
  await auth('Sign up');
  await seen('Check your email to confirm your account, then sign in.');
  await auth('Sign in');
  await fill('Display name', 'Quinn Cloud');
  await click('Continue');
  await click('Create my profile');
  await seen('Your first workout or activity will appear here.');
  await click('Profile');
  await seen('Cloud account');
  await click('Edit profile');
  await fill('Display name', 'Sky Cloud');
  await click('Save profile');
  await dialog.waitFor({ state: 'detached' });
  await page.getByText('Saving to your account…', { exact: true }).waitFor({ state: 'detached' });
  assert.equal(snapshot.profile.name, 'Sky Cloud');
  assert.equal(snapshot.meals.length, 0);
  assert.equal(community.people[0].score, null);
  assert.equal(community.people[0].name, 'Sky Cloud');
  assert.equal(community.people[0].email, undefined);
  assert.equal(community.people[0].readings, undefined);
  await page.reload();
  await seen('Sky Cloud');
  await click('Sign out');
  await seen('Demo profile');
  const local = await page.evaluate(() => localStorage.getItem('formbrio.local.v1'));
  assert.doesNotMatch(local, /Sky Cloud|Quinn Cloud/);
  assert.deepEqual(unexpected, []);
}
