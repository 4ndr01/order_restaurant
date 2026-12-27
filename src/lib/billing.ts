import "server-only";
import { createHash } from "node:crypto";
import type Stripe from "stripe";
import { stripeCheckoutTrialEnd } from "./access";
import {
  PAID_PLAN,
  PREMIUM_PLAN,
  planForSubscriptionStatus,
  subscriptionKeepsPaidPlan,
  subscriptionMarksTrialUsed,
} from "./plans";
import {
  attachStripeCustomer,
  findRestaurantIdByStripeCustomer,
  getRestaurantById,
  saveRestaurantSubscription,
} from "./repo";
import { getStripe, isStripeConfigured } from "./stripe";
import { matchesPremium, premiumAvailable } from "./premium";
import { currentStripeMode } from "./stripe-mode";
import type { Restaurant } from "./types";

export { isBillingEnforced } from "./access";

/** Vrai quand la page Abonnement peut ouvrir Stripe Checkout. */
export function isBillingConfigured(): boolean {
  return isStripeConfigured() && Boolean(subscriptionPriceId());
}

function subscriptionPriceId(): string {
  return process.env.STRIPE_PRICE_ID?.trim() ?? "";
}

/**
 * Erreur montrée telle quelle au restaurateur (message français, statut HTTP).
 * Les erreurs Stripe, elles, passent par `describeStripeError`.
 */
export class BillingRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BillingRequestError";
    this.status = status;
  }
}

const IDEMPOTENCY_WINDOW_MS = 10 * 60_000;
const CHECKOUT_SESSION_ID = /^cs_[A-Za-z0-9_]+$/;
const RESTAURANT_ID = /^[A-Za-z0-9_-]+$/;

const STATUS_RANK = [
  "trialing",
  "active",
  "past_due",
  "unpaid",
  "paused",
  "incomplete",
  "canceled",
  "incomplete_expired",
];

function idempotencyKey(base: string): string {
  return `${base}-${Math.floor(Date.now() / IDEMPOTENCY_WINDOW_MS)}`;
}

/**
 * Suffixe de 8 lettres, stable pendant la fenêtre d'idempotence : un double
 * clic renvoie la même session Stripe, et Stripe refuse une clé réutilisée
 * avec des paramètres différents.
 */
function integrationIdentifier(key: string, planId: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const digest = createHash("sha256").update(key).digest();
  let suffix = "";
  for (let i = 0; i < 8; i++) suffix += alphabet[digest[i]! % 26];
  return `abonnement_${planId}_${suffix}`;
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function isMissingResource(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "resource_missing";
}

function subscriptionPage(baseUrl: string, slug: string): string {
  return `${baseUrl}/r/${slug}/admin/abonnement`;
}

function subscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  return idOf(invoice.parent?.subscription_details?.subscription);
}

function pickSubscription(subscriptions: Stripe.Subscription[]): Stripe.Subscription | null {
  if (subscriptions.length === 0) return null;
  return subscriptions.reduce((best, candidate) => {
    const bestRank = STATUS_RANK.indexOf(best.status);
    const candidateRank = STATUS_RANK.indexOf(candidate.status);
    const bestScore = bestRank === -1 ? STATUS_RANK.length : bestRank;
    const candidateScore = candidateRank === -1 ? STATUS_RANK.length : candidateRank;
    if (candidateScore !== bestScore) return candidateScore < bestScore ? candidate : best;
    return candidate.created > best.created ? candidate : best;
  });
}

/**
 * Le Price doit correspondre au plan choisi, sur le compte plateforme.
 * On ne crée rien dans le catalogue Stripe : le propriétaire colle l'identifiant
 * du Price (price_…) dans STRIPE_PRICE_ID ou STRIPE_PREMIUM_PRICE_ID. L'essai n'est pas porté par le Price.
 */
