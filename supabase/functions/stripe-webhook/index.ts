// Mon Potager — webhook Stripe : met à jour le plan de l'utilisateur dans profiles.
// À déployer SANS vérification JWT (c'est Stripe qui appelle, avec sa signature).
//
// Événements à cocher dans Stripe : checkout.session.completed,
// customer.subscription.created, customer.subscription.updated, customer.subscription.deleted

// ── Outils (fichier autonome : collable tel quel dans l'éditeur de fonctions Supabase) ──

export const env = (k: string): string => Deno.env.get(k) ?? '';

export const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

/** Appel à l'API Stripe (paramètres « à plat » : { 'line_items[0][price]': 'price_…' }). */
// deno-lint-ignore no-explicit-any
export async function stripe(chemin: string, params: Record<string, string> = {}, methode = 'POST'): Promise<any> {
  const qs = new URLSearchParams(params).toString();
  const url = 'https://api.stripe.com/v1/' + chemin + (methode === 'GET' && qs ? '?' + qs : '');
  const r = await fetch(url, {
    method: methode,
    headers: {
      Authorization: 'Bearer ' + env('STRIPE_SECRET_KEY'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: methode === 'GET' ? undefined : qs,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d?.error?.message || 'Erreur Stripe ' + r.status);
  return d;
}

/** Accès à la table profiles avec la clé service_role (contourne la RLS). */
function enTetesService(): Record<string, string> {
  const k = env('SUPABASE_SERVICE_ROLE_KEY');
  return { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' };
}

// deno-lint-ignore no-explicit-any
export async function lireProfil(filtre: string): Promise<any | null> {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/profiles?${filtre}&select=id,email,plan,plan_expires_at,stripe_customer_id,stripe_subscription_id&limit=1`,
    { headers: enTetesService() });
  if (!r.ok) throw new Error('Lecture du profil impossible : ' + (await r.text()));
  const rows = await r.json();
  return rows[0] ?? null;
}

export async function majProfil(id: string, champs: Record<string, unknown>): Promise<void> {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { ...enTetesService(), Prefer: 'return=minimal' },
    body: JSON.stringify(champs),
  });
  if (!r.ok) throw new Error('Mise à jour du profil impossible : ' + (await r.text()));
}

/** Prix Stripe → plan de l'application. */
export function prix(): Record<string, string> {
  return {
    premium_monthly: env('PRICE_PREMIUM_MONTHLY'),
    premium_yearly: env('PRICE_PREMIUM_YEARLY'),
    family_monthly: env('PRICE_FAMILY_MONTHLY'),
    family_yearly: env('PRICE_FAMILY_YEARLY'),
  };
}

export function planDuPrix(priceId: string): 'premium' | 'family' | null {
  for (const [cle, id] of Object.entries(prix())) {
    if (id && id === priceId) return cle.startsWith('family') ? 'family' : 'premium';
  }
  return null;
}
// ── Fin des outils ──

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const cle = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', cle, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Vérifie l'en-tête Stripe-Signature (t=…,v1=…), tolérance de 5 minutes. */
export async function signatureValide(corps: string, entete: string | null, secret: string, maintenant = Date.now()): Promise<boolean> {
  if (!entete || !secret) return false;
  const parts = entete.split(',').map((p) => p.split('='));
  const t = parts.find(([k]) => k === 't')?.[1];
  const v1 = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || !v1.length) return false;
  if (Math.abs(maintenant / 1000 - Number(t)) > 300) return false;
  const attendu = await hmacHex(secret, `${t}.${corps}`);
  return v1.some((v) => v.length === attendu.length && [...v].reduce((acc, c, i) => acc | (c.charCodeAt(0) ^ attendu.charCodeAt(i)), 0) === 0);
}

const iso = (s?: number | null) => (s ? new Date(s * 1000).toISOString() : null);

// deno-lint-ignore no-explicit-any
export async function appliquerAbonnement(sub: any, supprime = false): Promise<string> {
  const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
  let uid: string | null = sub.metadata?.supabase_id || null;
  if (!uid && customer) uid = (await lireProfil(`stripe_customer_id=eq.${encodeURIComponent(customer)}`))?.id ?? null;
  if (!uid) return 'utilisateur introuvable';

  const item = sub.items?.data?.[0];
  const actif = !supprime && ['active', 'trialing', 'past_due'].includes(sub.status);
  if (!actif) {
    // On ne rétrograde que si c'est bien l'abonnement enregistré (ou aucun).
    const profil = await lireProfil(`id=eq.${encodeURIComponent(uid)}`);
    if (profil?.stripe_subscription_id && profil.stripe_subscription_id !== sub.id) return 'ancien abonnement ignoré';
    await majProfil(uid, { plan: 'free', plan_expires_at: null, stripe_subscription_id: null, stripe_customer_id: customer ?? null });
    return 'free';
  }
  const plan = planDuPrix(item?.price?.id ?? '');
  if (!plan) return 'prix inconnu : ' + (item?.price?.id ?? '?');
  const finPeriode = sub.current_period_end ?? item?.current_period_end;
  const fin = sub.cancel_at ? iso(sub.cancel_at) : sub.cancel_at_period_end ? iso(finPeriode) : null;
  await majProfil(uid, { plan, plan_expires_at: fin, stripe_customer_id: customer ?? null, stripe_subscription_id: sub.id });
  return plan + (fin ? ' jusqu’au ' + fin : '');
}

export async function traiter(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const corps = await req.text();
  if (!(await signatureValide(corps, req.headers.get('stripe-signature'), env('STRIPE_WEBHOOK_SECRET')))) {
    return json({ error: 'Signature invalide' }, 400);
  }
  const evt = JSON.parse(corps);
  try {
    let resultat = 'ignoré';
    const o = evt.data?.object ?? {};
    switch (evt.type) {
      case 'checkout.session.completed':
        if (o.mode === 'subscription' && o.subscription) {
          const sub = await stripe('subscriptions/' + o.subscription, {}, 'GET');
          if (!sub.metadata?.supabase_id && o.client_reference_id) sub.metadata = { ...(sub.metadata || {}), supabase_id: o.client_reference_id };
          resultat = await appliquerAbonnement(sub);
        }
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        resultat = await appliquerAbonnement(o);
        break;
      case 'customer.subscription.deleted':
        resultat = await appliquerAbonnement(o, true);
        break;
    }
    console.log(evt.type, resultat);
    return json({ received: true, resultat });
  } catch (e) {
    console.error(evt.type, e);
    return json({ error: (e as Error).message }, 500); // Stripe réessaiera
  }
}

if (typeof Deno !== 'undefined' && Deno.serve && !Deno.env.get('MP_TEST')) Deno.serve(traiter);
