import "server-only";
import { randomBytes } from "node:crypto";
import type Stripe from "stripe";
import { OrderingClosedError, orderingRefusal } from "./access";
import {
  HOLD_WITHOUT_SESSION_MS,
  billChargeDescription,
  billCheckoutLines,
  billIntegrationIdentifier,
  refundCentsForOrder,
  splitTip,
} from "./bill";
import {
  attachBillSession,
  expireBillPayment,
  getBillPayment,
  listPaidBillPaymentsForOrder,
  listPendingBillPayments,
  listSplitGroup,
  markBillPaymentPaid,
  markBillShareFailed,
  releaseAbandonedSplitShares,
  releaseBillShare,
  rememberOrderRefund,
  replaceBillSession,
  setBillPaymentTip,
  toBillPaymentInput,
  type StoredBillPayment,
} from "./bill-store";
import { DEMO_COUNTER_MESSAGE } from "./demo";
import { optionsLabel } from "./menu-options";
import { sendOrderReceipt } from "./order-receipt";
import {
  attachCheckoutSession,
  claimStripeAccountCreation,
  getOrder,
  getOrderCheckoutSessionId,
  getOrderPaymentIntentId,
  getRestaurantById,
  markOrderPaid,
  markOrderPaymentExpired,
  markOrderRefunded,
  releaseStripeAccountIdempotencyKey,
  setRestaurantStripeAccount,
  setStripeChargesEnabled,
  unlinkStripeAccount,
} from "./repo";
import { getStripe, toCents } from "./stripe";
import {
  accountCreationIdempotencyAction,
  isIdempotentReplay,
} from "./stripe-error";
import { currentStripeMode, type StripeMode } from "./stripe-mode";
import type { Order, Restaurant } from "./types";

// Durée minimale acceptée par Stripe pour une page de paiement.
const CHECKOUT_TTL_SECONDS = 30 * 60;

// Code d'activité « restaurants » des réseaux de cartes bancaires.
const RESTAURANT_MCC = "5812";

function orderUrl(baseUrl: string, restaurant: Restaurant, orderId: string): string {
  return `${baseUrl}/r/${restaurant.slug}/commande/${orderId}`;
}

// ---- Clés anti-doublon ----

const RETRY_WINDOW_MS = 10 * 60_000;

/**
 * Clé anti-doublon valable dix minutes, pour un remboursement : Stripe refuse
 * un second remboursement au-delà du montant payé, donc une nouvelle clé plus
 * tard ne paie pas deux fois. Elle ne sert pas à créer un compte : Stripe
 * mémorise aussi les erreurs pendant 24 h, et une fenêtre de dix minutes
 * bloquerait chaque nouvel essai après un refus.
 */
