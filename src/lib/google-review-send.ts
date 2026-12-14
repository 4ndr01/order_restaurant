import "server-only";
import { BRAND_NAME } from "./brand";
import { getBillPayment } from "./bill-store";
import { createId, ensureSchema, sql } from "./db";
import { EmailRejected, sendEmail } from "./email";
import {
  customerReviewUrl,
  planReviewInvite,
  readFindPlace,
  reviewInviteMessage,
  storedReviewUrl,
  writereviewUrl,
} from "./google-review";
import { getOrder, getRestaurantById, saveResolvedGooglePlace } from "./repo";
import type { Restaurant } from "./types";

/**
 * Invitation à laisser un avis, une fois par paiement, environ deux minutes
 * après la confirmation Stripe.
 *
 * Le webhook enregistre la ligne puis la confie à Resend avec `scheduled_at` :
 * l'envoi a lieu même si le service Render s'endort ou redémarre. Une clé
 * d'idempotence Resend et l'unicité de `payment_key` empêchent le doublon.
 * Si Resend n'a pas accepté le message, la ligne reste `pending` et le
 * prochain passage (cron, ou ouverture de l'espace) l'envoie.
 */

const PLACES_ENDPOINT = "https://maps.googleapis.com/maps/api/place/findplacefromtext/json";

export type PaidCheckout = {
  id: string;
  customerEmail: string | null;
  billPaymentId: string | null;
  orderId: string | null;
};

export type ReviewInviteRun = { due: number; sent: number; skipped: number; failed: number };

type InviteRow = {
  id: string;
  restaurant_id: string;
  payment_key: string;
  customer_email: string;
  review_url: string;
  send_after: Date;
};

export function placesLookupConfigured(
  env: string | undefined = process.env.GOOGLE_PLACES_API_KEY,
): boolean {
  return Boolean(env?.trim());
}

export async function scheduleGoogleReviewInvite(
  restaurant: Restaurant,
  checkout: PaidCheckout,
): Promise<void> {
  if (restaurant.isDemo || !restaurant.googleReviewsEnabled) return;
  if (!(await paymentRecorded(restaurant.id, checkout))) {
    console.error(
      `Avis Google: paiement ${checkout.id} non confirmé pour ${restaurant.slug}, invitation ignorée.`,
    );
    return;
  }

  const email = await payerEmail(restaurant.id, checkout);
  let reviewUrl = storedReviewUrl(restaurant);
  if (!reviewUrl) {
    const resolved = await resolvePlace(restaurant);
    reviewUrl = resolved.url;
    if (!reviewUrl) {
      console.error(`Avis Google: ${resolved.detail} (${restaurant.slug}), email non envoyé.`);
    }
  }

  const plan = planReviewInvite({
    isDemo: restaurant.isDemo,
    enabled: restaurant.googleReviewsEnabled,
    email,
    reviewUrl,
    now: new Date(),
  });
  if (!plan.send) {
    if (plan.reason !== "no-link") {
      console.error(
        `Avis Google: invitation non envoyée (${plan.reason}) pour ${restaurant.slug}, paiement ${checkout.id}.`,
      );
    }
    return;
  }

  const key = paymentKey(checkout);
  const inserted = await insertInvitation({
    restaurantId: restaurant.id,
    paymentKey: key,
    email: plan.email,
    reviewUrl: plan.reviewUrl,
    sendAt: plan.sendAt,
  });
  const id = inserted ?? (await pendingInvitationId(key));
  if (!id) return;
  await handOff(id);
}

/** Envoie les invitations dont l'heure est passée et que Resend n'a pas prises. */
export async function deliverDueReviewInvitations(scope?: {
  restaurantId?: string;
}): Promise<ReviewInviteRun> {
  await ensureSchema();
  await sql`
    UPDATE google_review_invitations
    SET status = 'pending', claimed_at = NULL
    WHERE status = 'sending'
      AND claimed_at < now() - interval '10 minutes'
      AND send_after <= now()
  `;

  const restaurantId = scope?.restaurantId;
  const rows = restaurantId
    ? await sql<{ id: string }[]>`
        SELECT id FROM google_review_invitations
        WHERE status = 'pending' AND send_after <= now() AND restaurant_id = ${restaurantId}
        ORDER BY send_after
        LIMIT 20
      `
    : await sql<{ id: string }[]>`
        SELECT id FROM google_review_invitations
        WHERE status = 'pending' AND send_after <= now()
        ORDER BY send_after
        LIMIT 20
      `;

  const report: ReviewInviteRun = { due: rows.length, sent: 0, skipped: 0, failed: 0 };
  for (const row of rows) {
    try {
      const outcome = await handOff(row.id);
      if (outcome === "sent") report.sent += 1;
      else if (outcome === "skipped") report.skipped += 1;
      else if (outcome === "failed") report.failed += 1;
    } catch (error) {
      report.failed += 1;
      console.error("Avis Google: envoi différé impossible:", error);
    }
  }
  return report;
}

