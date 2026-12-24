-- No rows are created by signup. A demo account is never implicitly imported.
create table public.athlete_snapshots (
  athlete_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 16777216
  ),
  revision bigint not null check (revision > 0),
  updated_at timestamptz not null default now()
);

alter table public.athlete_snapshots enable row level security;
revoke all on public.athlete_snapshots from public, anon, authenticated;
grant select on public.athlete_snapshots to authenticated;
create policy own_progress on public.athlete_snapshots for select to authenticated
  using (athlete_id = (select auth.uid()));

-- PostgREST exposes this as POST /rest/v1/rpc/save_snapshot. The caller must
-- prove both the target account and its last read revision. Races fail closed.
create function public.save_snapshot(account_id uuid, snapshot jsonb, expected_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare next_revision bigint;
begin
  if auth.uid() is null or auth.uid() is distinct from account_id then
    raise insufficient_privilege using message = 'Your account changed. Sign in again.';
  end if;

  if expected_revision = 0 then
    insert into public.athlete_snapshots (athlete_id, payload, revision)
    values (account_id, snapshot, 1)
    on conflict (athlete_id) do nothing
    returning revision into next_revision;
  else
    update public.athlete_snapshots
    set payload = snapshot, revision = revision + 1, updated_at = now()
    where athlete_id = account_id and revision = expected_revision
    returning revision into next_revision;
  end if;

  if next_revision is null then
    raise sqlstate 'PT409' using message = 'This account changed on another device. Reload before saving.';
  end if;
  return next_revision;
end;
$$;
revoke all on function public.save_snapshot(uuid, jsonb, bigint) from public, anon;
grant execute on function public.save_snapshot(uuid, jsonb, bigint) to authenticated;
