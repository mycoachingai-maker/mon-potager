-- Compteur de questions de l'assistant potager : à exécuter une seule fois dans Supabase (SQL Editor → coller → Run).
-- Sans danger s'il est relancé : rien d'existant n'est modifié ni supprimé.

-- Seul le nombre de questions est enregistré, jamais leur contenu
create table if not exists public.assistant_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  mois    text not null check (mois ~ '^\d{4}-\d{2}$'),
  n       integer not null default 0 check (n >= 0),
  primary key (user_id, mois)
);
create index if not exists assistant_usage_mois on public.assistant_usage (mois);

alter table public.assistant_usage enable row level security;
revoke all on public.assistant_usage from anon, authenticated;
grant select on public.assistant_usage to authenticated;
grant all on public.assistant_usage to service_role;
do $$ begin
  create policy "assistant_lecture" on public.assistant_usage for select to authenticated
    using (user_id = auth.uid() or public.is_admin());
exception when duplicate_object then null; end $$;

-- Compte une question si la limite du compte et celle du site ne sont pas atteintes. Réservé au serveur.
create or replace function public.assistant_compter(p_user uuid, p_max integer, p_max_site integer)
returns json language plpgsql security definer set search_path = '' as $$
declare m text := to_char(now() at time zone 'Europe/Paris', 'YYYY-MM'); k integer;
begin
  if (select coalesce(sum(n), 0) from public.assistant_usage where mois = m) >= p_max_site then
    return json_build_object('ok', false, 'motif', 'site');
  end if;
  insert into public.assistant_usage as u (user_id, mois, n) values (p_user, m, 1)
    on conflict (user_id, mois) do update set n = u.n + 1 where u.n < p_max
    returning n into k;
  if k is null then return json_build_object('ok', false, 'motif', 'compte'); end if;
  return json_build_object('ok', true, 'reste', p_max - k);
end $$;

-- Rend la question si l'assistant n'a pas pu répondre
create or replace function public.assistant_rendre(p_user uuid)
returns void language sql security definer set search_path = '' as $$
  update public.assistant_usage set n = greatest(n - 1, 0)
  where user_id = p_user and mois = to_char(now() at time zone 'Europe/Paris', 'YYYY-MM');
$$;
revoke all on function public.assistant_compter(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.assistant_rendre(uuid) from public, anon, authenticated;
grant execute on function public.assistant_compter(uuid, integer, integer) to service_role;
grant execute on function public.assistant_rendre(uuid) to service_role;

notify pgrst, 'reload schema';
select 'Assistant potager : prêt' as resultat;
