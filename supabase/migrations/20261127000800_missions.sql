create table public.mission_definitions (
  id text primary key check (id in ('play', 'win')),
  title text not null,
  goal integer not null check (goal > 0),
  reward_coins integer not null default 0 check (reward_coins >= 0),
  reward_boosters integer not null default 0 check (reward_boosters >= 0)
);

insert into public.mission_definitions (id, title, goal, reward_coins, reward_boosters)
values ('play', 'Jouer 3 parties', 3, 0, 1), ('win', 'Gagner 2 parties', 2, 5, 0);

create table public.player_missions (
  player_id uuid not null references public.profiles on delete cascade,
  mission_id text not null references public.mission_definitions,
  progress integer not null check (progress > 0),
  completed_at timestamptz,
  rewarded_at timestamptz,
  primary key (player_id, mission_id)
);

alter table public.mission_definitions enable row level security;
alter table public.player_missions enable row level security;
revoke all on public.mission_definitions, public.player_missions from public, anon, authenticated, service_role;
grant select on public.mission_definitions, public.player_missions to authenticated, service_role;
grant insert, update on public.player_missions to service_role;
create policy mission_definitions_read on public.mission_definitions for select to authenticated using (true);
create policy player_missions_owner_read on public.player_missions for select to authenticated using (player_id = (select auth.uid()));

create or replace function public.faction_match(actor uuid, match_id uuid, expected integer, next_state jsonb)
returns boolean language plpgsql set search_path = '' as $$
declare
  m public.matches;
  victor uuid;
  winning_line jsonb;
  reward integer := 5;
  day_utc date := (clock_timestamp() at time zone 'UTC')::date;
  finished boolean := next_state->>'phase' = 'done';
  closed_at timestamptz;
begin
  select * into m from public.matches x where x.id = match_id and actor in (x.p0, x.p1) for update;
  if not found or m.ended_at is not null or m.version <> expected then return false; end if;
  closed_at := case when finished then clock_timestamp() end;
  update public.matches x set state = next_state, version = expected + 1, ended_at = closed_at where x.id = m.id;
  if finished then
    victor := case next_state->>'winner' when '0' then m.p0 when '1' then m.p1 end;
    if victor is not null and next_state->>'reason' is distinct from 'Abandon' then
      winning_line := next_state->'players'->(next_state->>'winner')::integer->'line';
      if jsonb_array_length(winning_line) = 3 and not (winning_line @> '[{"dead": true}]'::jsonb) then
        reward := reward + 5;
      end if;
    end if;
    perform 1 from public.profiles where id in (m.p0, m.p1) order by id for update;
    with advanced as (
      insert into public.player_missions as pm (player_id, mission_id, progress, completed_at, rewarded_at)
      select p.id, d.id, 1, case when d.goal = 1 then closed_at end, case when d.goal = 1 then closed_at end
      from (values (m.p0), (m.p1)) p(id)
      cross join public.mission_definitions d
      where m.mode in ('combat', 'private')
        and next_state->'duelHistory'->0 is not null
        and (d.id = 'play' or p.id = victor)
      on conflict (player_id, mission_id) do update
        set progress = pm.progress + 1,
            completed_at = case when pm.progress + 1 = (select goal from public.mission_definitions where id = pm.mission_id) then closed_at end,
            rewarded_at = case when pm.progress + 1 = (select goal from public.mission_definitions where id = pm.mission_id) then closed_at end
        where pm.completed_at is null
      returning player_id, mission_id, rewarded_at
    ), credits as (
      select a.player_id, sum(d.reward_coins) as coins, sum(d.reward_boosters) as boosters
      from advanced a join public.mission_definitions d on d.id = a.mission_id
      where a.rewarded_at is not null
      group by a.player_id
    )
    update public.profiles p set wins = p.wins + case when p.id = victor then 1 else 0 end,
      coins = p.coins + case when p.id = victor then reward else 0 end
        + coalesce((select c.coins from credits c where c.player_id = p.id), 0),
      boosters = p.boosters + case when p.daily_reward is distinct from day_utc then 1 else 0 end
        + coalesce((select c.boosters from credits c where c.player_id = p.id), 0),
      daily_reward = day_utc where p.id in (m.p0, m.p1);
  end if;
  update public.game_updates u set version = expected + 1 where u.match_id = m.id;
  return true;
end;
$$;
