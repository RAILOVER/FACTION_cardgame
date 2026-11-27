create or replace function public.faction_match(actor uuid, match_id uuid, expected integer, next_state jsonb)
returns boolean language plpgsql set search_path = '' as $$
declare
  m public.matches;
  victor uuid;
  winning_line jsonb;
  reward integer := 5;
  day_utc date := (clock_timestamp() at time zone 'UTC')::date;
  finished boolean := next_state->>'phase' = 'done';
begin
  select * into m from public.matches x where x.id = match_id and actor in (x.p0, x.p1) for update;
  if not found or m.ended_at is not null or m.version <> expected then return false; end if;
  update public.matches x set state = next_state, version = expected + 1,
    ended_at = case when finished then clock_timestamp() end where x.id = m.id;
  if finished then
    victor := case next_state->>'winner' when '0' then m.p0 when '1' then m.p1 end;
    if victor is not null and next_state->>'reason' is distinct from 'Abandon' then
      winning_line := next_state->'players'->(next_state->>'winner')::integer->'line';
      if jsonb_array_length(winning_line) = 3 and not (winning_line @> '[{"dead": true}]'::jsonb) then
        reward := reward + 5;
      end if;
    end if;
    perform 1 from public.profiles where id in (m.p0, m.p1) order by id for update;
    update public.profiles set wins = wins + case when id = victor then 1 else 0 end,
      coins = coins + case when id = victor then reward else 0 end,
      boosters = boosters + case when daily_reward is distinct from day_utc then 1 else 0 end,
      daily_reward = day_utc where id in (m.p0, m.p1);
  end if;
  update public.game_updates u set version = expected + 1 where u.match_id = m.id;
  return true;
end;
$$;