function idempotencyKey(base: string): string {
  return `${base}-${Math.floor(Date.now() / RETRY_WINDOW_MS)}`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---- Compte Stripe du restaurateur ----

/**
 * Vrai quand Stripe répond que le compte du restaurant n'existe pas ou
 * n'appartient pas au compte Stripe actuel de la plateforme : c'est le cas
 * après un changement de compte Stripe (les restaurants avaient été reliés
 * à l'ancien).
 */
export function isUnreachableAccountError(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  return (
    code === "account_invalid" ||
    (typeof message === "string" &&
      /does not have access to account|no such account|account .* does not exist/i.test(message))
  );
}

/** Efface le lien vers un compte inaccessible. Renvoie vrai s'il a été effacé. */
export async function forgetUnreachableAccount(
  restaurantId: string,
  accountId: string,
  error: unknown,
): Promise<boolean> {
  if (!isUnreachableAccountError(error)) {
    return false;
  }
  console.warn(
    `Compte Stripe ${accountId} inaccessible avec la clé actuelle : lien effacé pour le restaurant ${restaurantId}.`,
  );
  await unlinkStripeAccount(restaurantId, accountId);
  return true;
}

// Un seul appel Stripe par processus pour un restaurant : le second clic
// attend le premier au lieu d'en lancer un autre. Les autres instances
// passent par la clé réservée en base.
const connectedAccountCreations = new Map<string, Promise<string>>();

// Quand Stripe répond qu'une création avec la même clé est encore en cours.
const CREATION_IN_PROGRESS_WAITS_MS = [300, 600, 1200, 2000, 2000];

/**
 * Crée le compte Stripe du restaurant s'il n'existe pas encore. Stripe porte
 * le risque des impayés et le restaurateur paie ses propres frais : la
 * plateforme n'avance jamais d'argent pour un restaurant.
 */
export async function ensureConnectedAccount(
  restaurant: Restaurant,
  ownerEmail: string | null,
): Promise<string> {
  if (restaurant.isDemo) {
    throw new Error(DEMO_COUNTER_MESSAGE);
  }
  if (restaurant.stripeAccountId) {
    return restaurant.stripeAccountId;
  }
  const mode = currentStripeMode();
  if (!mode) {
    throw new Error("STRIPE_SECRET_KEY manquant.");
  }

  const flightKey = `${mode}:${restaurant.id}`;
  const pending = connectedAccountCreations.get(flightKey);
  if (pending) {
    return pending;
  }

  const creation = createConnectedAccount(restaurant, ownerEmail, mode);
  connectedAccountCreations.set(flightKey, creation);
  try {
    return await creation;
  } finally {
    if (connectedAccountCreations.get(flightKey) === creation) {
      connectedAccountCreations.delete(flightKey);
    }
  }
}

async function createConnectedAccount(
  restaurant: Restaurant,
  ownerEmail: string | null,
  mode: StripeMode,
): Promise<string> {
  try {
    return await createConnectedAccountOnce(restaurant, ownerEmail, mode);
  } catch (error) {
    // Réponse déjà mémorisée par Stripe : la clé vient d'être oubliée, un
    // second essai dans la même demande part vraiment et renvoie l'erreur
    // actuelle, pas celle d'il y a quelques minutes.
    if (isIdempotentReplay(error) && accountCreationIdempotencyAction(error) === "forget") {
      return createConnectedAccountOnce(restaurant, ownerEmail, mode);
    }
    throw error;
  }
}

async function createConnectedAccountOnce(
  restaurant: Restaurant,
  ownerEmail: string | null,
  mode: StripeMode,
): Promise<string> {
  const claim = await claimStripeAccountCreation(restaurant.id, mode);
  if ("accountId" in claim) {
    return claim.accountId;
  }
  const { idempotencyKey } = claim;

  for (let waited = 0; ; waited++) {
    try {
      const account = await getStripe().accounts.create(
        {
          country: "FR",
          email: ownerEmail ?? undefined,
          controller: {
            fees: { payer: "account" },
            losses: { payments: "stripe" },
            stripe_dashboard: { type: "full" },
          },
          business_profile: { name: restaurant.name, mcc: RESTAURANT_MCC },
          metadata: { restaurant_id: restaurant.id },
        },
        { idempotencyKey },
      );
      const saved = await setRestaurantStripeAccount(restaurant.id, account.id, mode);
      await releaseStripeAccountIdempotencyKey(restaurant.id, idempotencyKey);
      return saved;
    } catch (error) {
      const action = accountCreationIdempotencyAction(error);
      if (action === "wait" && waited < CREATION_IN_PROGRESS_WAITS_MS.length) {
        await delay(CREATION_IN_PROGRESS_WAITS_MS[waited]);
        const current = await getRestaurantById(restaurant.id);
        if (current?.stripeAccountId) return current.stripeAccountId;
        continue;
      }
      if (action === "forget") {
        await releaseStripeAccountIdempotencyKey(restaurant.id, idempotencyKey);
        const current = await getRestaurantById(restaurant.id);
        if (current?.stripeAccountId) return current.stripeAccountId;
      }
      throw error;
    }
  }
}

/**
 * Lien vers l'inscription Stripe du restaurant, en créant son compte si
 * besoin. Un compte relié sous un ancien compte Stripe est remplacé.
 */
export async function openOnboarding(
  restaurant: Restaurant,
  ownerEmail: string | null,
  baseUrl: string,
): Promise<string> {
  const accountId = await ensureConnectedAccount(restaurant, ownerEmail);
  try {
    return await createOnboardingLink(accountId, baseUrl, restaurant.slug);
  } catch (error) {
    if (!(await forgetUnreachableAccount(restaurant.id, accountId, error))) {
      throw error;
    }
    const fresh = await ensureConnectedAccount(
      { ...restaurant, stripeAccountId: null },
      ownerEmail,
    );
    return createOnboardingLink(fresh, baseUrl, restaurant.slug);
  }
}

export async function createOnboardingLink(
  accountId: string,
  baseUrl: string,
  slug: string,
): Promise<string> {
  const paymentsPage = `${baseUrl}/r/${slug}/admin/paiements`;
  // Inscription hébergée par Stripe. Pour une plateforme française, le
  // formulaire intégré dans la page ne remplace pas ce lien.
  const link = await getStripe().accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: paymentsPage,
    return_url: `${paymentsPage}?retour=1`,
  });
  return link.url;
}