async function resolvePlace(
  restaurant: Restaurant,
): Promise<{ url: string | null; detail: string }> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const city = restaurant.googleReviewCity?.trim() ?? "";
  if (!apiKey) {
    return {
      url: null,
      detail: "lien manquant et GOOGLE_PLACES_API_KEY absente",
    };
  }
  if (!city) {
    return { url: null, detail: "lien manquant et ville non renseignée" };
  }

  const endpoint = new URL(PLACES_ENDPOINT);
  endpoint.searchParams.set("input", `${restaurant.name} ${city}`.trim());
  endpoint.searchParams.set("inputtype", "textquery");
  endpoint.searchParams.set("fields", "place_id,name");
  endpoint.searchParams.set("language", "fr");
  endpoint.searchParams.set("key", apiKey);

  let response: Response;
  try {
    response = await fetch(endpoint, { signal: AbortSignal.timeout(4_000) });
  } catch (error) {
    console.error("Avis Google: Find Place injoignable:", error);
    throw error;
  }
  if (!response.ok) {
    throw new Error(`Avis Google: Find Place a répondu ${response.status}.`);
  }
  const read = readFindPlace(await response.json().catch(() => null));
  if ("miss" in read) {
    if (read.miss === "retry") throw new Error("Avis Google: Find Place n'a pas pu répondre.");
    return { url: null, detail: `aucun lieu trouvé pour « ${restaurant.name} » à ${city}` };
  }
  const url = writereviewUrl(read.placeId);
  await saveResolvedGooglePlace(restaurant.id, read.placeId, url);
  return { url, detail: "" };
}

async function paymentRecorded(restaurantId: string, checkout: PaidCheckout): Promise<boolean> {
  if (checkout.billPaymentId) {
    const payment = await getBillPayment(restaurantId, checkout.billPaymentId);
    return payment?.status === "paye";
  }
  if (checkout.orderId) {
    const order = await getOrder(restaurantId, checkout.orderId);
    return order?.paymentStatus === "paye";
  }
  return false;
}

async function payerEmail(restaurantId: string, checkout: PaidCheckout): Promise<string | null> {
  const direct = checkout.customerEmail?.trim();
  if (direct) return direct;
  if (checkout.billPaymentId) {
    const payment = await getBillPayment(restaurantId, checkout.billPaymentId);
    if (!payment) return null;
    for (const orderId of payment.orderIds) {
      const order = await getOrder(restaurantId, orderId);
      if (order?.customerEmail) return order.customerEmail;
    }
    return null;
  }
  if (checkout.orderId) {
    const order = await getOrder(restaurantId, checkout.orderId);
    return order?.customerEmail ?? null;
  }
  return null;
}

function paymentKey(checkout: PaidCheckout): string {
  if (checkout.billPaymentId) return `bill:${checkout.billPaymentId}`;
  if (checkout.orderId) return `order:${checkout.orderId}`;
  return `cs:${checkout.id}`;
}

async function insertInvitation(input: {
  restaurantId: string;
  paymentKey: string;
  email: string;
  reviewUrl: string;
  sendAt: Date;
}): Promise<string | null> {
  await ensureSchema();
  const rows = await sql<{ id: string }[]>`
    INSERT INTO google_review_invitations (
      id, restaurant_id, payment_key, customer_email, review_url, send_after
    ) VALUES (
      ${createId()}, ${input.restaurantId}, ${input.paymentKey}, ${input.email},
      ${input.reviewUrl}, ${input.sendAt}
    )
    ON CONFLICT (payment_key) DO NOTHING
    RETURNING id
  `;
  return rows[0]?.id ?? null;
}

async function pendingInvitationId(key: string): Promise<string | null> {
  const [row] = await sql<{ id: string; status: string }[]>`
    SELECT id, status FROM google_review_invitations WHERE payment_key = ${key}
  `;
  return row?.status === "pending" ? row.id : null;
}

type HandOff = "sent" | "skipped" | "busy" | "failed";

async function handOff(id: string): Promise<HandOff> {
  await ensureSchema();
  const [row] = await sql<InviteRow[]>`
    UPDATE google_review_invitations
    SET status = 'sending', claimed_at = now()
    WHERE id = ${id} AND status = 'pending'
    RETURNING id, restaurant_id, payment_key, customer_email, review_url, send_after
  `;
  if (!row) return "busy";

  const restaurant = await getRestaurantById(row.restaurant_id);
  if (!restaurant || restaurant.isDemo || !customerReviewUrl(restaurant)) {
    await sql`
      UPDATE google_review_invitations
      SET status = 'skipped', claimed_at = NULL
      WHERE id = ${row.id} AND status = 'sending'
    `;
    return "skipped";
  }

  const message = reviewInviteMessage({
    restaurantName: restaurant.name,
    reviewUrl: row.review_url,
    brand: BRAND_NAME,
  });
  const scheduled = row.send_after.getTime() > Date.now() + 15_000;
  try {
    const result = await sendEmail({
      to: row.customer_email,
      subject: message.subject,
      text: message.text,
      html: message.html,
      scheduledAt: scheduled ? row.send_after.toISOString() : undefined,
      idempotencyKey: `google-review-${row.payment_key.replace(/:/g, "-")}`,
    });
    await sql`
      UPDATE google_review_invitations
      SET status = 'sent', sent_at = now(), resend_email_id = ${result.id}, claimed_at = NULL
      WHERE id = ${row.id}
    `;
    return "sent";
  } catch (error) {
    await sql`
      UPDATE google_review_invitations
      SET status = 'pending', claimed_at = NULL
      WHERE id = ${row.id} AND status = 'sending'
    `;
    if (error instanceof EmailRejected && error.status < 500) {
      console.error(`Avis Google: Resend a refusé l'invitation ${row.payment_key}:`, error.message);
      return "failed";
    }
    if (error instanceof Error && error.message.includes("RESEND_API_KEY manquant")) {
      console.error(`Avis Google: ${error.message}`);
      return "failed";
    }
    throw error;
  }
}
