-- ════════════════════════════════════════════════════════════════
-- Mon Potager — protection des abonnements (FORTEMENT RECOMMANDÉ)
--
-- Problème : aujourd'hui le site passe un compte en Premium/Famille
-- tout seul, dès qu'on ouvre l'adresse  …/?plan_success=premium
-- (fonction handleStripeReturn). N'importe qui peut donc s'offrir
-- un abonnement gratuitement.
--
-- Ce script interdit à un utilisateur de monter son propre plan.
-- Il peut toujours redescendre en « free » (le site le fait quand
-- l'abonnement expire). Seuls un admin (back-office), la clé
-- service_role (ex. webhook Stripe via n8n) ou l'éditeur SQL peuvent
-- attribuer premium / family.
--
-- À exécuter APRÈS 01-admin.sql.
-- ════════════════════════════════════════════════════════════════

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
