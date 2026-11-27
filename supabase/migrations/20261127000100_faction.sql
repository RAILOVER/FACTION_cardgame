create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 24),
  collection jsonb not null,
  decks jsonb not null,
  wins integer not null default 0 check (wins >= 0),
  coins integer not null default 0 check (coins >= 0),
  boosters integer not null default 0 check (boosters >= 0),
  daily_reward date,
  collection_rev integer not null default 0
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  p0 uuid not null references public.profiles on delete cascade,
  p1 uuid not null references public.profiles on delete cascade,
  mode text not null check (mode in ('private', 'combat')),
  deck0 jsonb not null,
  deck1 jsonb not null,
  state jsonb,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (p0 <> p1)
);
create index matches_p0 on public.matches (p0, created_at desc);
create index matches_p1 on public.matches (p1, created_at desc);
create index profiles_rank on public.profiles (wins desc, pseudo, id);

create table public.lobbies (
  code text primary key,
  host uuid not null unique references public.profiles on delete cascade,
  deck jsonb not null,
  until_at timestamptz not null default (now() + interval '30 minutes')
);
create table public.combat_queue (
  player uuid primary key references public.profiles on delete cascade,
  deck jsonb not null,
  joined_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create table public.game_updates (
  match_id uuid not null references public.matches on delete cascade,
  player uuid not null references public.profiles on delete cascade,
  version integer not null,
  acknowledged boolean not null default false,
  primary key (match_id, player)
);
create table public.booster_receipts (
  player uuid not null references public.profiles on delete cascade,
  request_id uuid not null,
  card text not null,
  primary key (player, request_id)
);

alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.lobbies enable row level security;
alter table public.combat_queue enable row level security;
alter table public.game_updates enable row level security;
alter table public.booster_receipts enable row level security;
revoke all on public.profiles, public.matches, public.lobbies, public.combat_queue, public.game_updates, public.booster_receipts from anon, authenticated;
grant select on public.game_updates to authenticated;
grant select, insert, update, delete on public.profiles, public.matches, public.lobbies, public.combat_queue, public.game_updates, public.booster_receipts to service_role;
create policy "Read own match notifications" on public.game_updates for select to authenticated using ((select auth.uid()) = player);
alter publication supabase_realtime add table public.game_updates;

create function public.faction_lobby(actor uuid, action text, payload jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  m public.matches;
  q public.combat_queue;
  l public.lobbies;
  new_code text;
begin
  perform pg_advisory_xact_lock(293481);
  delete from public.combat_queue where seen_at < now() - interval '60 seconds';
  delete from public.lobbies where until_at < now();

  if action = 'ack' then
    update public.game_updates u set acknowledged = true
      from public.matches x where x.id = u.match_id and x.id = (payload->>'id')::uuid
        and u.player = actor and x.ended_at is not null;
    return '{}'::jsonb;
  end if;

  select * into m from public.matches
    where ended_at is null and actor in (p0, p1)
    order by created_at desc limit 1;
  if found then return jsonb_build_object('match', m.id); end if;

  if action = 'status' then
    select x.* into m from public.game_updates u
      join public.matches x on x.id = u.match_id
      where u.player = actor and not u.acknowledged and x.ended_at is not null
      order by x.ended_at desc limit 1;
    if found then return jsonb_build_object('match', m.id); end if;
    update public.combat_queue set seen_at = now() where player = actor;
    select * into l from public.lobbies where host = actor;
    return jsonb_build_object('queued', exists(select 1 from public.combat_queue where player = actor), 'code', l.code);
  elsif action = 'leave' then
    delete from public.combat_queue where player = actor;
    delete from public.lobbies where host = actor;
    return '{}'::jsonb;
  elsif action = 'create' then
    delete from public.combat_queue where player = actor;
    delete from public.lobbies where host = actor;
    loop
      new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      insert into public.lobbies(code, host, deck) values(new_code, actor, payload->'deck')
        on conflict (code) do nothing;
      if found then return jsonb_build_object('code', new_code); end if;
    end loop;
  elsif action = 'join' then
    select * into l from public.lobbies where code = payload->>'code' and host <> actor;
    if not found then return jsonb_build_object('error', 'Code introuvable ou expiré.'); end if;
    delete from public.lobbies where host in (actor, l.host);
    delete from public.combat_queue where player in (actor, l.host);
    insert into public.matches(p0,p1,mode,deck0,deck1)
      values(l.host,actor,'private',l.deck,payload->'deck') returning * into m;
  elsif action = 'queue' then
    delete from public.lobbies where host = actor;
    select * into q from public.combat_queue where player <> actor order by joined_at, player limit 1;
    if not found then
      insert into public.combat_queue(player,deck) values(actor, payload->'deck')
        on conflict (player) do update set deck = excluded.deck, seen_at = now();
      return jsonb_build_object('queued', true);
    end if;
    delete from public.combat_queue where player in (actor, q.player);
    insert into public.matches(p0,p1,mode,deck0,deck1)
      values(q.player,actor,'combat',q.deck,payload->'deck') returning * into m;
  else
    return jsonb_build_object('error', 'Action de salon inconnue.');
  end if;
  insert into public.game_updates(match_id, player, version) values (m.id, m.p0, 0), (m.id, m.p1, 0);
  return jsonb_build_object('match', m.id);
end;
$$;

create function public.faction_match(actor uuid, match_id uuid, expected integer, next_state jsonb)
returns boolean language plpgsql set search_path = '' as $$
declare
  m public.matches;
  victor uuid;
  day_utc date := (clock_timestamp() at time zone 'UTC')::date;
  finished boolean := next_state->>'phase' = 'done';
begin
  select * into m from public.matches x where x.id = match_id and actor in (x.p0, x.p1) for update;
  if not found or m.ended_at is not null or m.version <> expected then return false; end if;
  update public.matches x set state = next_state, version = expected + 1,
    ended_at = case when finished then clock_timestamp() end where x.id = m.id;
  if finished then
    victor := case next_state->>'winner' when '0' then m.p0 when '1' then m.p1 end;
    perform 1 from public.profiles where id in (m.p0, m.p1) order by id for update;
    update public.profiles set wins = wins + case when id = victor then 1 else 0 end,
      coins = coins + case when id = victor then 5 else 0 end,
      boosters = boosters + case when daily_reward is distinct from day_utc then 1 else 0 end,
      daily_reward = day_utc where id in (m.p0, m.p1);
  end if;
  update public.game_updates u set version = expected + 1 where u.match_id = m.id;
  return true;
end;
$$;

create function public.faction_booster(actor uuid, operation uuid, expected integer, card_id text, buy boolean)
returns jsonb language plpgsql set search_path = '' as $$
declare
  p public.profiles;
  receipt text;
begin
  select * into p from public.profiles where id = actor for update;
  if not found then return jsonb_build_object('error', 'Profil introuvable.'); end if;
  select card into receipt from public.booster_receipts where player = actor and request_id = operation;
  if found then return jsonb_build_object('card', receipt); end if;
  if p.collection_rev <> expected then return jsonb_build_object('retry', true); end if;
  if buy and p.coins < 20 then return jsonb_build_object('error', 'Il faut 20 pièces.'); end if;
  if not buy and p.boosters < 1 then return jsonb_build_object('error', 'Aucun booster gratuit disponible.'); end if;
  update public.profiles set
    coins = coins - case when buy then 20 else 0 end,
    boosters = boosters - case when buy then 0 else 1 end,
    collection_rev = collection_rev + 1,
    collection = jsonb_set(collection, array[card_id], to_jsonb(coalesce((collection->>card_id)::integer, 0) + 1))
  where id = actor;
  insert into public.booster_receipts values(actor, operation, card_id);
  return jsonb_build_object('card', card_id);
end;
$$;

revoke execute on function public.faction_lobby(uuid, text, jsonb),
  public.faction_match(uuid, uuid, integer, jsonb),
  public.faction_booster(uuid, uuid, integer, text, boolean) from public, anon, authenticated;
grant execute on function public.faction_lobby(uuid, text, jsonb),
  public.faction_match(uuid, uuid, integer, jsonb),
  public.faction_booster(uuid, uuid, integer, text, boolean) to service_role;
