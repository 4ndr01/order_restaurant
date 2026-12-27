import { accessForRestaurant } from "@/lib/access";
import { requireSession } from "@/lib/auth";
import { ownerVerification } from "@/lib/email-verification";
import { acquireMenuAiSlot, extractMenuWithMistral, menuAiConfigured, menuAiRateLimit, MenuAiError, prepareMenuDocument, readMenuDocument } from "@/lib/mistral-menu-import";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getRestaurantById } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Extraction uniquement : aucune création de plat, de fichier ou de catégorie dans Neon. */
export async function POST(request: Request) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;
  if (!menuAiConfigured()) return Response.json({ error: "L'import IA n'est pas disponible." }, { status: 503 });
  if (request.headers.get("x-menu-import-consent") !== "yes") {
    return Response.json({ error: "Confirmez l'envoi du fichier à Mistral AI pour l'analyse." }, { status: 400 });
  }
  const [verification, restaurant] = await Promise.all([
    ownerVerification(auth.session.ownerId), getRestaurantById(auth.session.restaurantId),
  ]);
  if (!verification?.verified) return Response.json({ error: "Confirmez votre email avant d'utiliser l'import IA." }, { status: 403 });
  if (!restaurant || restaurant.isDemo || !accessForRestaurant(restaurant).acceptsOrders) {
    return Response.json({ error: "L'import IA est réservé aux restaurants en essai ou abonnés." }, { status: 403 });
  }
  const throttle = rateLimit(`menu-ai-upload:${auth.session.restaurantId}`, 6, 60_000);
  if (!throttle.allowed) return tooManyRequests(throttle.retryAfterSeconds, "Trop de fichiers envoyés. Réessayez dans un instant.");
  const release = acquireMenuAiSlot();
  if (!release) return tooManyRequests(15, "Le service IA est occupé, réessayez dans un instant.");
  try {
    const prepared = await prepareMenuDocument(await readMenuDocument(request));
    const limit = menuAiRateLimit(auth.session.restaurantId);
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds, "Limite d'analyses IA atteinte. Réessayez plus tard ou utilisez le CSV.");
    const result = await extractMenuWithMistral(prepared, process.env.MISTRAL_API_KEY!.trim());
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof MenuAiError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "L'analyse IA n'a pas abouti." }, { status: 500 });
  } finally { release(); }
}
