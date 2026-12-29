-- Nouvelles plantes de la bibliothèque : à exécuter une seule fois dans Supabase (SQL Editor → coller → Run).
-- Sans danger s'il est relancé : rien d'existant n'est modifié ni supprimé.

-- Une ligne par plante relue. Aucune information sur le jardinier qui l'a proposée n'y est enregistrée.
create table if not exists public.bibliotheque_plantes (
  cle        text primary key check (length(cle) between 1 and 60),
  nom        text not null check (length(trim(nom)) between 2 and 60 and nom !~ '[<>"&\\]'),
  emoji      text not null default '🌱' check (length(emoji) <= 8),
  cat        text not null default 'légume' check (cat in ('légume','aromatique','fruitier','fleur','arbuste','perpétuel','engrais vert','autre')),
  fiche      jsonb not null default '{}'::jsonb check (jsonb_typeof(fiche) = 'object' and length(fiche::text) <= 20000),
  statut     text not null check (statut in ('publiee', 'ecartee')),
  maj_le     timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index if not exists bibliotheque_nom_unique on public.bibliotheque_plantes (lower(nom)) where statut = 'publiee';

alter table public.bibliotheque_plantes enable row level security;
grant select on public.bibliotheque_plantes to anon, authenticated;
grant insert, update, delete on public.bibliotheque_plantes to authenticated;

-- Tout le monde lit les plantes validées ; seul l'administrateur voit le reste et décide
do $$ begin
  create policy "biblio_lecture" on public.bibliotheque_plantes for select to anon, authenticated using (statut = 'publiee');
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "biblio_admin" on public.bibliotheque_plantes for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
exception when duplicate_object then null; end $$;

notify pgrst, 'reload schema';
select 'Nouvelles plantes : prêt' as resultat;
