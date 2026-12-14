import {
  buildPublicBill,
  guestOnlinePayment,
  validClientToken,
  type ShareRequest,
} from "@/lib/bill";
import { publicSplitShares, type ShareView } from "@/lib/bill-split";
import type { StoredBillPayment } from "@/lib/bill-store";
import {
  expireBillPayment,
  getBillPayment,
  loadBillSnapshot,
  reserveBillPayment,
  sweepAbandonedOnlineOrders,
  toBillPaymentInput,
  type BillScope,
} from "@/lib/bill-store";
import { resolveBaseUrl } from "@/lib/base-url";
import { customerReviewUrl } from "@/lib/google-review";
import { DEMO_COUNTER_MESSAGE } from "@/lib/demo";
import { OrderingClosedError } from "@/lib/access";
import { createBillCheckout, syncBillPayments } from "@/lib/payments";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getRestaurantBySlug } from "@/lib/repo";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const ID = /^[A-Za-z0-9_-]{8,40}$/;

function scopeFrom(orderId: string | null, tableId: string | null): BillScope | null {
  if (orderId && ID.test(orderId)) return { orderId };
  if (tableId && ID.test(tableId)) return { tableId };
  return null;
}

function scopeKey(scope: BillScope): string {
  return "orderId" in scope ? `order:${scope.orderId}` : `table:${scope.tableId}`;
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) return Response.json({ error: "Restaurant introuvable." }, { status: 404 });
  if (!guestOnlinePayment(restaurant) || !isStripeConfigured()) {
    return Response.json(
      { error: restaurant.isDemo ? DEMO_COUNTER_MESSAGE : "Le règlement se fait en salle." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const scope = scopeFrom(url.searchParams.get("order"), url.searchParams.get("table"));
  if (!scope) return Response.json({ error: "Addition introuvable." }, { status: 400 });

  const read = rateLimit(`bill:${slug}:${clientIp(request)}`, 120, 60_000);
  if (!read.allowed) {
    return tooManyRequests(read.retryAfterSeconds, "Trop de rafraîchissements. Patientez un instant.");
  }

  let snapshot = await loadBillSnapshot(restaurant.id, scope);
  if (!snapshot) return Response.json({ error: "Addition introuvable." }, { status: 404 });

  if (rateLimit(`bill-sync:${scopeKey(scope)}`, 1, 5_000).allowed) {
    try {
      const baseUrl = resolveBaseUrl(request.headers, null, url.origin);
      const openIds = snapshot.orders
        .filter((order) => order.paymentStatus === "en_attente")
        .map((order) => order.id);
      await syncBillPayments(restaurant, openIds, baseUrl);
      await sweepAbandonedOnlineOrders(restaurant.id);
      snapshot = (await loadBillSnapshot(restaurant.id, scope)) ?? snapshot;
    } catch (error) {
      console.error("Actualisation de l'addition impossible:", error);
    }
  }

  const bill = buildPublicBill({
    tipsEnabled: restaurant.tipsEnabled,
    orders: snapshot.orders,
    payments: snapshot.payments.map(toBillPaymentInput),
    now: Date.now(),
  });
  return Response.json({
    ...bill,
    otherOpenOrders: snapshot.otherOpenOrders,
    googleReviewUrl: customerReviewUrl(restaurant),
    shares: publicSplitShares(snapshot.payments.map(toShareView)),
  });
}

function toShareView(payment: StoredBillPayment): ShareView {
  return {
    id: payment.id,
    amountCents: payment.amountCents,
    tipCents: payment.tipCents,
    status: payment.status,
    shareKind: payment.shareKind,
    equalParts: payment.equalParts,
    shareIndex: payment.shareIndex,
    splitGroupId: payment.splitGroupId,
    tableName: payment.tableName,
  };
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const limit = rateLimit(`bill-pay:${slug}:${clientIp(request)}`, 20, 60_000);
  if (!limit.allowed) {
    return tooManyRequests(limit.retryAfterSeconds, "Trop de tentatives. Patientez un instant.");
  }

  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) return Response.json({ error: "Restaurant introuvable." }, { status: 404 });
  if (!guestOnlinePayment(restaurant) || !isStripeConfigured()) {
    return Response.json(
      { error: restaurant.isDemo ? DEMO_COUNTER_MESSAGE : "Le règlement se fait en salle." },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }
  const scope = scopeFrom(
    typeof body.orderId === "string" ? body.orderId : null,
    typeof body.tableId === "string" ? body.tableId : null,
  );
  if (!scope) return Response.json({ error: "Addition introuvable." }, { status: 400 });

  const share = shareRequest(body);
  if ("error" in share) return Response.json({ error: share.error }, { status: 400 });
  const tipPercent = body.tipPercent == null ? null : Number(body.tipPercent);
  const tipCents = body.tipCents == null ? null : Number(body.tipCents);
  if (tipPercent != null && !Number.isInteger(tipPercent)) {
    return Response.json({ error: "Pourboire invalide." }, { status: 400 });
  }
  if (tipCents != null && !Number.isInteger(tipCents)) {
    return Response.json({ error: "Pourboire invalide." }, { status: 400 });
  }
  const clientToken = body.clientToken == null ? null : body.clientToken;
  if (clientToken != null && !validClientToken(clientToken)) {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const reserved = await reserveBillPayment({
    restaurantId: restaurant.id,
    scope,
    request: share.request,
    tipsEnabled: restaurant.tipsEnabled,
    tipPercent,
    tipCustomCents: tipCents,
    clientToken,
    now: Date.now(),
  });
  if ("error" in reserved) {
    const missing = reserved.error === "Commande introuvable.";
    const conflict = /déjà|disponible|ouvert|quantité|Sélectionnez/i.test(reserved.error);
    return Response.json({ error: reserved.error }, { status: missing ? 404 : conflict ? 409 : 400 });
  }

  try {
    const baseUrl = resolveBaseUrl(request.headers, null, new URL(request.url).origin);
    const checkoutUrl = await createBillCheckout(
      restaurant,
      reserved.payment,
      baseUrl,
      "orderId" in scope ? scope.orderId : null,
    );
    if (!checkoutUrl) return Response.json({ settled: true });
    return Response.json({ checkoutUrl });
  } catch (error) {
    if (!reserved.reused) {
      const current = await getBillPayment(restaurant.id, reserved.payment.id);
      if (current && !current.sessionId) await expireBillPayment(restaurant.id, current.id);
    }
    if (error instanceof OrderingClosedError) {
      return Response.json({ error: error.message }, { status: 403 });
    }
    console.error("Ouverture du paiement impossible:", error);
    return Response.json(
      { error: "Le paiement en ligne est momentanément indisponible. Réessayez dans un instant." },
      { status: 502 },
    );
  }
}

function shareRequest(body: {
  mode?: unknown;
  parts?: unknown;
  items?: unknown;
}): { request: ShareRequest } | { error: string } {
  if (body.mode === "full") return { request: { mode: "full" } };
  if (body.mode === "equal") {
    const parts = Number(body.parts);
    if (!Number.isInteger(parts)) return { error: "Nombre de parts invalide." };
    return { request: { mode: "equal", parts } };
  }
  if (body.mode === "items") {
    if (!Array.isArray(body.items)) return { error: "Sélectionnez au moins un article." };
    const items = [];
    for (const item of body.items.slice(0, 50)) {
      if (!item || typeof item !== "object") return { error: "Article invalide." };
      const row = item as { orderId?: unknown; lineIndex?: unknown; quantity?: unknown };
      if (typeof row.orderId !== "string" || !ID.test(row.orderId)) {
        return { error: "Article invalide." };
      }
      const lineIndex = Number(row.lineIndex);
      const quantity = Number(row.quantity);
      if (!Number.isInteger(lineIndex) || lineIndex < 0 || lineIndex > 80) {
        return { error: "Article invalide." };
      }
      if (!Number.isInteger(quantity)) return { error: "Quantité invalide." };
      items.push({ orderId: row.orderId, lineIndex, quantity });
    }
    return { request: { mode: "items", items } };
  }
  return { error: "Mode de paiement invalide." };
}