async function assertConfiguredPrice(premium: boolean): Promise<string> {
  const plan = premium ? PREMIUM_PLAN : PAID_PLAN;
  const priceId = premium ? process.env.STRIPE_PREMIUM_PRICE_ID?.trim() : subscriptionPriceId();
  if (!priceId) {
    throw new BillingRequestError("L'abonnement en ligne n'est pas encore ouvert.", 503);
  }
  const price = await getStripe().prices.retrieve(priceId);
  const recurring = price.recurring;
  const matches =
    price.active &&
    price.currency === "eur" &&
    price.unit_amount === plan.priceCents &&
    (!premium || (price.livemode === (currentStripeMode() === "live") && matchesPremium(price, priceId))) &&
    recurring?.interval === "month" &&
    (recurring.interval_count ?? 1) === 1;
  if (!matches) {
    console.error(
      `Le prix ${priceId} ne correspond pas au plan ${plan.id} ` +
        `(${plan.priceCents} centimes EUR par mois). Reçu : ` +
        `${price.unit_amount ?? "aucun"} ${price.currency}, ` +
        `${recurring?.interval_count ?? 1} ${recurring?.interval ?? "paiement unique"}, actif=${price.active}.`,
    );
    throw new BillingRequestError("L'abonnement en ligne n'est pas encore ouvert.", 503);
  }
  return priceId;
}

async function searchCustomer(restaurantId: string): Promise<string | null> {
  if (!RESTAURANT_ID.test(restaurantId)) return null;
  try {
    const found = await getStripe().customers.search({
      query: `metadata['restaurant_id']:'${restaurantId}'`,
      limit: 1,
    });
    return found.data[0]?.id ?? null;
  } catch (error) {
    console.error("Recherche du client de facturation impossible:", error);
    return null;
  }
}

async function ensureCustomer(restaurant: Restaurant, email: string | null): Promise<string> {
  if (!currentStripeMode()) {
    throw new BillingRequestError("L'abonnement en ligne n'est pas encore ouvert.", 503);
  }

  if (restaurant.stripeCustomerId) {
    try {
      const existing = await getStripe().customers.retrieve(restaurant.stripeCustomerId);
      if (!("deleted" in existing && existing.deleted)) return existing.id;
    } catch (error) {
      if (!isMissingResource(error)) throw error;
    }
  }

  const known = await searchCustomer(restaurant.id);
  const customerId = known
    ? known
    : (
        await getStripe().customers.create(
          {
            email: email ?? undefined,
            name: restaurant.name,
            preferred_locales: ["fr-FR"],
            metadata: { restaurant_id: restaurant.id },
          },
          { idempotencyKey: idempotencyKey(`billing-customer-${restaurant.id}`) },
        )
      ).id;

  const saved = await attachStripeCustomer(restaurant.id, customerId);
  if (!saved) {
    throw new BillingRequestError(
      "Impossible d'enregistrer la facturation pour ce restaurant.",
      409,
    );
  }
  return customerId;
}

const VAT_TAX_APP = "wegoodkim";
const VAT_TAX_PERCENTAGE = 20;

/**
 * Champs d'un Tax Rate lu ou créé pour la TVA française, hors taxe.
 * `percentage` est un nombre (20 pour 20 %), pas des centièmes.
 */
type VatTaxRateRecord = Pick<Stripe.TaxRate, "id" | "active" | "inclusive" | "percentage" | "metadata">;

type VatTaxRateClient = {
  list: (params: Stripe.TaxRateListParams) => Promise<{ data: VatTaxRateRecord[]; has_more: boolean }>;
  create: (params: Stripe.TaxRateCreateParams) => Promise<{ id: string }>;
};

let cachedVatTaxRateId: string | null = null;
let pendingVatTaxRate: Promise<string> | null = null;

/** Oublie l'identifiant mis en cache. Utile aux tests. */
export function clearVatTaxRateCache(): void {
  cachedVatTaxRateId = null;
  pendingVatTaxRate = null;
}

function isPlatformVatRate(rate: VatTaxRateRecord): boolean {
  return (
    rate.active &&
    rate.inclusive === false &&
    rate.percentage === VAT_TAX_PERCENTAGE &&
    rate.metadata?.app === VAT_TAX_APP
  );
}

