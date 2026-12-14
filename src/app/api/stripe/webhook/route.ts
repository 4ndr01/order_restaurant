import { resolveBaseUrl } from "@/lib/base-url";
import {
  claimStripeWebhookEvent,
  finishStripeWebhookEvent,
  releaseStripeWebhookEvent,
} from "@/lib/bill-store";
import {
  applyPlatformSubscriptionCheckout,
  syncPlatformInvoicePaymentFailed,
  syncPlatformSubscription,
} from "@/lib/billing";
import { scheduleGoogleReviewInvite } from "@/lib/google-review-send";
import {
  applyAccountUpdate,
  applyBillCheckoutSession,
  applyCheckoutSession,
  failBillCheckoutSession,
} from "@/lib/payments";
import { getRestaurantById } from "@/lib/repo";
import type { Restaurant } from "@/lib/types";
import { webhookSecrets } from "@/lib/stripe";
import { constructEventWithSecrets } from "@/lib/webhook-signature";

export const dynamic = "force-dynamic";

/**
 * Notifications Stripe signées. Deux endpoints, la même URL : Stripe n'écoute
 * qu'une origine par endpoint. Adresse canonique :
 * https://wegood.kim/api/stripe/webhook. L'hôte onrender.com reste accepté
 * (aucune redirection sur `/api`) tant que le tableau de bord Stripe pointe
 * encore vers lui.
 * - STRIPE_WEBHOOK_SECRET : comptes connectés (`event.account` renseigné),
 *   paiement des commandes et inscription Connect.
 * - STRIPE_WEBHOOK_SECRET_PLATFORM : compte plateforme (pas de `event.account`),
 *   abonnement des restaurants.
 * Une réponse en erreur fait que Stripe renvoie le message plus tard.
 */
export async function POST(request: Request) {
  const secrets = webhookSecrets();
  if (secrets.length === 0) {
    console.error(
      "Aucun secret de webhook Stripe : STRIPE_WEBHOOK_SECRET (comptes connectés) " +
        "ou STRIPE_WEBHOOK_SECRET_PLATFORM (abonnement).",
    );
    return Response.json({ error: "Webhook non configuré." }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Signature manquante." }, { status: 400 });
  }

  // Le corps doit rester exactement celui envoyé par Stripe pour que la
  // signature corresponde : on le lit en texte brut, sans le parser.
  const event = constructEventWithSecrets(await request.text(), signature, secrets);
  if (!event) {
    return Response.json({ error: "Signature invalide." }, { status: 400 });
  }

  const claim = await claimStripeWebhookEvent(event.id, event.type);
  if (claim === "duplicate") return Response.json({ received: true });
  if (claim === "busy") {
    return Response.json({ error: "Notification déjà en cours de traitement." }, { status: 500 });
  }

  try {
    await dispatchStripeEvent(event, request);
    await finishStripeWebhookEvent(event.id);
  } catch (error) {
    await releaseStripeWebhookEvent(event.id);
    console.error(`Notification Stripe ${event.id} non appliquée:`, error);
    return Response.json({ error: "Traitement impossible." }, { status: 500 });
  }

  return Response.json({ received: true });
}

async function dispatchStripeEvent(
  event: NonNullable<ReturnType<typeof constructEventWithSecrets>>,
  request: Request,
): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      const session = event.data.object;
      if (!event.account) {
        // Compte plateforme. Les commandes, elles, sont payées sur le compte
        // connecté du restaurant et portent `event.account`.
        if (
          session.mode === "subscription" &&
          event.type !== "checkout.session.expired" &&
          event.type !== "checkout.session.async_payment_failed"
        ) {
          await applyPlatformSubscriptionCheckout(session);
        }
        break;
      }
      const restaurantId = session.metadata?.restaurant_id;
      const restaurant = restaurantId ? await getRestaurantById(restaurantId) : null;
      // Le paiement doit venir du compte Stripe de ce restaurant précis : un
      // autre compte connecté ne peut pas valider les commandes d'un voisin.
      if (!restaurant || restaurant.stripeAccountId !== event.account) {
        console.error(`Notification Stripe ${event.id} sans restaurant correspondant, ignorée.`);
        break;
      }
      const baseUrl = resolveBaseUrl(request.headers, null, new URL(request.url).origin);
      if (session.metadata?.bill_payment_id) {
        if (event.type === "checkout.session.async_payment_failed") {
          await failBillCheckoutSession(restaurant, session);
        } else {
          await applyBillCheckoutSession(restaurant, session, baseUrl);
          await scheduleReviewAfterPayment(restaurant, session);
        }
      } else if (event.type !== "checkout.session.async_payment_failed") {
        await applyCheckoutSession(restaurant, session, baseUrl);
        await scheduleReviewAfterPayment(restaurant, session);
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      if (event.account) break;
      await syncPlatformSubscription(event.data.object.id, event.data.object);
      break;
    }
    case "invoice.payment_failed": {
      if (event.account) break;
      await syncPlatformInvoicePaymentFailed(event.data.object);
      break;
    }
    case "account.updated":
      if (!event.account) break;
      await applyAccountUpdate(event.data.object);
      break;
    default:
      break;
  }
}

/**
 * Une invitation par paiement confirmé. Le claim du webhook
 * (stripe_webhook_events) et la clé de paiement empêchent le doublon si
 * Stripe renvoie la même notification, ou une seconde une fois le paiement
 * asynchrone confirmé.
 */
async function scheduleReviewAfterPayment(
  restaurant: Restaurant,
  session: {
    id: string;
    status: string | null;
    payment_status: string | null;
    customer_email: string | null;
    customer_details: { email?: string | null } | null;
    metadata: { bill_payment_id?: string; order_id?: string } | null;
  },
): Promise<void> {
  if (session.status !== "complete" || session.payment_status !== "paid") return;
  await scheduleGoogleReviewInvite(restaurant, {
    id: session.id,
    customerEmail: session.customer_details?.email ?? session.customer_email ?? null,
    billPaymentId: session.metadata?.bill_payment_id ?? null,
    orderId: session.metadata?.order_id ?? null,
  });
}
