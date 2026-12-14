import { guestOnlinePayment, validClientToken } from "@/lib/bill";
import { createSplitPlan } from "@/lib/bill-store";
import type { SplitPlanRequest } from "@/lib/bill-split";
import { DEMO_COUNTER_MESSAGE } from "@/lib/demo";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getRestaurantBySlug } from "@/lib/repo";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const ID = /^[A-Za-z0-9_-]{8,40}$/;

/**
 * Annonce toutes les parts (égales ou montants) avant qu'on les paie.
 * Chaque part sera un paiement Stripe distinct.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const limit = rateLimit(`bill-split:${slug}:${clientIp(request)}`, 10, 60_000);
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
  const orderId = typeof body.orderId === "string" ? body.orderId : null;
  const tableId = typeof body.tableId === "string" ? body.tableId : null;
  const scope =
    orderId && ID.test(orderId) ? { orderId } : tableId && ID.test(tableId) ? { tableId } : null;
  if (!scope) return Response.json({ error: "Addition introuvable." }, { status: 400 });

  const requestPlan = splitBody(body);
  if ("error" in requestPlan) return Response.json({ error: requestPlan.error }, { status: 400 });
  const clientToken = body.clientToken == null ? null : body.clientToken;
  if (clientToken != null && !validClientToken(clientToken)) {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const created = await createSplitPlan({
    restaurantId: restaurant.id,
    scope,
    request: requestPlan.request,
    clientToken,
    now: Date.now(),
  });
  if ("error" in created) {
    const missing = created.error === "Commande introuvable.";
    const conflict = /déjà|disponible|ouvert|partage|cours/i.test(created.error);
    return Response.json({ error: created.error }, { status: missing ? 404 : conflict ? 409 : 400 });
  }
  return Response.json({ ok: true, reused: created.reused });
}

function splitBody(body: {
  mode?: unknown;
  parts?: unknown;
  amountsCents?: unknown;
}): { request: SplitPlanRequest } | { error: string } {
  if (body.mode === "equal") {
    const parts = Number(body.parts);
    if (!Number.isInteger(parts)) return { error: "Nombre de parts invalide." };
    return { request: { mode: "equal", parts } };
  }
  if (body.mode === "amounts") {
    if (!Array.isArray(body.amountsCents)) return { error: "Indiquez entre 2 et 20 personnes." };
    const amountsCents = [];
    for (const value of body.amountsCents.slice(0, 19)) {
      const amount = Number(value);
      if (!Number.isInteger(amount)) return { error: "Montant invalide." };
      amountsCents.push(amount);
    }
    return { request: { mode: "amounts", amountsCents } };
  }
  return { error: "Mode de paiement invalide." };
}
