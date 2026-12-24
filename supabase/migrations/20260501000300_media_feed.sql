-- Original photos are re-encoded by the app. Storage is private even for
-- images that appear in the shared feed. Never grant UPDATE/overwrite.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-media', 'post-media', false, 26214400,
  array['image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm']);

create policy upload_own_media on storage.objects for insert to authenticated with check (
  bucket_id = 'post-media' and split_part(name, '/', 1) = (select auth.uid())::text
  and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}[.](jpg|mp4|mov|webm)$'
);
create policy read_visible_media on storage.objects for select to authenticated using (
  bucket_id = 'post-media' and (
    split_part(name, '/', 1) = (select auth.uid())::text
    or exists (select from public.posts where media = objects.name)
  )
);
create policy remove_unused_media on storage.objects for delete to authenticated using (
  bucket_id = 'post-media' and split_part(name, '/', 1) = (select auth.uid())::text
  and not exists (select from public.posts where media = objects.name)
);

-- One consistent read under the caller's RLS policies. Window the most
-- frequently growing lists. Public profile rows support local board filters.
create function public.read_community()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with feed as (
    select * from public.posts order by created_at desc, id limit 100
  ), inbox as (
    select * from public.messages order by created_at desc, id limit 250
  )
  select jsonb_build_object(
    'people', array(select to_jsonb(a) from public.athletes a order by a.name, a.id),
    'friendships', array(select to_jsonb(f) from public.friendships f),
    'groups', array(select to_jsonb(g) from public.community_groups g order by g.name, g.id),
    'memberships', array(select to_jsonb(m) from public.memberships m),
    'posts', array(select to_jsonb(p) from feed p order by p.created_at desc, p.id),
    'likes', array(select to_jsonb(l) from public.likes l join feed p on p.id = l.post_id),
    'replies', array(select to_jsonb(r) from public.replies r join feed p on p.id = r.post_id order by r.created_at, r.id),
    'messages', array(select to_jsonb(m) from inbox m order by m.created_at, m.id),
    'enrollments', array(select to_jsonb(e) from public.enrollments e)
  );
$$;
revoke all on function public.read_community() from public, anon;
grant execute on function public.read_community() to authenticated;