export type AccountState = { chargesEnabled: boolean; detailsSubmitted: boolean };

export async function syncAccountStatus(accountId: string): Promise<AccountState> {
  const account = await getStripe().accounts.retrieve(accountId);
  return applyAccountUpdate(account);
}

export async function applyAccountUpdate(account: Stripe.Account): Promise<AccountState> {
  const chargesEnabled = Boolean(account.charges_enabled);
  await setStripeChargesEnabled(account.id, chargesEnabled);
  return { chargesEnabled, detailsSubmitted: Boolean(account.details_submitted) };
}

// ---- Paiement d'une commande ----

export async function createCheckoutForOrder(
  restaurant: Restaurant,
  order: Order,
  baseUrl: string,
): Promise<string> {
  if (restaurant.isDemo) {
    throw new OrderingClosedError(DEMO_COUNTER_MESSAGE);
  }
  const refusal = orderingRefusal(restaurant);
  if (refusal) {
    throw new OrderingClosedError(refusal);
  }
  if (!restaurant.stripeAccountId) {
    throw new Error("Ce restaurant n'a pas de compte Stripe.");
  }

  const accountId = restaurant.stripeAccountId;
  let session: Stripe.Checkout.Session;
  try {
    session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        locale: "fr",
        line_items: order.lines
          .filter((line) => line.unitPrice > 0)
          .map((line) => ({
            quantity: line.quantity,
            price_data: {
              currency: "eur",
              unit_amount: toCents(line.unitPrice),
              // Stripe refuse une description vide : on ne l'envoie qu'avec des options.
              product_data: optionsLabel(line.options)
                ? { name: line.name, description: optionsLabel(line.options).slice(0, 500) }
                : { name: line.name },
            },
          })),
        customer_email: order.customerEmail ?? undefined,
        client_reference_id: order.id,
        metadata: { order_id: order.id, restaurant_id: restaurant.id },
        payment_intent_data: {
          description: `Commande n° ${order.reference} — ${order.tableName}`,
          metadata: { order_id: order.id, restaurant_id: restaurant.id },
        },
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_TTL_SECONDS,
        success_url: `${orderUrl(baseUrl, restaurant, order.id)}?paiement=ok`,
        cancel_url: orderUrl(baseUrl, restaurant, order.id),
      },
      { stripeAccount: accountId, idempotencyKey: `checkout-${order.id}` },
    );
  } catch (error) {
    // Compte d'un ancien compte Stripe : on l'oublie pour que les commandes
    // suivantes passent en paiement sur place au lieu d'échouer.
    await forgetUnreachableAccount(restaurant.id, accountId, error);
    throw error;
  }

  if (!session.url) {
    throw new Error("Stripe n'a pas renvoyé de page de paiement.");
  }
  await attachCheckoutSession(restaurant.id, order.id, session.id);
  return session.url;
}

/**
 * Applique l'état d'une session de paiement Stripe à la commande. Appelé par
 * le webhook et au retour du client : le premier arrivé confirme, l'autre ne
 * fait rien. Renvoie la commande à jour.
 */
