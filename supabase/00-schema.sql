-- ════════════════════════════════════════════════════════════════
-- Mon Potager — création de la base (nouveau projet Supabase)
-- À exécuter EN PREMIER : SQL Editor → New query → coller → Run.
-- Puis exécuter dans l'ordre 01, 02, 03, 04, 05.
-- Le script peut être relancé sans risque.
-- ════════════════════════════════════════════════════════════════

-- 1. Profils (un par compte)
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  email           text,
  nom             text,
  plan            text not null default 'free' check (plan in ('free', 'premium', 'family')),
  plan_expires_at timestamptz
);

-- 2. Plantations
create table if not exists public.plants (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  name       text not null,
  variety    text,
  date       date,
  status     text,
  fav        boolean not null default false,
  last_water integer not null default 0,
  emoji      text,
  color      text,
  primary key (user_id, id)
);

-- 3. Stock de graines
create table if not exists public.seeds (
  user_id  uuid not null references auth.users (id) on delete cascade,
  id       text not null,
  name     text not null,
  emoji    text,
  variety  text,
  qty      numeric,
  unit     text default 'g',
  added    date,
  expires  date,
  primary key (user_id, id)
);

-- 4. Plan du potager (un par compte)
create table if not exists public.garden_plans (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  objects    jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Si les tables existaient déjà (ancien script), on ajoute les colonnes manquantes
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists nom text;
alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists plan_expires_at timestamptz;
alter table public.plants add column if not exists variety text;
alter table public.plants add column if not exists date date;
alter table public.plants add column if not exists status text;
alter table public.plants add column if not exists fav boolean not null default false;
alter table public.plants add column if not exists last_water integer not null default 0;
alter table public.plants add column if not exists emoji text;
alter table public.plants add column if not exists color text;
alter table public.seeds add column if not exists emoji text;
alter table public.seeds add column if not exists variety text;
alter table public.seeds add column if not exists qty numeric;
alter table public.seeds add column if not exists unit text default 'g';
alter table public.seeds add column if not exists added date;
alter table public.seeds add column if not exists expires date;
alter table public.garden_plans add column if not exists objects jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists updated_at timestamptz not null default now();

-- 5. Création automatique du profil à l'inscription
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, nom)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nom', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_creer_profil on auth.users;
create trigger trg_creer_profil
  after insert on auth.users
  for each row execute function public.creer_profil();

-- Garde l'e-mail du profil à jour quand l'utilisateur change d'adresse
create or replace function public.maj_email_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists trg_maj_email_profil on auth.users;
create trigger trg_maj_email_profil
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.maj_email_profil();

-- 6. Sécurité : chacun ne voit et ne modifie que ses propres données
alter table public.profiles     enable row level security;
alter table public.plants       enable row level security;
alter table public.seeds        enable row level security;
alter table public.garden_plans enable row level security;

drop policy if exists "profil_lecture"  on public.profiles;
drop policy if exists "profil_creation" on public.profiles;
drop policy if exists "profil_modif"    on public.profiles;
create policy "profil_lecture"  on public.profiles for select to authenticated using (id = auth.uid());
create policy "profil_creation" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profil_modif"    on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "mes_plants" on public.plants;
create policy "mes_plants" on public.plants for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "mes_seeds" on public.seeds;
create policy "mes_seeds" on public.seeds for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "mon_plan" on public.garden_plans;
create policy "mon_plan" on public.garden_plans for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 7. Profils des comptes déjà créés avant ce script
insert into public.profiles (id, email, nom)
select u.id, u.email, coalesce(u.raw_user_meta_data ->> 'nom', split_part(u.email, '@', 1))
from auth.users u
on conflict (id) do nothing;
