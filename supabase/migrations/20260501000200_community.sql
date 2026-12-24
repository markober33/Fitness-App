-- This is a separate, deliberately narrow publication surface. No joins
-- from the social API to the private athlete snapshot or auth email address.
create table public.athletes (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 48),
  city text not null default '' check (char_length(city) <= 64),
  county text not null default '' check (char_length(county) <= 64),
  state text not null default '' check (char_length(state) <= 64),
  country text not null default '' check (char_length(country) <= 64),
  score integer check (score between 0 and 1000),
  verified boolean not null default false,
  check (not verified or score is not null),
  check (score is not null or (city = '' and county = '' and state = '' and country = ''))
);

create table public.friendships (
  sender uuid not null references public.athletes on delete cascade,
  recipient uuid not null references public.athletes on delete cascade,
  accepted boolean not null default false,
  primary key (sender, recipient),
  check (sender <> recipient)
);
create unique index one_relationship on public.friendships
  (least(sender, recipient), greatest(sender, recipient));
create index friends_received on public.friendships(recipient, sender);

create table public.community_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 64),
  owner_id uuid not null references public.athletes on delete cascade,
  private boolean not null
);
create index groups_owned on public.community_groups(owner_id);

create table public.memberships (
  group_id uuid not null references public.community_groups on delete cascade,
  user_id uuid not null references public.athletes on delete cascade,
  approved boolean not null default false,
  primary key (group_id, user_id)
);
create index groups_joined on public.memberships(user_id, group_id);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.athletes on delete cascade,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  audience text not null check (audience in ('public', 'friends', 'group')),
  group_id uuid references public.community_groups on delete cascade,
  body text not null check (char_length(body) <= 1000 and char_length(btrim(body)) > 0),
  attachment jsonb check (
    jsonb_typeof(attachment) = 'object' and attachment ?& array['kind', 'data']
    and attachment->>'kind' in ('routine', 'recipe', 'activity', 'achievement')
    and octet_length(attachment::text) <= 32768
  ),
  media text unique,
  video boolean not null default false,
  check ((audience = 'group') = (group_id is not null)),
  check (not video or media is not null),
  check (media is null or (
    split_part(media, '/', 1) = author_id::text
    and media ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}[.](jpg|mp4|mov|webm)$'
    and video = (media !~ '[.]jpg$')
  ))
);
create index recent_posts on public.posts(created_at desc, id);
create index posts_by_author on public.posts(author_id);
create index group_posts on public.posts(group_id);

create table public.likes (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references public.athletes on delete cascade,
  primary key (post_id, user_id)
);
create index likes_by_user on public.likes(user_id);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  author_id uuid not null references public.athletes on delete cascade,
  body text not null check (char_length(body) <= 1000 and char_length(btrim(body)) > 0),
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create index replies_to_post on public.replies(post_id, created_at);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references public.athletes on delete cascade,
  recipient uuid not null references public.athletes on delete cascade,
  body text not null check (char_length(body) <= 1000 and char_length(btrim(body)) > 0),
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  check (sender <> recipient)
);
create index messages_sent on public.messages(sender, created_at desc);
create index messages_received on public.messages(recipient, created_at desc);

create table public.enrollments (
  user_id uuid not null references public.athletes on delete cascade,
  challenge_id text not null check (challenge_id ~ '^(distance|strength|team)-[0-9]{4}-(0[1-9]|1[0-2])$'),
  team text check (team in ('North', 'South')),
  score integer not null check (score between 0 and 100000),
  primary key (user_id, challenge_id),
  check ((challenge_id like 'team%') = (team is not null))
);
create index challenge_scores on public.enrollments(challenge_id, score desc);

-- Revoke Supabase's default API grants and grant only the columns needed.
-- Clients cannot set verification, backdate posts or change other actors.
revoke all on public.athletes, public.friendships, public.community_groups, public.memberships,
  public.posts, public.likes, public.replies, public.messages, public.enrollments
  from public, anon, authenticated;
grant select on public.athletes, public.friendships, public.community_groups, public.memberships,
  public.posts, public.likes, public.replies, public.messages, public.enrollments to authenticated;
grant insert (id, name, city, county, state, country, score),
  update (id, name, city, county, state, country, score) on public.athletes to authenticated;
grant insert, update (accepted), delete on public.friendships to authenticated;
grant insert on public.community_groups to authenticated;
grant insert, update (approved), delete on public.memberships to authenticated;
grant insert (id, author_id, audience, group_id, body, attachment, media, video),
  delete on public.posts to authenticated;
grant insert, delete on public.likes to authenticated;
grant insert (id, post_id, author_id, body) on public.replies to authenticated;
grant insert (id, sender, recipient, body) on public.messages to authenticated;
grant insert, update, delete on public.enrollments to authenticated;

create function public.invalidate_score() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
  if new.score is distinct from old.score then
    new.verified := false;
    if new.score is null then
      new.city := '';
      new.county := '';
      new.state := '';
      new.country := '';
      delete from public.enrollments where user_id = old.id;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.invalidate_score() from public, anon, authenticated;