export async function applyCheckoutSession(
  restaurant: Restaurant,
  session: Stripe.Checkout.Session,
  baseUrl: string,
): Promise<Order | null> {
  const orderId = session.metadata?.order_id;
  if (!orderId || session.metadata?.restaurant_id !== restaurant.id) {
    return null;
  }
  const order = await getOrder(restaurant.id, orderId);
  if (!order || order.paymentStatus !== "en_attente") {
    return order;
  }

  if (session.status === "expired") {
    await markOrderPaymentExpired(restaurant.id, order.id);
    return getOrder(restaurant.id, order.id);
  }

  if (session.status !== "complete" || session.payment_status !== "paid") {
    return order;
  }

  // Le montant encaissé doit être exactement celui de la commande enregistrée.
  if (session.currency !== "eur" || session.amount_total !== toCents(order.total)) {
    console.error(
      `Paiement incohérent pour la commande ${order.id} : ${session.amount_total} ${session.currency} ` +
        `reçus pour ${toCents(order.total)} eur attendus.`,
    );
    return order;
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  const paid = await markOrderPaid(restaurant.id, order.id, {
    paymentIntentId,
    customerEmail: session.customer_details?.email?.toLowerCase() ?? null,
  });
  if (!paid) {
    return getOrder(restaurant.id, order.id);
  }

  if (paid.customerEmail) {
    try {
      await sendOrderReceipt(paid, restaurant.name, orderUrl(baseUrl, restaurant, paid.id));
    } catch (error) {
      console.error("Envoi du reçu de paiement impossible:", error);
    }
  }
  return paid;
}

/** Interroge Stripe pour une commande en attente et applique le résultat. */
export async function refreshOrderPayment(
  restaurant: Restaurant,
  order: Order,
  baseUrl: string,
): Promise<{ order: Order | null; session: Stripe.Checkout.Session | null }> {
  if (order.paymentStatus !== "en_attente" || !restaurant.stripeAccountId) {
    return { order, session: null };
  }
  const sessionId = await getOrderCheckoutSessionId(restaurant.id, order.id);
  if (!sessionId) {
    return { order, session: null };
  }
  const session = await getStripe().checkout.sessions.retrieve(sessionId, undefined, {
    stripeAccount: restaurant.stripeAccountId,
  });
  return { order: await applyCheckoutSession(restaurant, session, baseUrl), session };
}

/** Rembourse ce qui a été encaissé pour une commande (total ou parts), puis l'annule. */
export async function refundOrder(
  restaurant: Restaurant,
  order: Order,
  baseUrl: string,
): Promise<Order | null> {
  if (!restaurant.stripeAccountId) {
    throw new Error("Paiement introuvable pour cette commande.");
  }
  const accountId = restaurant.stripeAccountId;
  await closeOpenBillPayments(restaurant, order.id, baseUrl);

  const paid = await listPaidBillPaymentsForOrder(restaurant.id, order.id);
  if (paid.length === 0) {
    const paymentIntentId = await getOrderPaymentIntentId(restaurant.id, order.id);
    if (!paymentIntentId) {
      throw new Error("Paiement introuvable pour cette commande.");
    }
    await getStripe().refunds.create(
      { payment_intent: paymentIntentId },
      {
        stripeAccount: accountId,
        idempotencyKey: idempotencyKey(`refund-${order.id}`),
      },
    );
    return markOrderRefunded(restaurant.id, order.id);
  }

  for (const payment of paid) {
    const amount = refundCentsForOrder(toBillPaymentInput(payment), order.id);
    if (amount <= 0 || !payment.paymentIntentId) continue;
    try {
      await getStripe().refunds.create(
        { payment_intent: payment.paymentIntentId, amount },
        {
          stripeAccount: accountId,
          idempotencyKey: idempotencyKey(`refund-${order.id}-${payment.id}`),
        },
      );
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      if (code !== "charge_already_refunded") throw error;
    }
    await rememberOrderRefund(payment.id, order.id);
  }
  return markOrderRefunded(restaurant.id, order.id);
}

async function closeOpenBillPayments(
  restaurant: Restaurant,
  orderId: string,
  baseUrl: string,
): Promise<void> {
  if (!restaurant.stripeAccountId) return;
  const pending = await listPendingBillPayments(restaurant.id, [orderId]);
  for (const payment of pending) {
    if (!payment.sessionId) {
      await releaseBillShare(restaurant.id, payment.id);
      continue;
    }
    try {
      const session = await getStripe().checkout.sessions.retrieve(payment.sessionId, undefined, {
        stripeAccount: restaurant.stripeAccountId,
      });
      if (session.payment_status === "paid") {
        await applyBillCheckoutSession(restaurant, session, baseUrl);
        continue;
      }
      if (session.status === "open") {
        await getStripe().checkout.sessions.expire(payment.sessionId, undefined, {
          stripeAccount: restaurant.stripeAccountId,
        });
      }
    } catch (error) {
      console.error(`Fermeture du paiement ${payment.id} impossible:`, error);
    }
    await releaseBillShare(restaurant.id, payment.id);
  }
}

function paymentIntentIdOf(session: Stripe.Checkout.Session): string | null {
  return typeof session.payment_intent === "string"
    ? session.payment_intent
    : (session.payment_intent?.id ?? null);
}

function billChargeName(payment: StoredBillPayment, orders: Order[]): string {
  if (payment.shareIndex != null && payment.equalParts) {
    return `Part ${payment.shareIndex + 1}/${payment.equalParts} — ${payment.tableName}`;
  }
  if (payment.shareKind === "equal" && payment.equalParts) {
    return `Part d'addition (${payment.equalParts}) — ${payment.tableName}`;
  }
  if (orders.length === 1) {
    return `Commande n° ${orders[0].reference} — ${payment.tableName}`;
  }
  return `Addition — ${payment.tableName}`;
}

function billPageUrl(
  baseUrl: string,
  restaurant: Restaurant,
  payment: StoredBillPayment,
  returnOrderId: string | null,
): string {
  if (returnOrderId) return `${baseUrl}/r/${restaurant.slug}/commande/${returnOrderId}`;
  if (payment.tableId) return `${baseUrl}/r/${restaurant.slug}/table/${payment.tableId}/addition`;
  return `${baseUrl}/r/${restaurant.slug}/commande/${payment.orderIds[0]}`;
}

/**
 * Ouvre la page Stripe d'une part déjà réservée. Aucune commission : le
 * paiement est créé sur le compte du restaurant, pourboire compris.
 * Reprendre le même paiement renvoie la même page (clé d'idempotence stable).
 */
export async function createBillCheckout(
  restaurant: Restaurant,
  payment: StoredBillPayment,
  baseUrl: string,
  returnOrderId: string | null,
  options?: { tipCents?: number },
): Promise<string | null> {
  if (restaurant.isDemo) throw new OrderingClosedError(DEMO_COUNTER_MESSAGE);
  if (!restaurant.stripeAccountId) throw new Error("Ce restaurant n'a pas de compte Stripe.");
  const accountId = restaurant.stripeAccountId;

  // Session déjà ouverte : les deux téléphones paient la même part, donc le
  // même PaymentIntent. On ne change pas le pourboire déjà figé dedans.
  let previousSessionId: string | null = null;
  if (payment.sessionId) {
    const existing = await getStripe().checkout.sessions.retrieve(payment.sessionId, undefined, {
      stripeAccount: accountId,
    });
    if (existing.status === "open" && existing.url) return existing.url;
    const paid = existing.status === "complete" && existing.payment_status === "paid";
    if (!payment.splitGroupId || paid) {
      await applyBillCheckoutSession(restaurant, existing, baseUrl);
      return null;
    }
    previousSessionId = payment.sessionId;
  }

  if (options?.tipCents != null && options.tipCents !== payment.tipCents) {
    const updated = await setBillPaymentTip(
      restaurant.id,
      payment.id,
      options.tipCents,
      splitTip(payment.allocations, options.tipCents),
      previousSessionId,
    );
    if (!updated) {
      const current = await getBillPayment(restaurant.id, payment.id);
      if (!current || current.status === "paye") return null;
      if (current.sessionId && current.sessionId !== previousSessionId) {
        return createBillCheckout(restaurant, current, baseUrl, returnOrderId);
      }
      throw new Error("Cette part n'est plus disponible.");
    }
    payment = updated;
  }

  const orders = (
    await Promise.all(payment.orderIds.map((orderId) => getOrder(restaurant.id, orderId)))
  ).filter((order): order is Order => order !== null);
  const page = billPageUrl(baseUrl, restaurant, payment, returnOrderId);
  const name = billChargeName(payment, orders);
  // Checkout a des lignes : « Pourboire » est une ligne à part.
  // Le PaymentIntent n'en a pas : description + metadata portent le même montant.
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = billCheckoutLines({
    foodName: name,
    amountCents: payment.amountCents,
    tipCents: payment.tipCents,
  }).map((line) => ({
    quantity: 1,
    price_data: {
      currency: "eur",
      unit_amount: line.unitAmountCents,
      product_data: { name: line.name },
    },
  }));
  const email = orders.find((order) => order.customerEmail)?.customerEmail ?? undefined;
  // Huit lettres, stables pour ce paiement : un réessai envoie le même corps
  // à Stripe et retrouve la session déjà créée.
  const integrationIdentifier = billIntegrationIdentifier(payment.id || randomBytes(8).toString("hex"));

  let session: Stripe.Checkout.Session;
  try {
    session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        locale: "fr",
        line_items: lineItems,
        customer_email: email,
        client_reference_id: payment.id,
        integration_identifier: integrationIdentifier,
        metadata: {
          bill_payment_id: payment.id,
          restaurant_id: restaurant.id,
          amount_cents: String(payment.amountCents),
          tip_cents: String(payment.tipCents),
        },
        payment_intent_data: {
          description: billChargeDescription(name, payment.tipCents),
          metadata: {
            bill_payment_id: payment.id,
            restaurant_id: restaurant.id,
            amount_cents: String(payment.amountCents),
            tip_cents: String(payment.tipCents),
          },
        },
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_TTL_SECONDS,
        success_url: `${page}?paiement=ok`,
        cancel_url: page,
      },
      {
        stripeAccount: accountId,
        idempotencyKey: previousSessionId
          ? `bill-${payment.id}-after-${previousSessionId}-tip-${payment.tipCents}`
          : `bill-${payment.id}-tip-${payment.tipCents}`,
      },
    );
  } catch (error) {
    await forgetUnreachableAccount(restaurant.id, accountId, error);
    throw error;
  }

  try {
    const attached = previousSessionId
      ? await replaceBillSession(restaurant.id, payment.id, previousSessionId, session.id)
      : await attachBillSession(restaurant.id, payment.id, session.id);
    if (!attached) {
      await getStripe()
        .checkout.sessions.expire(session.id, undefined, { stripeAccount: accountId })
        .catch(() => {});
      throw new Error("Cette part n'est plus disponible.");
    }
  } catch (error) {
    await getStripe()
      .checkout.sessions.expire(session.id, undefined, { stripeAccount: accountId })
      .catch(() => {});
    throw error;
  }
  if (!session.url) throw new Error("Stripe n'a pas renvoyé de page de paiement.");
  return session.url;
}

