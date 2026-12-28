import { resolveBaseUrl } from "@/lib/base-url";
import { loadGuestRestaurant } from "@/lib/demo-seed";
import { sendOrderReceipt } from "@/lib/order-receipt";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { createOrder, listOrders, purgeExpiredDemoOrders } from "@/lib/repo";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

// Volontairement large : tous les clients du wifi d'une salle partagent la
// même adresse IP, donc un coup de feu doit passer sans encombre. Seul l'abus
// automatisé évident est arrêté.
const MAX_ORDERS = 30;
const WINDOW_MS = 60_000;

const MAX_DEMO_READS = 60;

/** Cuisine publique de la démo : pas d'email client, pas d'autre restaurant. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const limit = rateLimit(`demo-orders:${slug}:${clientIp(request)}`, MAX_DEMO_READS, WINDOW_MS);
  if (!limit.allowed) {
    return tooManyRequests(limit.retryAfterSeconds, "Trop de rafraîchissements. Patientez un instant.");
  }
  const restaurant = await loadGuestRestaurant(slug);
  if (!restaurant?.isDemo) {
    return Response.json({ error: "Restaurant introuvable." }, { status: 404 });
  }
  await purgeExpiredDemoOrders(restaurant.id);
  const orders = await listOrders(restaurant.id);
  return Response.json({
    orders: orders.map((order) => ({ ...order, customerEmail: null })),
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const limit = rateLimit(`orders:${slug}:${clientIp(request)}`, MAX_ORDERS, WINDOW_MS);
  if (!limit.allowed) {
    return tooManyRequests(
      limit.retryAfterSeconds,
      "Trop de commandes envoyées coup sur coup. Patientez un instant avant de réessayer.",
    );
  }
  const restaurant = await loadGuestRestaurant(slug);
  if (!restaurant) {
    return Response.json({ error: "Restaurant introuvable." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  // Compatible avec les clients ouverts avant le déploiement. Une nouvelle
  // tentative doit fournir la même clé aléatoire, jamais un identifiant prévisible.
  const requestKey = request.headers.get("Idempotency-Key");
  if (requestKey !== null && !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestKey)) {
    return Response.json({ error: "Identifiant de tentative invalide." }, { status: 400 });
  }
  const lines = Array.isArray(body.lines) ? body.lines : [];
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 300) : "";
  const tableId = typeof body.tableId === "string" && body.tableId ? body.tableId : null;

  const rawEmail = restaurant.isDemo
    ? ""
    : typeof body.customerEmail === "string"
      ? body.customerEmail.trim()
      : "";
  if (rawEmail && (rawEmail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail))) {
    return Response.json({ error: "Adresse email invalide." }, { status: 400 });
  }
  const customerEmail = rawEmail ? rawEmail.toLowerCase() : null;

  const paymentRequired = !restaurant.isDemo && restaurant.onlinePayment && isStripeConfigured();
  const result = await createOrder(restaurant.id, {
    tableId,
    note,
    lines,
    customerEmail,
    paymentRequired,
    requestKey: requestKey ?? undefined,
  });
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.conflict ? 409 : result.closed ? 403 : 400 });
  }

  const { replayed, ...order } = result;
  if (replayed) return Response.json(order, { status: 200 });

  const baseUrl = resolveBaseUrl(request.headers, null, new URL(request.url).origin);

  // Paiement en ligne : la page suivante choisit le pourboire et, s'il y a
  // lieu, la part de l'addition. La cuisine ne voit la commande qu'une fois
  // le total encaissé, et le reçu part à ce moment-là.

  if (result.customerEmail && !restaurant.isDemo && !paymentRequired) {
    try {
      await sendOrderReceipt(
        result,
        restaurant.name,
        `${baseUrl}/r/${slug}/commande/${result.id}`,
      );
    } catch (error) {
      // La commande est passée : un envoi d'email raté ne doit jamais la faire
      // échouer côté client, il part simplement dans les logs.
      console.error("Envoi du récapitulatif de commande impossible:", error);
    }
  }

  return Response.json(order, { status: 201 });
}
