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

1. Supabase → SQL Editor : exécuter `supabase/00-schema.sql` (création des tables, une seule fois sur un nouveau projet), puis `supabase/01-admin.sql`.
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

## Paiement Stripe : souscription, changement de plan, résiliation

Le paiement passe par **deux workflows n8n** (la clé secrète Stripe ne va jamais dans le site) :

| Workflow n8n | Adresse | Rôle |
|---|---|---|
| Mon Potager — Abonnement Stripe (paiement et portail) | `…/webhook/mon-potager-abonnement` | Appelé par le site : vérifie l'utilisateur connecté, puis crée la page de paiement Stripe ou ouvre le **portail client** (changer de plan, résilier, réactiver, factures, carte). |
| Mon Potager — Webhook Stripe (mise à jour du plan) | `…/webhook/mon-potager-stripe` | Appelé par Stripe : relit l'abonnement chez Stripe puis met à jour `profiles.plan` / `plan_expires_at`. Un faux appel ne peut rien attribuer, puisque les données viennent de Stripe. |

Les deux sont déjà créés et actifs sur n8n ; leurs exports sont dans `n8n/`. L'adresse utilisée par le site est la constante `PAIEMENT_URL` dans `index.html`.

Dans l'onglet **Gérer mon abonnement** :
- plan gratuit → « Passer Premium » / « Choisir Famille » ouvrent le paiement Stripe ;
- plan payant → « Passer au plan Famille / Passionné » et « Résilier mon abonnement » ouvrent le portail Stripe ;
- « 💳 Factures, carte bancaire… » ouvre le portail ; après une résiliation, le bandeau indique la date de fin et propose « Réactiver ».

### Mise en place (une fois)

1. **Supabase → SQL Editor** : exécuter `supabase/05-stripe.sql` (après 02).
2. ✅ **Stripe (mode test) — déjà créé** :
   | Formule | Produit | Mensuel | Annuel |
   |---|---|---|---|
   | Passionné | `prod_VlZ7tYQtuMj20b` | 4,99 € — `price_1Uk1zZP8Wf9j8CPxBAwnrh9z` | 39 € — `price_1Uk1ziP8Wf9j8CPxCWX1FyxI` |
   | Famille | `prod_VlZ7f5d0NfmWHq` | 9,99 € — `price_1Uk1zkP8Wf9j8CPxCTot9OIy` | 79 € — `price_1Uk1zmP8Wf9j8CPxncLEnLLQ` |
3. ✅ **Portail client** : configuration « Mon Potager » `bpc_1Uk2RZP8Wf9j8CPxoLNvVeIe` (résiliation en fin de période, changement de formule entre les 4 prix, factures, carte), utilisée explicitement par n8n.
4. ✅ **Webhook Stripe** : `we_1Uk2RQP8Wf9j8CPxDRE7vp6w` → `https://n8n.srv1268389.hstgr.cloud/webhook/mon-potager-stripe` (`checkout.session.completed`, `customer.subscription.created/updated/deleted`).
5. **n8n → Credentials** :
   - « Mon Potager — Stripe » : coller la clé secrète `sk_test_…` (puis `sk_live_…` en production) ;
   - « Mon Potager — Supabase » : coller la clé **service_role** (Supabase → Project Settings → API Keys).
6. ✅ **n8n → les 2 workflows** : les 4 identifiants de prix sont renseignés dans « Vérifier la demande » et « Calculer le plan ».
   En production (mode live), il faudra recréer produits, prix, portail et webhook côté live et remplacer ces identifiants.
7. Tester en mode test Stripe avec la carte `4242 4242 4242 4242`.

### Variante sans n8n

`supabase/functions/` contient les mêmes traitements en fonctions Supabase (`stripe-abonnement`, `stripe-webhook`). Pour les utiliser : vider `PAIEMENT_URL` dans `index.html`, déployer les deux fonctions (`supabase functions deploy stripe-abonnement` et `supabase functions deploy stripe-webhook --no-verify-jwt`) et renseigner leurs secrets `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PRICE_PREMIUM_MONTHLY`, `PRICE_PREMIUM_YEARLY`, `PRICE_FAMILY_MONTHLY`, `PRICE_FAMILY_YEARLY`, `SITE_URL`.

## Organisation du site

| Adresse | Contenu |
|---|---|
| `/` (`index.html`) | Page d'accueil publique, optimisée pour le référencement (titre, description, données structurées, FAQ). |
| `/app/` | L'application (connexion, tableau de bord, calendrier…). `/app/?inscription` ouvre directement la création de compte. |
| `/compte/` | Options avancées du compte. |
| `/admin/` | Back-office. |

`robots.txt` et `sitemap.xml` indiquent aux moteurs de recherche de n'indexer que la page d'accueil. Lors du passage sur votre nom de domaine OVH, remplacez `https://mycoachingai-maker.github.io/mon-potager/` dans `index.html` (balises `canonical` et `og:url`, données structurées), `robots.txt` et `sitemap.xml`.

## Connexions simultanées

- Formule **Famille** : 5 appareils connectés en même temps ; **Débutant** et **Passionné** : 1 seul.
- Le contrôle est fait par Supabase (`supabase/06-connexions.sql`, à exécuter après 05 ; il est aussi inclus dans `supabase/installation-complete.sql`).
- Chaque navigateur donne signe de vie toutes les minutes ; une place se libère après 3 minutes sans nouvelles, ou tout de suite à la déconnexion / fermeture de l'onglet.
- Si la limite est atteinte, l'application propose « Utiliser Mon Potager sur cet appareil » (l'appareil le moins récemment utilisé est déconnecté) ou « Se déconnecter ».
- Tant que le script 06 n'est pas installé, l'application ne bloque personne.
