-- Local reset only. These fixtures have no password, identity or session.
-- Use app signup to create a separate test account.
begin;
insert into auth.users(id, instance_id, aud, role, email, created_at, updated_at) values
  ('a0000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','nia@example.invalid',now(),now()),
  ('a0000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','noah@example.invalid',now(),now()),
  ('a0000000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','emi@example.invalid',now(),now());

insert into public.athletes(id, name, city, county, state, country, score, verified) values
  ('a0000000-0000-4000-8000-000000000001','Nia Morgan','Portland','Multnomah','Oregon','US',710,true),
  ('a0000000-0000-4000-8000-000000000002','Noah Park','Portland','Multnomah','Oregon','US',525,false),
  ('a0000000-0000-4000-8000-000000000003','Emi Walker','','','','Canada',620,false);

insert into public.community_groups(id, name, owner_id, private) values
  ('b0000000-0000-4000-8000-000000000001','Before Work Run Club','a0000000-0000-4000-8000-000000000001',false),
  ('b0000000-0000-4000-8000-000000000002','Sunday Barbell Crew','a0000000-0000-4000-8000-000000000002',true);

insert into public.posts(id, author_id, created_at, audience, body, attachment) values
  ('c0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001',
  extract(epoch from now() - interval '45 minutes') * 1000, 'public',
  'Progression run before breakfast. Last kilometer felt smooth.',
  '{"kind":"activity","data":{"kind":"Run","km":7.6,"minutes":42}}'),
  ('c0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002',
  extract(epoch from now() - interval '2 hours') * 1000, 'public',
  'Short lunch break? Try these three sets after warming up.',
  '{"kind":"routine","data":{"id":"midday","name":"Midday squats","sets":[{"exercise":"Back squat","kg":40,"reps":8},{"exercise":"Back squat","kg":45,"reps":6},{"exercise":"Back squat","kg":45,"reps":6}]}}'),
  ('c0000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000003',
  extract(epoch from now() - interval '4 hours') * 1000, 'public',
  'Stir this together the night before. Add the seeds when you serve.',
  '{"kind":"recipe","data":{"id":"berries","name":"Berry oats","servings":1,"ingredients":"50 g oats, 150 g Greek yogurt, 80 g blueberries, 10 g pumpkin seeds","instructions":"Combine oats, yogurt and berries. Chill overnight. Top with seeds.","kcal":390,"protein":25,"carbs":50,"fat":10}}');

insert into public.likes values ('c0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000002');
insert into public.replies(post_id,author_id,body) values
  ('c0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000003','Ready for race day!');
insert into public.enrollments(user_id,challenge_id,team,score) values
  ('a0000000-0000-4000-8000-000000000001','distance-'||to_char(now() at time zone 'UTC','YYYY-MM'),null,26),
  ('a0000000-0000-4000-8000-000000000002','team-'||to_char(now() at time zone 'UTC','YYYY-MM'),'North',5);
commit;