/**
 * Applique une session de part d'addition. Le webhook et le retour du client
 * peuvent arriver ensemble : un seul des deux encaissé la part et envoie le reçu.
 * `payment_status` doit être payé — une session « complete » encore impayée
 * (moyen de paiement différé) ne libère pas la réservation.
 */
export async function applyBillCheckoutSession(
  restaurant: Restaurant,
  session: Stripe.Checkout.Session,
  baseUrl: string,
): Promise<void> {
  const paymentId = session.metadata?.bill_payment_id;
  if (!paymentId || session.metadata?.restaurant_id !== restaurant.id) return;
  const payment = await getBillPayment(restaurant.id, paymentId);
  if (!payment) return;

  if (session.status === "expired") {
    if (payment.splitGroupId) await markBillShareFailed(restaurant.id, payment.id);
    else await expireBillPayment(restaurant.id, payment.id);
    return;
  }
  if (session.status !== "complete" || session.payment_status !== "paid") return;

  const expected = payment.amountCents + payment.tipCents;
  if (session.currency !== "eur" || session.amount_total !== expected) {
    console.error(
      `Paiement incohérent ${payment.id} : ${session.amount_total} ${session.currency} reçus pour ${expected} centimes.`,
    );
    return;
  }

  const result = await markBillPaymentPaid({
    restaurantId: restaurant.id,
    paymentId: payment.id,
    sessionId: session.id,
    paymentIntentId: paymentIntentIdOf(session),
    customerEmail: session.customer_details?.email ?? null,
    amountCents: payment.amountCents,
    tipCents: payment.tipCents,
  });
  if ("error" in result) {
    if (result.error === "conflict") {
      const intent = paymentIntentIdOf(session);
      if (intent && restaurant.stripeAccountId) {
        await getStripe().refunds.create(
          { payment_intent: intent },
          {
            stripeAccount: restaurant.stripeAccountId,
            idempotencyKey: `bill-conflict-${payment.id}`,
          },
        );
      }
      await releaseBillShare(restaurant.id, payment.id);
      console.error(`Paiement ${payment.id} remboursé : l'addition avait déjà été prise.`);
    } else if (result.error === "mismatch") {
      console.error(`Paiement ${payment.id} non enregistré : montant ou session inattendus.`);
    }
    return;
  }
  if (!result.applied) return;

  for (const orderId of result.justPaidOrderIds) {
    const paid = await getOrder(restaurant.id, orderId);
    if (!paid?.customerEmail) continue;
    try {
      await sendOrderReceipt(paid, restaurant.name, `${baseUrl}/r/${restaurant.slug}/commande/${paid.id}`);
    } catch (error) {
      console.error("Envoi du reçu de paiement impossible:", error);
    }
  }
}

