-- ════════════════════════════════════════════════════════════════
-- Mon Potager — connexions simultanées (comme Netflix)
--   • plan Famille : 5 appareils connectés en même temps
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
  select coalesce((select case when p.plan = 'family' then 5 else 1 end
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
