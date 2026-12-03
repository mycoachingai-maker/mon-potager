# 🌱 Mon Potager

Application de gestion de potager en une seule page (`index.html`).

- Tableau de bord avec météo (Open-Meteo) et actions du mois
- Plan du potager (éditeur sur canvas)
- Calendrier de semis, plantation et récoltes
- Mes plantations et bibliothèque de plantes
- Stock de graines
- Assistant jardinier
- Comptes utilisateurs (Supabase) et abonnements (Stripe)

## Héberger (GitHub Pages, OVH…)

Déposer `index.html` à la racine de l'hébergement. Rien à compiler.

## Back-office (`admin/`)

Page d'administration : `…/admin/` (ex. `https://mycoachingai-maker.github.io/mon-potager/admin/`).

- Vue d'ensemble : utilisateurs, abonnés payants, revenu mensuel estimé, inscriptions par mois, plantes les plus cultivées
- Utilisateurs : recherche, filtre par formule, fiche détaillée, modification de l'abonnement
- Plantations et graines de tous les utilisateurs, suppression, export CSV
- Bouton « données de démonstration » pour essayer sans base

### Mise en place (une seule fois)

1. Supabase → SQL Editor : exécuter `supabase/01-admin.sql`.
2. Toujours dans l'éditeur SQL, se désigner admin :
   `update public.profiles set is_admin = true where email = 'votre-email';`
3. Recommandé : exécuter `supabase/02-securite-abonnements.sql`, qui empêche un utilisateur de s'attribuer lui-même un abonnement payant.
4. Se connecter sur `/admin/` avec son compte habituel du site.