create trigger score_changed before update of score on public.athletes
  for each row execute function public.invalidate_score();

alter table public.athletes enable row level security;
alter table public.friendships enable row level security;
alter table public.community_groups enable row level security;
alter table public.memberships enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.replies enable row level security;
alter table public.messages enable row level security;
alter table public.enrollments enable row level security;

create policy discover_athletes on public.athletes for select to authenticated using (true);
create policy publish_profile on public.athletes for insert to authenticated
  with check (id = (select auth.uid()) and not verified);
create policy edit_profile on public.athletes for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy friend_participants on public.friendships for select to authenticated
  using ((select auth.uid()) in (sender, recipient));
create policy request_friend on public.friendships for insert to authenticated
  with check (sender = (select auth.uid()) and not accepted);
create policy accept_friend on public.friendships for update to authenticated
  using (recipient = (select auth.uid())) with check (recipient = (select auth.uid()) and accepted);
create policy disconnect_friend on public.friendships for delete to authenticated
  using ((select auth.uid()) in (sender, recipient));

-- Only group headers are discoverable. Group owners are implicit members.
create policy discover_groups on public.community_groups for select to authenticated using (true);
create policy create_group on public.community_groups for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy see_membership on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or exists (
    select from public.community_groups g where g.id = group_id and g.owner_id = (select auth.uid())
  ));
create policy request_membership on public.memberships for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select from public.community_groups g where g.id = group_id
      and g.owner_id <> (select auth.uid()) and approved = (not g.private)
  ));
create policy approve_membership on public.memberships for update to authenticated
  using (exists (select from public.community_groups g where g.id = group_id and g.owner_id = (select auth.uid())))
  with check (approved);
create policy leave_group on public.memberships for delete to authenticated
  using (user_id = (select auth.uid()) or exists (
    select from public.community_groups g where g.id = group_id and g.owner_id = (select auth.uid())
  ));

create policy visible_posts on public.posts for select to authenticated using (
  author_id = (select auth.uid()) or audience = 'public'
  or (audience = 'friends' and exists (
    select from public.friendships f where f.accepted and
      (f.sender, f.recipient) in ((author_id, (select auth.uid())), ((select auth.uid()), author_id))
  ))
  or (audience = 'group' and (
    exists (select from public.community_groups g where g.id = posts.group_id and (not g.private or g.owner_id = (select auth.uid())))
    or exists (select from public.memberships m where m.group_id = posts.group_id and m.user_id = (select auth.uid()) and m.approved)
  ))
);
-- Keep the insert check out of the Storage visibility policy's dependency
-- graph. This private helper answers only for the caller's own namespace.
create schema if not exists formbrio_private;
revoke all on schema formbrio_private from public, anon;
grant usage on schema formbrio_private to authenticated;
create function formbrio_private.owns_upload(path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(path, '/', 1) = auth.uid()::text and exists (
    select from storage.objects where bucket_id = 'post-media' and name = path
  );
$$;
revoke all on function formbrio_private.owns_upload(text) from public, anon;
grant execute on function formbrio_private.owns_upload(text) to authenticated;

create policy publish_post on public.posts for insert to authenticated with check (
  author_id = (select auth.uid()) and (
    group_id is null
    or exists (select from public.community_groups g where g.id = posts.group_id and g.owner_id = (select auth.uid()))
    or exists (select from public.memberships m where m.group_id = posts.group_id and m.user_id = (select auth.uid()) and m.approved)
  ) and (
    media is null or formbrio_private.owns_upload(media)
  )
);
create policy remove_post on public.posts for delete to authenticated
  using (author_id = (select auth.uid()));

create policy visible_likes on public.likes for select to authenticated
  using (exists (select from public.posts where id = post_id));
create policy react_to_post on public.likes for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select from public.posts where id = post_id));
create policy undo_reaction on public.likes for delete to authenticated
  using (user_id = (select auth.uid()) and exists (select from public.posts where id = post_id));
create policy visible_replies on public.replies for select to authenticated
  using (exists (select from public.posts where id = post_id));
create policy reply_to_post on public.replies for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (select from public.posts where id = post_id));

create policy participants_only on public.messages for select to authenticated
  using ((select auth.uid()) in (sender, recipient));
create policy message_friend on public.messages for insert to authenticated with check (
  sender = (select auth.uid()) and exists (
    select from public.friendships f where f.accepted and
      (f.sender, f.recipient) in ((messages.sender, messages.recipient), (messages.recipient, messages.sender))
  )
);

create policy see_standings on public.enrollments for select to authenticated using (
  exists (select from public.athletes where id = user_id and score is not null)
);
create policy enter_challenge on public.enrollments for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select from public.athletes where id = user_id and score is not null)
);
create policy update_score on public.enrollments for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select from public.athletes where id = user_id and score is not null));
create policy withdraw_entry on public.enrollments for delete to authenticated using (user_id = (select auth.uid()));