function stripeTaxRates(): VatTaxRateClient {
  const taxRates = getStripe().taxRates;
  return {
    async list(params) {
      const page = await taxRates.list(params);
      return { data: page.data, has_more: page.has_more };
    },
    async create(params) {
      const created = await taxRates.create(params);
      return { id: created.id };
    },
  };
}

async function findOrCreateVatTaxRate(taxRates: VatTaxRateClient): Promise<string> {
  let startingAfter: string | undefined;
  for (;;) {
    const page = await taxRates.list({
      active: true,
      inclusive: false,
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    const match = page.data.find((rate) => isPlatformVatRate(rate));
    if (match) return match.id;
    const last = page.data.at(-1);
    if (!page.has_more || !last) break;
    startingAfter = last.id;
  }

  const created = await taxRates.create({
    display_name: "TVA",
    percentage: VAT_TAX_PERCENTAGE,
    inclusive: false,
    country: "FR",
    jurisdiction: "FR",
    tax_type: "vat",
    metadata: { app: VAT_TAX_APP },
  });
  return created.id;
}

/**
 * Identifiant du Tax Rate TVA 20 % exclusive.
 * `STRIPE_TAX_RATE_ID` prime. Sinon, un taux actif déjà marqué
 * `metadata.app = wegoodkim` est réutilisé, ou créé une fois puis gardé
 * en mémoire pour les prochains Checkout de ce processus.
 */
export async function getVatTaxRateId(taxRates?: VatTaxRateClient): Promise<string> {
  const configured = process.env.STRIPE_TAX_RATE_ID?.trim();
  if (configured) return configured;
  if (cachedVatTaxRateId) return cachedVatTaxRateId;
  if (pendingVatTaxRate) return pendingVatTaxRate;

  const load = findOrCreateVatTaxRate(taxRates ?? stripeTaxRates());
  pendingVatTaxRate = load.then(
    (id) => {
      cachedVatTaxRateId = id;
      pendingVatTaxRate = null;
      return id;
    },
    (error: unknown) => {
      pendingVatTaxRate = null;
      throw error;
    },
  );
  return pendingVatTaxRate;
}

/** Ouvre Stripe Checkout (abonnement) sur le compte plateforme. */
export async function openSubscriptionCheckout(
  restaurant: Restaurant,
  email: string | null,
  baseUrl: string,
  tier: "standard" | "premium" = "standard",
): Promise<string> {
  if (tier === "premium" && !premiumAvailable(restaurant.id)) {
    throw new BillingRequestError("Premium est indisponible pour le moment.", 403);
  }
  const plan = tier === "premium" ? PREMIUM_PLAN : PAID_PLAN;
  if (restaurant.isDemo) {
    throw new BillingRequestError("Le restaurant de démonstration n'a pas d'abonnement.", 403);
  }
  const priceId = await assertConfiguredPrice(tier === "premium");
  const customerId = await ensureCustomer(restaurant, email);
  const fresh = (await getRestaurantById(restaurant.id)) ?? restaurant;

  const existing = await getStripe().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 20,
  });

  const current = existing.data.find((subscription) => subscriptionKeepsPaidPlan(subscription.status));
  if (current) {
    await applyPlatformSubscription(current);
    throw new BillingRequestError(
      "Vous avez déjà un abonnement. Utilisez « Gérer mon abonnement » pour le modifier.",
      409,
    );
  }

  for (const subscription of existing.data) {
    if (subscription.status === "incomplete") {
      await getStripe().subscriptions.cancel(subscription.id);
    }
  }

  let previousCheckout = "";
  // Un changement de choix doit invalider le lien de paiement de l’autre formule.
  if (premiumAvailable(restaurant.id)) {
    const sessions = await getStripe().checkout.sessions.list({
      customer: customerId, limit: 20,
    });
    for (const session of sessions.data) {
      if (session.mode !== "subscription" || session.metadata?.purpose !== "platform_subscription" ||
          session.metadata.restaurant_id !== restaurant.id) continue;
      previousCheckout ||= session.id;
      if (session.status !== "open") continue;
      if ((session.metadata.plan ?? "standard") === tier && session.url) return session.url;
      await getStripe().checkout.sessions.expire(session.id);
    }
  }

  // L'essai a déjà commencé à l'inscription. On ne redonne pas 14 jours :
  // Checkout reprend la date de fin restante, ou rien si elle est passée.
  const trialEnd = stripeCheckoutTrialEnd(
    fresh.trialEndsAt ? new Date(fresh.trialEndsAt) : null,
    new Date(),
  );

  const page = subscriptionPage(baseUrl, restaurant.slug);
  // Le préfixe change avec les paramètres : Stripe refuse une clé d'idempotence
  // réutilisée si le corps n'est plus le même (ici, l'ajout de la TVA).
  const key = idempotencyKey(`billing-v2-${restaurant.id}-${previousCheckout}`);
  // TVA 20 % en sus du Price HT, pour ce nouvel abonnement
  // seulement. `default_tax_rates` est copié sur l'abonnement : chaque facture
  // suivante le reprend. Un `tax_rates` sur la ligne l'emporterait et
  // empêcherait ce défaut de s'appliquer. Les abonnements déjà ouverts
  // ne sont pas mis à jour.
  const taxRateId = await getVatTaxRateId();
  const session = await getStripe().checkout.sessions.create(
    {
      mode: "subscription",
      locale: "fr",
      customer: customerId,
      client_reference_id: restaurant.id,
      // Pas de payment_method_types : Stripe choisit les moyens de paiement
      // selon le tableau de bord. La carte est exigée même pendant l'essai,
      // sinon le premier prélèvement échouerait faute de moyen de paiement.
      payment_method_collection: "always",
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { restaurant_id: restaurant.id, purpose: "platform_subscription", plan: tier },
      subscription_data: {
        metadata: { restaurant_id: restaurant.id },
        description: `Abonnement ${plan.label} : ${restaurant.name}`,
        default_tax_rates: [taxRateId],
        ...(trialEnd ? { trial_end: trialEnd } : {}),
      },
      integration_identifier: integrationIdentifier(key, plan.id),
      success_url: `${page}?abonnement=ok&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${page}?abonnement=annule`,
    },
    { idempotencyKey: key },
  );

  if (!session.url) {
    throw new Error("Stripe n'a pas renvoyé de page de paiement.");
  }
  return session.url;
}

