-- ════════════════════════════════════════════════════════════════
-- Mon Potager — espace « Mon compte » : suppression de compte (RGPD)
-- À exécuter une fois dans Supabase : SQL Editor → New query → Run.
-- ════════════════════════════════════════════════════════════════

-- Supprime le compte de l'utilisateur connecté et toutes ses données.
-- Appelée depuis la page /compte/ ; un utilisateur ne peut supprimer que son propre compte.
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
