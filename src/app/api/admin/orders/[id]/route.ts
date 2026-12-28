import { requireSession } from "@/lib/auth";
import { kitchenOrder } from "@/lib/kitchen-order";
import { resolveBaseUrl } from "@/lib/base-url";
import { refundOrder } from "@/lib/payments";
import { getOrder, getRestaurantById, updateOrderStatus } from "@/lib/repo";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSession({ allowTeam: true });
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const status = body?.status as OrderStatus | undefined;
  if (!status || !ORDER_STATUSES.includes(status)) {
    return Response.json({ error: "Statut invalide." }, { status: 400 });
  }

  const expectedStatus = body?.expectedStatus as OrderStatus | undefined;
  if (expectedStatus !== undefined && !ORDER_STATUSES.includes(expectedStatus)) {
    return Response.json({ error: "Statut précédent invalide." }, { status: 400 });
  }
  const { restaurantId } = auth.session;
  const existing = await getOrder(restaurantId, id);
  if (!existing) {
    return Response.json({ error: "Commande introuvable." }, { status: 404 });
  }

  if (expectedStatus !== undefined && existing.status !== expectedStatus) {
    if (existing.status === status) return Response.json(auth.session.role === "team" ? kitchenOrder(existing, "team") : existing);
    return Response.json({ error: "Cette commande a changé sur un autre écran. Actualisez son statut." }, { status: 409 });
  }
  // Annuler une commande payée rembourse le client. Si Stripe refuse, la
  // commande reste active : on n'annule jamais sans avoir rendu l'argent.
  const capturedOnline =
    existing.paymentStatus === "paye" ||
    (existing.paymentStatus === "en_attente" && existing.paidAmount > 0);
  if (status === "annulee" && capturedOnline) {
    // Rembourser, c'est rendre l'argent du restaurant : décision du responsable.
    if (auth.session.role !== "owner") {
      return Response.json(
        { error: "Seul le responsable du restaurant peut annuler une commande payée." },
        { status: 403 },
      );
    }
    const restaurant = await getRestaurantById(restaurantId);
    try {
      const baseUrl = resolveBaseUrl(request.headers, null, new URL(request.url).origin);
      const refunded = restaurant ? await refundOrder(restaurant, existing, baseUrl) : null;
      if (!refunded) {
        return Response.json({ error: "Commande introuvable." }, { status: 404 });
      }
      return Response.json(refunded);
    } catch (error) {
      console.error(`Remboursement de la commande ${id} impossible:`, error);
      return Response.json(
        {
          error:
            "Le remboursement a échoué, la commande n'est pas annulée. Réessayez ou remboursez depuis votre tableau Stripe.",
        },
        { status: 502 },
      );
    }
  }

  const order = await updateOrderStatus(restaurantId, id, status, expectedStatus);
  if (!order) {
    return Response.json({ error: "Commande indisponible ou déjà modifiée. Actualisez son statut." }, { status: 409 });
  }
  return Response.json(auth.session.role === "team" ? kitchenOrder(order, "team") : order);
}
