-- ════════════════════════════════════════════════════════════════
-- Mon Potager — abonnements Stripe (souscription, portail client, résiliation)
-- À exécuter APRÈS 02-securite-abonnements.sql : SQL Editor → New query → Run.
-- ════════════════════════════════════════════════════════════════

alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists stripe_subscription_id text;
create index if not exists profiles_stripe_customer_idx on public.profiles (stripe_customer_id);

-- Même protection que 02, étendue aux identifiants Stripe : un utilisateur ne peut
-- ni s'attribuer un plan payant, ni se rattacher au client Stripe de quelqu'un d'autre.
-- Seuls les fonctions Stripe (clé service_role), un admin ou l'éditeur SQL le peuvent.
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
