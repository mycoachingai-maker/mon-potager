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

## Assistant « Configurer mon potager »

S'ouvre à la première connexion (et en mode invité), puis depuis la page Calendrier :

1. **Plantes** à cultiver (toute la bibliothèque, par catégorie ou recherche)
2. **Climat** : recherche de ville ou clic sur la carte (Leaflet + OpenStreetMap), climat déduit de la position et de l'altitude, ou choisi dans une liste
3. **Mon potager** : surface, nombre de personnes (repères de m² par personne), serre non chauffée
4. **Jours de jardinage**
5. **Récapitulatif** : ce qu'il y a à faire ce mois-ci

Effets : le calendrier, les actions du mois, le mini-calendrier (actions placées sur les jours choisis), les conseils du mois et les fiches de la bibliothèque sont décalés selon le climat (±1 à 2 mois au printemps, inversement en automne) et la serre (plantation un mois plus tôt, récolte prolongée).

Mise en place : exécuter `supabase/04-configuration-potager.sql` (colonne `profiles.garden_config`). Sans ce script, la configuration reste enregistrée dans le navigateur.

## Page « Mon profil »

Menu **👤 Mon profil** (remplace « Plans & tarifs ») avec deux onglets :

- **Mon compte** : prénom, nom, adresse e-mail (changement confirmé par un lien envoyé à la nouvelle adresse) et modification du mot de passe (8 caractères minimum). Les options avancées (export des données, suppression du compte) restent sur `compte/`.
- **Gérer mon abonnement** : plan actuel, date d'échéance et passage à un plan supérieur (Débutant → Passionné → Famille) via Stripe.