/** Ouvre le portail client : carte, résiliation, factures. */
export async function openBillingPortal(restaurant: Restaurant, baseUrl: string): Promise<string> {
  if (!restaurant.stripeCustomerId) {
    throw new BillingRequestError("Aucun abonnement à gérer pour le moment.", 409);
  }
  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: restaurant.stripeCustomerId,
      locale: "fr",
      return_url: subscriptionPage(baseUrl, restaurant.slug),
    });
    if (!session.url) {
      throw new Error("Stripe n'a pas renvoyé de lien vers le portail.");
    }
    return session.url;
  } catch (error) {
    if (error instanceof BillingRequestError) throw error;
    const message = error instanceof Error ? error.message : "";
    if (/portal/i.test(message) && /configuration/i.test(message)) {
      throw new BillingRequestError(
        "Le portail de gestion n'est pas encore ouvert. Réessayez plus tard.",
        503,
      );
    }
    throw error;
  }
}

async function resolveRestaurantId(
  customerId: string,
  metadataRestaurantId: string | undefined,
): Promise<string | null> {
  const byCustomer = await findRestaurantIdByStripeCustomer(customerId);
  const hinted = metadataRestaurantId?.trim() || null;
  if (byCustomer && hinted && byCustomer !== hinted) {
    console.error(
      `Client Stripe ${customerId} lié au restaurant ${byCustomer}, la métadonnée indique ${hinted}. Ignoré.`,
    );
    return null;
  }
  if (byCustomer) return byCustomer;
  if (!hinted) return null;
  const restaurant = await getRestaurantById(hinted);
  if (!restaurant) {
    console.error(`Abonnement pour un restaurant inconnu (${hinted}), ignoré.`);
    return null;
  }
  return restaurant.id;
}

