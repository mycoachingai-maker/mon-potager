-- ════════════════════════════════════════════════════════════════
-- Mon Potager — droits administrateur pour le back-office
-- À exécuter une fois dans Supabase : SQL Editor → New query → Run.
-- Le script peut être relancé sans risque.
-- ════════════════════════════════════════════════════════════════

-- 1. Colonnes utiles sur les profils
alter table public.profiles add column if not exists is_admin   boolean     not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- 2. Fonction « suis-je admin ? » (contourne la RLS pour éviter une boucle)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- 3. Personne ne peut se donner le rôle admin depuis le site.
--    Seuls un admin, la clé service_role ou l'éditeur SQL peuvent modifier is_admin.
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

-- 4. Règles d'accès (RLS) : les admins voient et modifient tout.
--    Elles s'ajoutent à vos règles existantes (chaque utilisateur garde l'accès à ses données).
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

-- 5. Désigner le premier administrateur (remplacez l'email puis exécutez cette ligne) :
-- update public.profiles set is_admin = true where email = 'votre-email@exemple.com';
