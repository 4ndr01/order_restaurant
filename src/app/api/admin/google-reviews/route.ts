import { requireSession } from "@/lib/auth";
import { parseReviewInput } from "@/lib/google-review";
import { placesLookupConfigured } from "@/lib/google-review-send";
import { getRestaurantById, setGoogleReviewSettings } from "@/lib/repo";
import type { Restaurant } from "@/lib/types";

export const dynamic = "force-dynamic";

const CITY_MAX = 80;

function payload(restaurant: Restaurant) {
  return {
    enabled: restaurant.googleReviewsEnabled,
    link: restaurant.googleReviewUrl ?? "",
    city: restaurant.googleReviewCity ?? "",
    clicks: restaurant.googleReviewClicks,
    lookupAvailable: placesLookupConfigured(),
    isDemo: restaurant.isDemo,
  };
}

/** Enregistre le lien d'avis, l'interrupteur et la ville. Réservé au responsable. */
export async function PATCH(request: Request) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.enabled !== "boolean" || typeof body.link !== "string") {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }
  if (typeof body.city !== "string") {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }
  const city = body.city.trim();
  if (city.length > CITY_MAX) {
    return Response.json({ error: "La ville doit faire 80 caractères au plus." }, { status: 400 });
  }

  let reviewUrl: string | null = null;
  let placeId: string | null = null;
  if (body.link.trim()) {
    const parsed = parseReviewInput(body.link);
    if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });
    reviewUrl = parsed.url;
    placeId = parsed.placeId;
  }

  const restaurant = await getRestaurantById(auth.session.restaurantId);
  if (!restaurant) return Response.json({ error: "Restaurant introuvable." }, { status: 404 });

  const updated = await setGoogleReviewSettings(restaurant.id, {
    enabled: body.enabled,
    reviewUrl,
    placeId,
    city: city || null,
  });
  if (!updated) return Response.json({ error: "Restaurant introuvable." }, { status: 404 });
  return Response.json(payload(updated));
}