/**
 * Échec d'un paiement différé. Une part annoncée reste due (statut échoué) ;
 * un paiement lancé seul redevient disponible.
 */
export async function failBillCheckoutSession(
  restaurant: Restaurant,
  session: Stripe.Checkout.Session,
): Promise<void> {
  const paymentId = session.metadata?.bill_payment_id;
  if (!paymentId || session.metadata?.restaurant_id !== restaurant.id) return;
  const payment = await getBillPayment(restaurant.id, paymentId);
  if (!payment) return;
  if (payment.splitGroupId) {
    await markBillShareFailed(restaurant.id, payment.id);
    return;
  }
  await expireBillPayment(restaurant.id, payment.id);
}

/** Interroge Stripe pour les parts encore ouvertes et applique le résultat. */
export async function syncBillPayments(
  restaurant: Restaurant,
  orderIds: string[],
  baseUrl: string,
): Promise<void> {
  if (!restaurant.stripeAccountId || orderIds.length === 0) return;
  await releaseAbandonedSplitShares(restaurant.id, orderIds);
  const pending = await listPendingBillPayments(restaurant.id, orderIds);
  const now = Date.now();
  for (const payment of pending) {
    if (!payment.sessionId) {
      if (!payment.splitGroupId && now - payment.createdAtMs >= HOLD_WITHOUT_SESSION_MS) {
        await expireBillPayment(restaurant.id, payment.id);
      }
      continue;
    }
    try {
      const session = await getStripe().checkout.sessions.retrieve(payment.sessionId, undefined, {
        stripeAccount: restaurant.stripeAccountId,
      });
      if (session.status === "open" && session.expires_at * 1000 <= now) {
        await getStripe()
          .checkout.sessions.expire(payment.sessionId, undefined, {
            stripeAccount: restaurant.stripeAccountId,
          })
          .catch(() => {});
        if (payment.splitGroupId) await markBillShareFailed(restaurant.id, payment.id);
        else await expireBillPayment(restaurant.id, payment.id);
        continue;
      }
      await applyBillCheckoutSession(restaurant, session, baseUrl);
    } catch (error) {
      console.error(`Vérification du paiement ${payment.id} impossible:`, error);
    }
  }
}

