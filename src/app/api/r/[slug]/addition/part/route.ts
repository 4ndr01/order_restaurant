import { OrderingClosedError } from "@/lib/access";
import { guestOnlinePayment, resolveTip } from "@/lib/bill";
import { getBillPayment } from "@/lib/bill-store";
import { resolveBaseUrl } from "@/lib/base-url";
import { DEMO_COUNTER_MESSAGE } from "@/lib/demo";
import { cancelBillShare, cancelSplitGroup, createBillCheckout } from "@/lib/payments";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getRestaurantBySlug } from "@/lib/repo";
import { isStripeConfigured } from "@/lib/stripe";
import type { Restaurant } from "@/lib/types";

export const dynamic = "force-dynamic";

const ID = /^[A-Za-z0-9_-]{8,40}$/;

/**
 * Paie ou annule une part déjà annoncée. Le pourboire, s'il est choisi,
 * est celui de la personne qui paie cette part — pas celui des autres.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const limit = rateLimit(`bill-share:${slug}:${clientIp(request)}`, 20, 60_000);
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

  const baseUrl = resolveBaseUrl(request.headers, null, new URL(request.url).origin);
  if (body.action === "cancel") {
    return cancel(restaurant, body, baseUrl);
  }

  const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
  if (!ID.test(paymentId)) return Response.json({ error: "Part introuvable." }, { status: 404 });
  const payment = await getBillPayment(restaurant.id, paymentId);
  if (!payment?.splitGroupId) return Response.json({ error: "Part introuvable." }, { status: 404 });
  if (payment.status === "paye") {
    return Response.json({ error: "Cette part est déjà payée." }, { status: 409 });
  }
  if (payment.status === "expire") {
    return Response.json({ error: "Cette part n'est plus réservée." }, { status: 409 });
  }

  const tipPercent = body.tipPercent == null ? null : Number(body.tipPercent);
  const tipCents = body.tipCents == null ? null : Number(body.tipCents);
  if (tipPercent != null && !Number.isInteger(tipPercent)) {
    return Response.json({ error: "Pourboire invalide." }, { status: 400 });
  }
  if (tipCents != null && !Number.isInteger(tipCents)) {
    return Response.json({ error: "Pourboire invalide." }, { status: 400 });
  }
  const tip = resolveTip({
    tipsEnabled: restaurant.tipsEnabled,
    baseCents: payment.amountCents,
    percent: tipPercent,
    customCents: tipCents,
  });
  if ("error" in tip) return Response.json({ error: tip.error }, { status: 400 });

  try {
    const checkoutUrl = await createBillCheckout(restaurant, payment, baseUrl, null, {
      tipCents: tip.tipCents,
    });
    if (!checkoutUrl) return Response.json({ ok: true });
    return Response.json({ checkoutUrl });
  } catch (error) {
    if (error instanceof OrderingClosedError) {
      return Response.json({ error: error.message }, { status: 403 });
    }
    console.error("Ouverture de la part impossible:", error);
    const message = error instanceof Error ? error.message : "";
    if (message === "Cette part n'est plus disponible.") {
      return Response.json({ error: message }, { status: 409 });
    }
    return Response.json(
      { error: "Le paiement en ligne est momentanément indisponible. Réessayez dans un instant." },
      { status: 502 },
    );
  }
}

async function cancel(
  restaurant: Restaurant,
  body: { paymentId?: unknown; groupId?: unknown },
  baseUrl: string,
): Promise<Response> {
  if (typeof body.groupId === "string" && ID.test(body.groupId)) {
    const result = await cancelSplitGroup(restaurant, body.groupId, baseUrl);
    if ("error" in result) {
      const status = result.error === "Part introuvable." ? 404 : 409;
      return Response.json({ error: result.error }, { status });
    }
    return Response.json({ ok: true });
  }
  const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
  if (!ID.test(paymentId)) return Response.json({ error: "Part introuvable." }, { status: 404 });
  const result = await cancelBillShare(restaurant, paymentId, baseUrl);
  if ("error" in result) {
    const status = result.error === "Part introuvable." ? 404 : 409;
    return Response.json({ error: result.error }, { status });
  }
  return Response.json({ ok: true });
}
