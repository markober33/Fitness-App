import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const db = new PGlite();
const root = new URL('../', import.meta.url);
const nia = 'a0000000-0000-4000-8000-000000000001';
const noah = 'a0000000-0000-4000-8000-000000000002';
const emi = 'a0000000-0000-4000-8000-000000000003';
const group = 'b0000000-0000-4000-8000-000000000002';
const anyone = 'b0000000-0000-4000-8000-000000000001';
const sql = (query, ...args) => db.query(query, args);
const rows = async (...args) => (await sql(...args)).rows;
const denied = async (query, ...args) => assert.rejects(sql(query, ...args), { code: '42501' });
const read = async () => (await rows('select public.read_community() as data'))[0].data;

// The test harness supplies only the Supabase-owned schemas, roles and
// identity function. All application grants, policies and triggers run as SQL.
before(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users (
      id uuid primary key, instance_id uuid, email text unique,
      aud text, role text, created_at timestamptz, updated_at timestamptz
    );
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create table storage.buckets (
      id text primary key, name text unique, public boolean,
      file_size_limit bigint, allowed_mime_types text[]
    );
    create table storage.objects (
      bucket_id text references storage.buckets(id), name text, primary key(bucket_id, name)
    );
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to anon, authenticated;
    grant select, insert, delete on storage.objects to authenticated;
  `);
  const files = await readdir(new URL('migrations/', root));
  for (const file of files.sort()) {
    await db.exec(await readFile(new URL('migrations/' + file, root), 'utf8'));
  }
  await db.exec(await readFile(new URL('seed.sql', root), 'utf8'));
});
after(async () => db.close());
async function as(id) {
  await db.exec('reset role');
  await sql("select set_config('request.jwt.claim.sub', $1, false)", id || '');
  await db.exec(id ? 'set role authenticated' : 'set role anon');
}

test('anonymous requests have no access to private or community data', async () => {
  await as(null);
  await denied('select * from athlete_snapshots');
  await denied('select * from athletes');
  await denied('select read_community()');
  await denied("select save_snapshot($1, '{}', 0)", nia);
});

test('snapshot writes are owner-only, compare-and-swap, and constrained', async () => {
  const save = 'select save_snapshot($1, $2, $3)::int as revision';
  await as(nia);
  await assert.rejects(sql(save, nia, '[]', 0), { code: '23514' });
  assert.deepEqual(await rows(save, nia, '{"goal":"Strength"}', 0), [{ revision: 1 }]);
  await assert.rejects(sql(save, nia, '{}', 0), { code: 'PT409' });
  assert.deepEqual(await rows(save, nia, '{"goal":"Hybrid"}', 1), [{ revision: 2 }]);
  await assert.rejects(sql(save, nia, '{}', 1), { code: 'PT409' });
  await denied('update athlete_snapshots set revision = 500');
  assert.deepEqual(await rows('select payload from athlete_snapshots'), [
    { payload: { goal: 'Hybrid' } },
  ]);
  await as(emi);
  assert.deepEqual(await rows('select * from athlete_snapshots'), []);
  await denied(save, nia, '{}', 2);
  assert.doesNotMatch(JSON.stringify(await read()), /Hybrid|@example.invalid/);
});

test('new account publishes only its own profile and cannot self-verify', async () => {
  const uid = randomUUID();
  await db.exec('reset role');
  await sql('insert into auth.users(id) values($1)', uid);
  await as(uid);
  await denied("insert into athletes(id,name) values($1,'Other')", randomUUID());
  const upsert = `insert into athletes(id,name,city,county,state,country,score)
      values($1,$2,'','','','',null)
      on conflict(id) do update set id=excluded.id,name=excluded.name,score=excluded.score`;
  await sql(upsert, uid, 'Test');
  await sql(upsert, uid, 'Updated');
  await denied('update athletes set verified=true where id=$1', uid);
  assert.equal((await sql("update athletes set name='Other' where id=$1", nia)).affectedRows, 0);
  assert.equal((await read()).people.find((p) => p.id === uid).name, 'Updated');
  await denied("insert into enrollments values($1, 'team-2025-01', 'North', 1)", uid);
});

test('friendship consent controls posts, reactions, messages and media', async () => {
  const path = nia + '/' + randomUUID() + '.jpg';
  const post = randomUUID();
  const mediaRead = 'select name from storage.objects where name=$1';
  const upload = "insert into storage.objects values ('post-media',$1)";
  const send = "insert into messages(sender,recipient,body) values ($1,$2,'Well done')";
  const like = 'insert into likes(post_id,user_id) values ($1,$2)';
  const reply = "insert into replies(post_id,author_id,body) values ($1,$2,'Nice one')";
  await as(nia);
  await denied(upload, emi + '/' + randomUUID() + '.jpg');
  await sql(upload, path);
  await denied("insert into posts(author_id,audience,body) values($1,'public','Forged')", emi);
  await denied(
    "insert into posts(author_id,audience,body,media) values($1,'public','Missing',$2)",
    nia,
    nia + '/' + randomUUID() + '.jpg',
  );
  await sql(
    "insert into posts(id,author_id,audience,body,media) values($1,$2,'friends','Private',$3)",
    post,
    nia,
    path,
  );
  assert.equal((await sql('delete from storage.objects where name=$1', path)).affectedRows, 0);
  await denied('insert into friendships values($1,$2,true)', nia, noah);
  await sql('insert into friendships values($1,$2,false)', nia, noah);
  assert.equal((await sql('update friendships set accepted=true')).affectedRows, 0);
  await denied(send, nia, noah);
  await as(noah);
  assert.deepEqual(await rows(mediaRead, path), []);
  assert.equal(
    (await read()).posts.some((p) => p.id === post),
    false,
  );
  await denied(like, post, noah);
  await denied(reply, post, noah);
  await sql('update friendships set accepted=true where sender=$1', nia);
  await sql(send, noah, nia);
  assert.equal(
    (await read()).posts.some((p) => p.id === post),
    true,
  );
  assert.deepEqual(await rows(mediaRead, path), [{ name: path }]);
  await sql(like, post, noah);
  await sql(reply, post, noah);
  assert.equal((await sql('delete from posts where id=$1', post)).affectedRows, 0);
  await as(emi);
  const outside = await read();
  assert.deepEqual(outside.friendships, []);
  assert.deepEqual(outside.messages, []);
  assert.equal(
    outside.replies.some((r) => r.post_id === post),
    false,
  );
  assert.equal(
    outside.likes.some((r) => r.post_id === post),
    false,
  );
  await as(nia);
  assert.equal((await read()).messages[0].body, 'Well done');
  await sql('delete from friendships where recipient=$1', noah);
  await as(noah);
  assert.deepEqual(await rows(mediaRead, path), []);
  assert.equal((await read()).messages[0].body, 'Well done');
  await denied(send, noah, nia);
  await as(nia);
  assert.equal((await sql('delete from posts where id=$1', post)).affectedRows, 1);
  assert.equal((await sql('delete from storage.objects where name=$1', path)).affectedRows, 1);
});

test('private group membership needs owner approval before reading or posting', async () => {
  const publish =
    "insert into posts(author_id,group_id,audience,body) values($1,$2,'group','Group run')";
  const join = 'insert into memberships values ($1,$2,$3)';
  await as(noah);
  await sql(publish, noah, group);
  await as(emi);
  await sql(join, anyone, emi, true);
  await sql(publish, emi, anyone);
  await denied(join, group, emi, true);
  await sql(join, group, emi, false);
  await denied(publish, emi, group);
  assert.equal(
    (await read()).posts.some((p) => p.group_id === group),
    false,
  );
  assert.equal(
    (await sql('update memberships set approved=true where group_id=$1', group)).affectedRows,
    0,
  );
  await as(noah);
  assert.equal(
    (await sql('update memberships set approved=true where group_id=$1', group)).affectedRows,
    1,
  );
  await as(emi);
  assert.equal(
    (await read()).posts.some((p) => p.group_id === group),
    true,
  );
  await sql(publish, emi, group);
  await sql('delete from memberships where group_id=$1', group);
  await denied(publish, emi, group);
  assert.equal(
    (await read()).posts.some((p) => p.group_id === group && p.author_id === noah),
    false,
  );
});

test('rating changes invalidate verification and opting out removes standings', async () => {
  await as(nia);
  const mine = async () => (await read()).people.find((p) => p.id === nia);
  assert.equal((await mine()).verified, true);
  await sql('update athletes set score=score where id=$1', nia);
  assert.equal((await mine()).verified, true);
  await sql('update athletes set score=score+1 where id=$1', nia);
  assert.equal((await mine()).verified, false);
  const enter = `insert into enrollments(user_id,challenge_id,score,team) values($1,'team-2025-01',$2,'South')
    on conflict(user_id,challenge_id) do update set score=excluded.score`;
  await denied(enter, noah, 7);
  await assert.rejects(sql(enter, nia, -1), { code: '23514' });
  await sql(enter, nia, 10);
  await sql(enter, nia, 11);
  assert.equal(
    (await read()).enrollments.find((e) => e.user_id === nia && e.challenge_id === 'team-2025-01')
      .score,
    11,
  );
  await sql('update athletes set score=null where id=$1', nia);
  assert.equal((await mine()).city, '');
  await denied(enter, nia, 5);
  await sql('update athletes set score=1 where id=$1', nia);
  assert.equal(
    (await read()).enrollments.some((e) => e.user_id === nia),
    false,
  );
});
