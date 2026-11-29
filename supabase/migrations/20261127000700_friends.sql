create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.profiles on delete cascade,
  addressee uuid not null references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  check (requester <> addressee)
);
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_requester on public.friendships (requester);
create index friendships_addressee on public.friendships (addressee);

create table public.friend_presence (
  player uuid primary key references public.profiles on delete cascade,
  last_seen timestamptz not null
);

create table public.friend_invites (
  id uuid primary key default gen_random_uuid(),
  friendship uuid not null references public.friendships on delete cascade,
  sender uuid not null references public.profiles on delete cascade,
  recipient uuid not null references public.profiles on delete cascade,
  lobby_code text not null references public.lobbies on delete cascade,
  unique (sender, recipient),
  check (sender <> recipient)
);
create index friend_invites_recipient on public.friend_invites (recipient);
create index friend_invites_lobby on public.friend_invites (lobby_code);

alter table public.friendships enable row level security;
alter table public.friend_presence enable row level security;
alter table public.friend_invites enable row level security;
revoke all on public.friendships, public.friend_presence, public.friend_invites from anon, authenticated;
grant select on public.friendships to authenticated;
grant select, insert, update, delete on public.friendships, public.friend_presence, public.friend_invites to service_role;
create policy "Read own friendships" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));

create function public.faction_friends(actor uuid, action text, target uuid, term text, deck jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  friendship_id uuid;
  room public.lobbies;
  invitation public.friend_invites;
  result jsonb;
begin
  if action in ('list', 'heartbeat') then
    insert into public.friend_presence(player, last_seen) values(actor, now())
      on conflict (player) do update set last_seen = excluded.last_seen
      where public.friend_presence.last_seen < now() - interval '15 seconds';
    if action = 'heartbeat' then return '{}'::jsonb; end if;
    return jsonb_build_object(
      'friends', coalesce((
        select jsonb_agg(jsonb_build_object('id', f.id, 'player', p.id, 'pseudo', p.pseudo, 'avatar', p.avatar_url,
          'status', f.status, 'incoming', f.addressee = actor,
          'online', coalesce(f.status = 'accepted' and s.last_seen > now() - interval '90 seconds', false))
          order by p.pseudo, p.id)
        from public.friendships f
        join public.profiles p on p.id = case when f.requester = actor then f.addressee else f.requester end
        left join public.friend_presence s on s.player = p.id and f.status = 'accepted'
        where (f.requester = actor or f.addressee = actor)
          and (f.status <> 'declined' or f.requester = actor)
      ), '[]'::jsonb),
      'invites', coalesce((
        select jsonb_agg(jsonb_build_object('id', i.id, 'pseudo', p.pseudo) order by p.pseudo, i.id)
        from public.friend_invites i
        join public.profiles p on p.id = i.sender
        join public.lobbies l on l.code = i.lobby_code and l.until_at > now()
        where i.recipient = actor
      ), '[]'::jsonb)
    );
  elsif action = 'search' then
    return jsonb_build_object('players', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'avatar', p.avatar_url) order by p.id)
      from (select id, pseudo, avatar_url from public.profiles where lower(pseudo) = lower(term) and id <> actor order by id limit 10) p
    ), '[]'::jsonb));
  elsif action = 'request' then
    insert into public.friendships(requester, addressee)
      select actor, id from public.profiles where id = target and id <> actor on conflict do nothing;
  elsif action in ('accept', 'decline') then
    update public.friendships set status = case when action = 'accept' then 'accepted' else 'declined' end
      where id = target and addressee = actor and status = 'pending';
  elsif action = 'remove' then
    delete from public.friendships where id = target and actor in (requester, addressee);
  elsif action = 'dismissInvite' then
    delete from public.friend_invites where id = target and recipient = actor;
  elsif action = 'invite' then
    perform pg_advisory_xact_lock(293481);
    select f.id into friendship_id from public.friendships f where f.id = target
      and f.status = 'accepted' and actor in (f.requester, f.addressee) for update;
    if not found then return jsonb_build_object('error', 'Cette personne ne fait pas partie de vos amis.'); end if;
    if exists (select 1 from public.matches where ended_at is null and actor in (p0, p1)) then
      return jsonb_build_object('error', 'Terminez votre partie avant d’envoyer une invitation.');
    end if;
    select * into room from public.lobbies where host = actor and until_at > now();
    if not found then
      result := public.faction_lobby(actor, 'create', jsonb_build_object('deck', deck));
      select * into room from public.lobbies where code = result->>'code';
      if not found then return jsonb_build_object('error', 'Impossible d’ouvrir le salon.'); end if;
    end if;
    insert into public.friend_invites(friendship, sender, recipient, lobby_code)
      select f.id, actor, case when f.requester = actor then f.addressee else f.requester end, room.code
      from public.friendships f where f.id = friendship_id
      on conflict (sender, recipient) do update set lobby_code = excluded.lobby_code, friendship = excluded.friendship;
    return jsonb_build_object('code', room.code);
  elsif action = 'joinInvite' then
    perform pg_advisory_xact_lock(293481);
    select i.* into invitation from public.friend_invites i
      join public.friendships f on f.id = i.friendship and f.status = 'accepted'
      join public.lobbies l on l.code = i.lobby_code and l.host = i.sender and l.until_at > now()
      where i.id = target and i.recipient = actor for update of f, i;
    if not found then return jsonb_build_object('error', 'Cette invitation a expiré.'); end if;
    if exists (select 1 from public.matches where ended_at is null and (actor in (p0, p1) or invitation.sender in (p0, p1))) then
      return jsonb_build_object('error', 'Un des deux joueurs est déjà en partie.');
    end if;
    return public.faction_lobby(actor, 'join', jsonb_build_object('deck', deck, 'code', invitation.lobby_code));
  else
    return jsonb_build_object('error', 'Action sociale inconnue.');
  end if;
  if not found then return jsonb_build_object('error', 'Cette action n’est plus disponible.'); end if;
  return '{}'::jsonb;
end;
$$;

revoke all on function public.faction_friends(uuid, text, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.faction_friends(uuid, text, uuid, text, jsonb) to service_role;
