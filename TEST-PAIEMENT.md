# Tester le paiement (mode test Stripe)

## 1. Prérequis (une seule fois, dans n8n → Credentials)

| Credential | Valeur à coller | Où la trouver |
|---|---|---|
| **Mon Potager — Stripe** | clé secrète `sk_test_…` | Stripe (mode test) → Développeurs → Clés API → Clé secrète |
| **Mon Potager — Supabase** | clé `service_role` | Supabase → Project Settings → API Keys → service_role |

Déjà prêt : produits, prix, portail client et webhook Stripe (mode test), identifiants de prix dans n8n.

## 2. Parcours à tester

1. Créer un **nouveau compte** sur https://mycoachingai-maker.github.io/mon-potager/app/?inscription
2. Assistant, étape **Abonnement** : choisir **Passionné** (Mensuel ou Annuel).
3. Remplir les étapes jusqu'au **Récapitulatif**, puis « Continuer vers le paiement ».
4. Étape **Paiement** : « 🔒 Payer 4,99 € » → page Stripe.
5. Payer avec une carte de test (ci-dessous) → retour automatique sur l'étape **Validation**.
6. Attendu : « Paiement validé, bienvenue dans la formule Passionné ! », puis le badge « Passionné » dans le menu.

## 3. Cartes de test Stripe

| Carte | Résultat |
|---|---|
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0025 0000 3155` | Demande une authentification 3D Secure (cliquer « Complete ») |
| `4000 0000 0000 9995` | Refusée : fonds insuffisants |
| `4000 0000 0000 0002` | Refusée : carte déclinée |

Date d'expiration : n'importe quelle date future. CVC : `123`. Nom / code postal : au choix.

## 4. Autres cas à vérifier

- **Annuler** sur la page Stripe (flèche « ← » en haut à gauche) → retour sur l'étape Paiement avec « Le paiement a été annulé : aucun montant n'a été débité ».
- **Continuer avec la formule gratuite** (lien sur l'étape Paiement) → calendrier, formule Débutant.
- **Mon profil → Gérer mon abonnement** : changer de formule, résilier, voir les factures (portail Stripe).

## 5. Contrôler / remettre à zéro

- Stripe (mode test) → **Paiements** et **Abonnements** : le paiement et l'abonnement apparaissent.
- n8n → **Executions** : workflows « Abonnement Stripe » et « Webhook Stripe » en succès.
- Remettre un compte en gratuit (Supabase → SQL Editor) :
  ```sql
  update public.profiles set plan = 'free', plan_expires_at = null where email = 'adresse@du-compte-de-test.fr';
  ```
  (et annuler l'abonnement de test dans Stripe → Abonnements).

## En cas d'erreur sur l'étape Paiement

Le message affiché vient de n8n :
- « Le service de paiement a répondu une erreur (500) » ou « Clé… » → vérifier la clé `sk_test_…` dans n8n.
- « Votre session a expiré » → se reconnecter.
- Paiement validé mais formule pas activée (« Paiement reçu, activation en cours ») → vérifier la clé `service_role` dans n8n et l'exécution du workflow « Webhook Stripe ».
