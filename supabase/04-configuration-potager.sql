-- ════════════════════════════════════════════════════════════════
-- Mon Potager — configuration du potager (assistant de démarrage)
-- Enregistre les choix de l'utilisateur : plantes, climat, surface,
-- serre, jours de jardinage. À exécuter une fois dans le SQL Editor.
-- ════════════════════════════════════════════════════════════════
alter table public.profiles add column if not exists garden_config jsonb;