/** Annule une part non payée d'un partage annoncé et libère ses centimes. */
export async function cancelBillShare(
  restaurant: Restaurant,
  paymentId: string,
  baseUrl: string,
): Promise<{ ok: true } | { error: string }> {
  const payment = await getBillPayment(restaurant.id, paymentId);
  if (!payment?.splitGroupId) return { error: "Part introuvable." };
  if (payment.status === "paye") return { error: "Cette part est déjà payée." };
  if (payment.status === "expire") return { error: "Cette part n'est plus réservée." };
  if (payment.sessionId && restaurant.stripeAccountId) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(payment.sessionId, undefined, {
        stripeAccount: restaurant.stripeAccountId,
      });
      if (session.payment_status === "paid") {
        await applyBillCheckoutSession(restaurant, session, baseUrl);
        return { error: "Cette part est déjà payée." };
      }
      if (session.status === "open") {
        await getStripe().checkout.sessions.expire(payment.sessionId, undefined, {
          stripeAccount: restaurant.stripeAccountId,
        });
      }
    } catch (error) {
      console.error(`Annulation de la part ${payment.id} impossible:`, error);
    }
  }
  const released = await releaseBillShare(restaurant.id, payment.id);
  if (!released) {
    const current = await getBillPayment(restaurant.id, payment.id);
    if (current?.status === "paye") return { error: "Cette part est déjà payée." };
  }
  return { ok: true };
}

/** Annule les parts encore dues d'un même partage. Celles déjà payées restent encaissées. */
export async function cancelSplitGroup(
  restaurant: Restaurant,
  groupId: string,
  baseUrl: string,
): Promise<{ ok: true } | { error: string }> {
  const shares = await listSplitGroup(restaurant.id, groupId);
  if (shares.length === 0) return { error: "Part introuvable." };
  for (const share of shares) {
    if (share.status === "paye" || share.status === "expire") continue;
    const result = await cancelBillShare(restaurant, share.id, baseUrl);
    if ("error" in result && result.error !== "Cette part est déjà payée.") return result;
  }
  return { ok: true };
}
