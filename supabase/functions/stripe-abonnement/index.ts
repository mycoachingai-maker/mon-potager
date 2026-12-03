// Mon Potager — souscription et portail client Stripe.
// Appelée depuis le site (onglet « Gérer mon abonnement ») avec le jeton de l'utilisateur connecté.
//
// Corps attendu :
//   { action: 'checkout', plan: 'premium' | 'family', period: 'monthly' | 'yearly', return_url }
//   { action: 'portal', flow?: 'update' | 'cancel', return_url }
// Réponse : { url } vers la page Stripe, ou { error, code }.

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

async function utilisateur(req: Request): Promise<{ id: string; email: string } | null> {
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const r = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: env('SUPABASE_ANON_KEY') || env('SUPABASE_SERVICE_ROLE_KEY') },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return u?.id ? { id: u.id, email: u.email } : null;
}

/** N'accepte qu'une adresse de retour sur le site (SITE_URL), pour éviter les redirections piégées. */
function adresseRetour(demandee: unknown, req: Request): string {
  const site = env('SITE_URL') || req.headers.get('origin') || '';
  const d = typeof demandee === 'string' ? demandee : '';
  if (site && d.startsWith(site)) return d;
  return site || d;
}

// deno-lint-ignore no-explicit-any
async function clientStripe(u: { id: string; email: string }, profil: any): Promise<string> {
  if (profil?.stripe_customer_id) return profil.stripe_customer_id;
  const trouves = await stripe('customers', { email: u.email, limit: '1' }, 'GET');
  const id = trouves.data?.[0]?.id ?? (await stripe('customers', {
    email: u.email,
    'metadata[supabase_id]': u.id,
  })).id;
  await majProfil(u.id, { stripe_customer_id: id });
  return id;
}

// deno-lint-ignore no-explicit-any
async function abonnementEnCours(customer: string, profil: any): Promise<string | null> {
  // Toujours demander à Stripe : l'identifiant enregistré peut correspondre à un abonnement terminé.
  const subs = await stripe('subscriptions', { customer, status: 'all', limit: '10' }, 'GET');
  // deno-lint-ignore no-explicit-any
  const actifs = (subs.data ?? []).filter((s: any) => ['active', 'trialing', 'past_due'].includes(s.status));
  return (actifs.find((s: any) => s.id === profil?.stripe_subscription_id) ?? actifs[0])?.id ?? null;
}

export async function traiter(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  if (!env('STRIPE_SECRET_KEY')) return json({ error: 'Stripe n’est pas configuré (secret STRIPE_SECRET_KEY manquant).', code: 'config' }, 500);

  const u = await utilisateur(req);
  if (!u) return json({ error: 'Connectez-vous pour gérer votre abonnement.', code: 'auth' }, 401);

  // deno-lint-ignore no-explicit-any
  let corps: any = {};
  try { corps = await req.json(); } catch { /* corps vide */ }
  const retour = adresseRetour(corps.return_url, req);
  if (!retour) return json({ error: 'Adresse du site inconnue (secret SITE_URL manquant).', code: 'config' }, 400);

  try {
    const profil = await lireProfil(`id=eq.${encodeURIComponent(u.id)}`);
    const customer = await clientStripe(u, profil);

    if (corps.action === 'checkout') {
      const plan = corps.plan === 'family' ? 'family' : corps.plan === 'premium' ? 'premium' : null;
      const periode = corps.period === 'yearly' ? 'yearly' : 'monthly';
      if (!plan) return json({ error: 'Plan inconnu.' }, 400);
      if (await abonnementEnCours(customer, profil)) {
        return json({ error: 'Vous avez déjà un abonnement : changez de plan depuis « Gérer mon abonnement ».', code: 'deja_abonne' }, 409);
      }
      const price = prix()[`${plan}_${periode}`];
      if (!price) return json({ error: `Prix Stripe manquant pour ${plan} (${periode}).`, code: 'config' }, 500);
      const sep = retour.includes('?') ? '&' : '?';
      const session = await stripe('checkout/sessions', {
        mode: 'subscription',
        customer,
        client_reference_id: u.id,
        'line_items[0][price]': price,
        'line_items[0][quantity]': '1',
        'subscription_data[metadata][supabase_id]': u.id,
        allow_promotion_codes: 'true',
        locale: 'fr',
        success_url: `${retour}${sep}plan_success=${plan}`,
        cancel_url: `${retour}${sep}plan_cancel=1`,
      });
      return json({ url: session.url });
    }

    if (corps.action === 'portal') {
      const params: Record<string, string> = { customer, return_url: retour, locale: 'fr' };
      if (corps.flow === 'update' || corps.flow === 'cancel') {
        const sub = await abonnementEnCours(customer, profil);
        if (sub) {
          const type = corps.flow === 'cancel' ? 'subscription_cancel' : 'subscription_update';
          params['flow_data[type]'] = type;
          params[`flow_data[${type}][subscription]`] = sub;
          params['flow_data[after_completion][type]'] = 'redirect';
          params['flow_data[after_completion][redirect][return_url]'] = retour;
        }
      }
      const session = await stripe('billing_portal/sessions', params);
      return json({ url: session.url });
    }

    return json({ error: 'Action inconnue.' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 502);
  }
}

if (typeof Deno !== 'undefined' && Deno.serve && !Deno.env.get('MP_TEST')) Deno.serve(traiter);
