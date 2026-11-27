create table public.faction_recovery_codes (
  player uuid primary key references auth.users(id) on delete cascade,
  digest text not null
);

create table public.faction_recovery_attempts (
  bucket text primary key,
  started_at timestamptz not null,
  attempts integer not null
);
create index faction_recovery_attempts_age on public.faction_recovery_attempts (started_at);

alter table public.faction_recovery_codes enable row level security;
alter table public.faction_recovery_attempts enable row level security;
revoke all on public.faction_recovery_codes, public.faction_recovery_attempts from public, anon, authenticated;
grant insert, select, update on public.faction_recovery_codes to service_role;

create function public.faction_recovery_consume(alias_email text, supplied_digest text, source_bucket text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  clock_at timestamptz := statement_timestamp();
  identity_attempts integer;
  source_attempts integer;
  player_id uuid;
begin
  delete from public.faction_recovery_attempts where started_at < clock_at - interval '1 day';
  insert into public.faction_recovery_attempts as old (bucket, started_at, attempts)
    values ('source:' || source_bucket, clock_at, 1)
    on conflict (bucket) do update
    set started_at = case when old.started_at < clock_at - interval '15 minutes' then clock_at else old.started_at end,
        attempts = case when old.started_at < clock_at - interval '15 minutes' then 1 else least(old.attempts + 1, 31) end
    returning attempts into source_attempts;
  if source_attempts > 30 then return null; end if;

  insert into public.faction_recovery_attempts as old (bucket, started_at, attempts)
    values ('alias:' || alias_email, clock_at, 1)
    on conflict (bucket) do update
    set started_at = case when old.started_at < clock_at - interval '15 minutes' then clock_at else old.started_at end,
        attempts = case when old.started_at < clock_at - interval '15 minutes' then 1 else least(old.attempts + 1, 7) end
    returning attempts into identity_attempts;
  if identity_attempts > 6 then return null; end if;

  delete from public.faction_recovery_codes c
    using auth.users u
    where u.id = c.player and u.email = alias_email and c.digest = supplied_digest
    returning c.player into player_id;
  return player_id;
end;
$$;

revoke all on function public.faction_recovery_consume(text, text, text) from public, anon, authenticated;
grant execute on function public.faction_recovery_consume(text, text, text) to service_role;
