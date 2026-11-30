import { requireSession } from "@/lib/auth";
import { getRestaurantById, setTipsEnabled } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** Active ou coupe le pourboire. Désactivé par défaut, réservé au responsable. */
export async function PATCH(request: Request) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.enabled !== "boolean") {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const restaurant = await getRestaurantById(auth.session.restaurantId);
  if (!restaurant) return Response.json({ error: "Restaurant introuvable." }, { status: 404 });
  if (restaurant.isDemo) {
    return Response.json(
      { error: "La démonstration n'encaisse pas en ligne." },
      { status: 403 },
    );
  }

  const updated = await setTipsEnabled(restaurant.id, body.enabled);
  return Response.json({ tipsEnabled: updated?.tipsEnabled ?? body.enabled });
}
