-- Messages du support client : à exécuter une seule fois dans Supabase (SQL Editor → coller → Run).
-- Sans danger s'il est relancé : rien d'existant n'est modifié ni supprimé.

create table if not exists public.support_demandes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade, -- supprimées avec le compte
  email      text not null,
  nom        text not null default '',
  formule    text not null,
  sujet      text not null,
  message    text not null check (length(message) <= 4000),
  statut     text not null default 'nouveau' check (statut in ('nouveau', 'traite')),
  reponses   jsonb not null default '[]'::jsonb check (jsonb_typeof(reponses) = 'array'),
  created_at timestamptz not null default now()
);
create index if not exists support_demandes_user on public.support_demandes (user_id);

-- Seul l'administrateur lit et gère les messages ; ils sont enregistrés par le serveur après vérification de la formule
alter table public.support_demandes enable row level security;
revoke all on public.support_demandes from anon, authenticated;
grant select, delete on public.support_demandes to authenticated;
grant update (statut) on public.support_demandes to authenticated;
grant all on public.support_demandes to service_role;
do $$ begin
  create policy "support_admin" on public.support_demandes for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
exception when duplicate_object then null; end $$;

-- Les messages de plus de 3 ans sont effacés (durée annoncée dans « Données personnelles »)
create or replace function public.support_nettoyer() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.support_demandes where created_at < now() - interval '3 years';
  return null;
end $$;
revoke all on function public.support_nettoyer() from public, anon, authenticated;
drop trigger if exists support_nettoyage on public.support_demandes;
create trigger support_nettoyage after insert on public.support_demandes
  for each statement execute function public.support_nettoyer();

notify pgrst, 'reload schema';
select 'Support client : prêt' as resultat;
