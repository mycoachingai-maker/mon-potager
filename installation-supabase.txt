-- Mon Potager — installation complète (00 à 06 réunis). Coller tout dans SQL Editor puis Run.

-- ═══ 00-schema.sql ═══

create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  email           text,
  nom             text,
  plan            text not null default 'free' check (plan in ('free', 'premium', 'family')),
  plan_expires_at timestamptz
);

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

create table if not exists public.garden_plans (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  objects    jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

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

insert into public.profiles (id, email, nom)
select u.id, u.email, coalesce(u.raw_user_meta_data ->> 'nom', split_part(u.email, '@', 1))
from auth.users u
on conflict (id) do nothing;

-- ═══ 01-admin.sql ═══

alter table public.profiles add column if not exists is_admin   boolean     not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

create or replace function public.proteger_is_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or auth.role() = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.is_admin := false;
  elsif new.is_admin is distinct from old.is_admin then
    raise exception 'Modification de is_admin non autorisée';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_proteger_is_admin on public.profiles;
create trigger trg_proteger_is_admin
  before insert or update on public.profiles
  for each row execute function public.proteger_is_admin();

alter table public.profiles     enable row level security;
alter table public.plants       enable row level security;
alter table public.seeds        enable row level security;
alter table public.garden_plans enable row level security;

drop policy if exists "admin_tout_profiles" on public.profiles;
create policy "admin_tout_profiles" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_tout_plants" on public.plants;
create policy "admin_tout_plants" on public.plants
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_tout_seeds" on public.seeds;
create policy "admin_tout_seeds" on public.seeds
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_tout_garden_plans" on public.garden_plans;
create policy "admin_tout_garden_plans" on public.garden_plans
  for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- ═══ 02-securite-abonnements.sql ═══

create or replace function public.proteger_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or auth.role() = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.plan := 'free';
    new.plan_expires_at := null;
  elsif (new.plan is distinct from old.plan and coalesce(new.plan, 'free') <> 'free')
     or (new.plan_expires_at is distinct from old.plan_expires_at and coalesce(new.plan, 'free') <> 'free') then
    raise exception 'Changement d''abonnement non autorisé depuis le site';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_proteger_plan on public.profiles;
create trigger trg_proteger_plan
  before insert or update on public.profiles
  for each row execute function public.proteger_plan();

-- ═══ 03-compte-utilisateur.sql ═══

create or replace function public.supprimer_mon_compte()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Non connecté';
  end if;
  delete from public.plants       where user_id = uid;
  delete from public.seeds        where user_id = uid;
  delete from public.garden_plans where user_id = uid;
  delete from public.profiles     where id = uid;
  delete from auth.users          where id = uid;
end;
$$;

revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;

-- ═══ 04-configuration-potager.sql ═══
alter table public.profiles add column if not exists garden_config jsonb;

-- ═══ 05-stripe.sql ═══

alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists stripe_subscription_id text;
create index if not exists profiles_stripe_customer_idx on public.profiles (stripe_customer_id);

create or replace function public.proteger_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or auth.role() = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.plan := 'free';
    new.plan_expires_at := null;
    new.stripe_customer_id := null;
    new.stripe_subscription_id := null;
  else
    if (new.plan is distinct from old.plan and coalesce(new.plan, 'free') <> 'free')
       or (new.plan_expires_at is distinct from old.plan_expires_at and coalesce(new.plan, 'free') <> 'free') then
      raise exception 'Changement d''abonnement non autorisé depuis le site';
    end if;
    if new.stripe_customer_id is distinct from old.stripe_customer_id
       or new.stripe_subscription_id is distinct from old.stripe_subscription_id then
      raise exception 'Identifiants Stripe non modifiables depuis le site';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_proteger_plan on public.profiles;
create trigger trg_proteger_plan
  before insert or update on public.profiles
  for each row execute function public.proteger_plan();


-- ═══ 06-connexions.sql ═══
-- ════════════════════════════════════════════════════════════════
-- Mon Potager — connexions simultanées (comme Netflix)
--   • plan Famille : 4 appareils connectés en même temps
--   • plans Débutant et Passionné : 1 appareil à la fois
-- À exécuter après 05-stripe.sql. Le script peut être relancé sans risque.
-- ════════════════════════════════════════════════════════════════

-- Un appareil = un navigateur. Il reste « connecté » tant qu'il donne
-- signe de vie (l'application le fait chaque minute) ; au bout de
-- 3 minutes sans nouvelles, sa place se libère.
create table if not exists public.connexions (
  user_id     uuid not null references auth.users (id) on delete cascade,
  appareil_id text not null,
  appareil    text,
  created_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  primary key (user_id, appareil_id)
);

alter table public.connexions enable row level security;
-- Lecture de ses propres appareils ; toute écriture passe par les fonctions ci-dessous
drop policy if exists "mes_connexions" on public.connexions;
create policy "mes_connexions" on public.connexions for select to authenticated using (user_id = auth.uid());
grant select on public.connexions to authenticated;

-- Nombre d'appareils autorisés selon le plan (lu en base : impossible à falsifier)
create or replace function public.limite_connexions(uid uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select case when p.plan = 'family' then 4 else 1 end
                   from public.profiles p where p.id = uid), 1);
$$;

-- Ouvre (ou maintient) la connexion de cet appareil.
-- p_forcer = true : libère la place des appareils les plus anciens.
create or replace function public.ouvrir_connexion(p_appareil_id text, p_appareil text default null, p_forcer boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  lim integer;
  nb  integer;
begin
  if uid is null then raise exception 'Non connecté'; end if;
  if coalesce(p_appareil_id, '') = '' then raise exception 'Appareil inconnu'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));

  delete from public.connexions where user_id = uid and last_seen < now() - interval '3 minutes';
  lim := public.limite_connexions(uid);

  if exists (select 1 from public.connexions where user_id = uid and appareil_id = p_appareil_id) then
    update public.connexions set last_seen = now(), appareil = coalesce(p_appareil, appareil)
      where user_id = uid and appareil_id = p_appareil_id;
    -- Plan réduit (ex. Famille → Passionné) : on ne garde que les plus récents
    delete from public.connexions c where c.user_id = uid and c.appareil_id <> p_appareil_id
      and c.appareil_id not in (select appareil_id from public.connexions where user_id = uid and appareil_id <> p_appareil_id
                                order by last_seen desc limit greatest(lim - 1, 0));
    return jsonb_build_object('ok', true, 'limite', lim);
  end if;

  select count(*) into nb from public.connexions where user_id = uid;
  if nb >= lim then
    if not p_forcer then
      return jsonb_build_object('ok', false, 'limite', lim, 'appareils',
        (select jsonb_agg(jsonb_build_object('appareil', appareil, 'last_seen', last_seen) order by last_seen desc)
           from public.connexions where user_id = uid));
    end if;
    delete from public.connexions where user_id = uid and appareil_id in
      (select appareil_id from public.connexions where user_id = uid order by last_seen asc limit nb - lim + 1);
  end if;

  insert into public.connexions (user_id, appareil_id, appareil) values (uid, p_appareil_id, p_appareil);
  return jsonb_build_object('ok', true, 'limite', lim);
end;
$$;

-- Ferme la connexion de cet appareil (déconnexion, fermeture de l'onglet)
create or replace function public.fermer_connexion(p_appareil_id text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.connexions where user_id = auth.uid() and appareil_id = p_appareil_id;
$$;

-- Déconnecte tous les autres appareils
create or replace function public.fermer_autres_connexions(p_appareil_id text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.connexions where user_id = auth.uid() and appareil_id <> p_appareil_id;
$$;

revoke all on function public.limite_connexions(uuid) from public, anon;
revoke all on function public.ouvrir_connexion(text, text, boolean) from public, anon;
revoke all on function public.fermer_connexion(text) from public, anon;
revoke all on function public.fermer_autres_connexions(text) from public, anon;
grant execute on function public.limite_connexions(uuid) to authenticated;
grant execute on function public.ouvrir_connexion(text, text, boolean) to authenticated;
grant execute on function public.fermer_connexion(text) to authenticated;
grant execute on function public.fermer_autres_connexions(text) to authenticated;

-- Désigner l'administrateur
update public.profiles set is_admin = true where email = 'mycoaching.ai@gmail.com';
