create table public.card_proposals (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 70),
  faction text not null check (faction in ('B', 'R', 'V')),
  type text not null check (type in ('Héros', 'Action', 'Objet', 'Familier', 'Sortilège', 'Théurgie')),
  slot text constraint card_proposals_slot_valid check (slot is null or (type = 'Objet' and slot in ('Arme', 'Armure', 'Bijou'))),
  rarity text not null check (
    (type = 'Héros' and rarity in ('base', 'ultra'))
    or (type <> 'Héros' and rarity in ('base', 'common', 'rare', 'signature'))
  ),
  races text[] not null default '{}' check (
    cardinality(races) <= 5 and races <@ array['Humain', 'Sylvain', 'Esprit', 'Jaguar', 'Serpentin']
  ),
  classes text[] not null default '{}' check (
    cardinality(classes) <= 4 and classes <@ array['Mage', 'Combattant', 'Maraudeur', 'Prêtre']
  ),
  amin smallint check (amin between 0 and 99),
  amax smallint check (amax between amin and 99),
  def smallint check (def between 0 and 99),
  spi smallint check (spi between 0 and 99),
  hp smallint check (hp between 1 and 99),
  effect text not null check (char_length(btrim(effect)) between 1 and 2000),
  flavor text not null default '' check (char_length(flavor) <= 500),
  image_path text unique check (
    split_part(image_path, '/', 1) = author_id::text
    and image_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png)$'
  ),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'refused', 'to_revise')),
  admin_comment text check (char_length(admin_comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (type = 'Héros' and cardinality(races) > 0 and cardinality(classes) > 0
      and amin is not null and amax is not null and def is not null and spi is not null and hp is not null)
    or (type <> 'Héros' and amin is null and amax is null and def is null and spi is null and hp is null)
  )
);
create index card_proposals_author_created on public.card_proposals (author_id, created_at desc);
create index card_proposals_created on public.card_proposals (created_at desc);

alter table public.card_proposals enable row level security;
revoke all on public.card_proposals from public, anon, authenticated;
grant select on public.card_proposals to authenticated;
grant insert (name, faction, type, slot, rarity, races, classes, amin, amax, def, spi, hp, effect, flavor, image_path)
  on public.card_proposals to authenticated;
grant select, update (status, admin_comment, updated_at) on public.card_proposals to service_role;
create policy "Read own card proposals" on public.card_proposals for select to authenticated
  using (author_id = (select auth.uid()));
create policy "Submit own card proposals" on public.card_proposals for insert to authenticated
  with check (author_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-proposals', 'card-proposals', false, 2097152, array['image/webp', 'image/jpeg', 'image/png']);

create policy "Read own proposal art" on storage.objects for select to authenticated
  using (bucket_id = 'card-proposals' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Upload own proposal art" on storage.objects for insert to authenticated
  with check (bucket_id = 'card-proposals' and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png)$');
create policy "Remove unsubmitted proposal art" on storage.objects for delete to authenticated
  using (bucket_id = 'card-proposals' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.card_proposals where image_path = storage.objects.name));

create table public.card_proposal_admin_attempts (
  bucket text primary key,
  started_at timestamptz not null,
  attempts integer not null
);
alter table public.card_proposal_admin_attempts enable row level security;
revoke all on public.card_proposal_admin_attempts from public, anon, authenticated;

create function public.card_proposal_admin_throttle(source text) returns boolean
language plpgsql set search_path = '' as $$
declare
  started timestamptz := statement_timestamp();
  global_count integer;
  source_count integer;
begin
  delete from public.card_proposal_admin_attempts where started_at < started - interval '1 hour';
  insert into public.card_proposal_admin_attempts as old values ('source:' || source, started, 1)
    on conflict (bucket) do update set attempts = least(old.attempts + 1, 7)
    returning attempts into source_count;
  if source_count > 6 then return false; end if;
  insert into public.card_proposal_admin_attempts as old values ('global', started, 1)
    on conflict (bucket) do update set attempts = least(old.attempts + 1, 101)
    returning attempts into global_count;
  return global_count <= 100;
end;
$$;
grant select, insert, update, delete on public.card_proposal_admin_attempts to service_role;
revoke all on function public.card_proposal_admin_throttle(text) from public, anon, authenticated;
grant execute on function public.card_proposal_admin_throttle(text) to service_role;