/** Enregistre l'état actuel d'un abonnement plateforme. */
export async function applyPlatformSubscription(subscription: Stripe.Subscription): Promise<void> {
  const customerId = idOf(subscription.customer);
  if (!customerId) return;
  const restaurantId = await resolveRestaurantId(customerId, subscription.metadata?.restaurant_id);
  if (!restaurantId) {
    console.error(`Abonnement ${subscription.id} sans restaurant correspondant, ignoré.`);
    return;
  }
  const fallback = planForSubscriptionStatus(subscription.status);
  const items = subscription.items?.data ?? [];
  const isPremium = fallback.id === PAID_PLAN.id &&
    subscription.livemode === (currentStripeMode() === "live") &&
    items.length === 1 && matchesPremium(items[0].price, process.env.STRIPE_PREMIUM_PRICE_ID?.trim() ?? "") &&
    items[0].price.id !== subscriptionPriceId();
  const plan = isPremium ? PREMIUM_PLAN : fallback;
  const saved = await saveRestaurantSubscription({
    restaurantId,
    customerId,
    subscriptionId: subscription.id,
    status: subscription.status,
    plan: plan.id,
    priceCents: plan.priceCents,
    trialUsedNow: subscriptionMarksTrialUsed(subscription.status, subscription.trial_start),
  });
  if (!saved) {
    console.error(
      `Abonnement ${subscription.id} refusé pour le restaurant ${restaurantId} : ce client Stripe est déjà lié ailleurs.`,
    );
  }
}

/**
 * Relit l'abonnement chez Stripe avant d'écrire. Un événement en retard
 * récupère ainsi l'état courant, et pas la photo qu'il transportait.
 */
export async function syncPlatformSubscription(
  subscriptionId: string,
  fallback: Stripe.Subscription | null = null,
): Promise<void> {
  try {
    const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
    await applyPlatformSubscription(subscription);
  } catch (error) {
    if (fallback && isMissingResource(error)) {
      await applyPlatformSubscription(fallback);
      return;
    }
    throw error;
  }
}

export async function syncPlatformInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const subscriptionId = subscriptionIdFromInvoice(invoice);
  if (!subscriptionId) return;
  await syncPlatformSubscription(subscriptionId);
}

/**
 * Checkout d'abonnement terminé. On ne se fie pas au succès affiché au
 * navigateur : la session doit être `complete`, et payée ou sans montant
 * (essai). L'état enregistré est celui de l'abonnement relu chez Stripe.
 */
export async function applyPlatformSubscriptionCheckout(session: Stripe.Checkout.Session): Promise<void> {
  if (session.mode !== "subscription" || session.status !== "complete") return;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return;
  }
  const subscriptionId = idOf(session.subscription);
  if (!subscriptionId) {
    console.error(`Session ${session.id} terminée sans abonnement.`);
    return;
  }
  await syncPlatformSubscription(subscriptionId);
}

/** Retour navigateur : la session doit appartenir au restaurant connecté. */
export async function applyPlatformCheckoutReturn(
  restaurantId: string,
  sessionId: string,
): Promise<void> {
  if (!CHECKOUT_SESSION_ID.test(sessionId)) return;
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const owner = session.metadata?.restaurant_id ?? session.client_reference_id;
  if (owner !== restaurantId) {
    console.error(`Session ${session.id} ignorée : elle n'appartient pas au restaurant ${restaurantId}.`);
    return;
  }
  await applyPlatformSubscriptionCheckout(session);
}

/** Aligne la base sur Stripe à l'ouverture de la page Abonnement. */
export async function refreshRestaurantBilling(restaurant: Restaurant): Promise<Restaurant> {
  if (!restaurant.stripeCustomerId || !isStripeConfigured()) return restaurant;
  const list = await getStripe().subscriptions.list({
    customer: restaurant.stripeCustomerId,
    status: "all",
    limit: 10,
  });
  const best = pickSubscription(list.data);
  if (best) {
    await applyPlatformSubscription(best);
  } else if (restaurant.stripeSubscriptionId) {
    await syncPlatformSubscription(restaurant.stripeSubscriptionId);
  }
  return (await getRestaurantById(restaurant.id)) ?? restaurant;
}
