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

## Espace « Mon compte » (`compte/`)

Page `…/compte/`, accessible depuis le menu du site (« ⚙️ Mon compte ») :

- Profil : nom et email (avec confirmation par email)
- Sécurité : changement de mot de passe, mot de passe oublié
- Abonnement : formule, échéance, jauges d'utilisation, lien vers les tarifs
- Mes données : statistiques et téléchargement (JSON, CSV)
- Suppression du compte et de toutes ses données (RGPD)

Mise en place : exécuter `supabase/03-compte-utilisateur.sql` dans l'éditeur SQL de Supabase (nécessaire pour la suppression de compte).
Dans Supabase → Authentication → URL Configuration, ajouter l'adresse de la page `…/compte/` aux « Redirect URLs » (lien « mot de passe oublié »).
