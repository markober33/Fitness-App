// Exercise the actual Supabase SDK, replacing only HTTP and device modules.
import { emptyCommunity } from '../community/types';

jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-file-system', () => ({}));
jest.mock('expo-image-manipulator', () => ({}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'image-id' }));

const user = { id: 'fixture-user', email: 'runner@example.invalid' };
const host = 'https://fixture.supabase.invalid';
const originalFetch = global.fetch;
const previousEnv = process.env;
const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
let api: typeof import('./index');
let social: typeof import('./social');

beforeAll(async () => {
  global.fetch = fetchMock;
  process.env = {
    ...previousEnv,
    EXPO_PUBLIC_SUPABASE_URL: host,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  };
  api = await import('./index');
  social = await import('./social');
});
beforeEach(() => fetchMock.mockReset());
afterAll(async () => {
  await api.cloud().auth.stopAutoRefresh();
  global.fetch = originalFetch;
  process.env = previousEnv;
});

function reply(value: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(value), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}
function request(index: number) {
  const [url, options] = fetchMock.mock.calls[index];
  return {
    url: String(url),
    body: options?.body && JSON.parse(String(options.body)),
    method: options?.method,
    headers: new Headers(options?.headers),
  };
}

test('email confirmation, sign-in, session observation and device sign-out', async () => {
  expect(await api.getAccount()).toBeNull();
  const updates = jest.fn();
  const unsubscribe = api.onAccountChange(updates);
  reply(user);
  expect(await api.signUp(user.email, 'fixture-password')).toBeNull();
  expect(request(0).url).toContain('/auth/v1/signup');
  reply({
    user,
    access_token: 'sample-token',
    refresh_token: 'sample-refresh',
    token_type: 'bearer',
    expires_in: 3600,
  });
  expect(await api.signIn(' ' + user.email + ' ', 'fixture-password')).toEqual(user);
  expect(request(1).body.email).toBe(user.email);
  expect(await api.getAccount()).toEqual(user);
  expect(updates).toHaveBeenCalledWith(user);
  reply({});
  await api.signOut();
  expect(request(2).url).toContain('/auth/v1/logout?scope=local');
  expect(await api.getAccount()).toBeNull();
  expect(updates).toHaveBeenLastCalledWith(null);
  unsubscribe();
});

test('snapshot SDK reads by account and propagates stale revisions', async () => {
  const payload = { version: 1 };
  reply([{ payload, revision: 2 }]);
  expect(await api.readSnapshot(user.id)).toEqual({ data: payload, revision: 2 });
  expect(request(0).url).toContain('athlete_id=eq.fixture-user');
  reply(3);
  expect(await api.writeSnapshot(user.id, payload, 2)).toBe(3);
  expect(request(1).url).toContain('/rest/v1/rpc/save_snapshot');
  expect(request(1).body).toEqual({ account_id: user.id, snapshot: payload, expected_revision: 2 });
  reply({ code: 'PT409', message: 'Conflict' }, 409);
  await expect(api.writeSnapshot(user.id, payload, 2)).rejects.toBeInstanceOf(api.SnapshotConflict);
});

test('public profile and posts redact extra fields before leaving the client', async () => {
  const profile = {
    id: user.id,
    name: 'Runner',
    city: 'Portland',
    county: '',
    country: 'US',
    state: 'Oregon',
    score: null,
    verified: true,
    hrv: 65,
  };
  reply({});
  await social.syncAthlete(profile);
  expect(request(0).body).toEqual({
    id: user.id,
    name: 'Runner',
    city: '',
    state: '',
    country: '',
    county: '',
    score: null,
  });
  const activity = { kind: 'Running', km: 4, minutes: 30, latitude: 30 };
  reply({});
  await social.writeCommunity({
    type: 'post',
    data: {
      id: 'one',
      author_id: user.id,
      body: 'Warmup',
      created_at: 100,
      audience: 'public',
      group_id: null,
      media: null,
      video: false,
      attachment: { kind: 'activity', data: activity },
    },
  });
  expect(request(1).body).not.toHaveProperty('created_at');
  expect(request(1).body.attachment.data).toEqual({ kind: 'Running', km: 4, minutes: 30 });
});

test('feed resolves only authorized signed paths and discards malformed attachments', async () => {
  const path = 'fixture-user/image.jpg';
  reply({
    ...emptyCommunity(),
    posts: [{ id: 'one', media: path, attachment: { kind: 'recipe', data: 12 } }],
  });
  reply([{ path, signedURL: '/object/sign/post-media/' + path + '?token=fixture' }]);
  const result = await social.readCommunity();
  expect(request(0).url).toContain('/rest/v1/rpc/read_community');
  expect(request(1).body).toMatchObject({ expiresIn: 900, paths: [path] });
  expect(result.posts[0].media).toContain('/object/sign/post-media/' + path);
  expect(result.posts[0].attachment).toBeNull();
});
