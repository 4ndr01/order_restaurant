import { requireSession } from "@/lib/auth";
import { getRestaurantById } from "@/lib/repo";
import { analyticsAllowed, getAnalytics, periodFor } from "@/lib/premium-analytics";
import { signals } from "@/lib/sales-insights";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;
  if (request.headers.get("x-wgk-action") !== "analyse")
    return Response.json({ error: "Action non autorisée." }, { status: 403 });
  const restaurant = await getRestaurantById(auth.session.restaurantId);
  if (!restaurant || !analyticsAllowed(restaurant))
    return Response.json({ error: "Accès aux analyses requis." }, { status: 403 });
  const key = process.env.MISTRAL_API_KEY?.trim();
  if (!key) return Response.json({ error: "IA indisponible." }, { status: 503 });
  const quota = rateLimit("sales-advice:" + restaurant.id, 5, 3600000);
  if (!quota.allowed) return Response.json({ error: "Limite atteinte. Réessayez plus tard." }, { status: 429 });
  const days = periodFor(new URL(request.url).searchParams.get("jours") ?? undefined);
  const report = await getAnalytics(restaurant, days);
  if (!report || !report.current.count) return Response.json({ error: "Aucune vente à analyser." }, { status: 422 });
  try {
    const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(12000),
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistral-small-latest", max_tokens: 260, temperature: 0.2,
        messages: [
          { role: "system", content: "En français, propose au restaurateur deux actions concrètes à tester au prochain service. Deux paragraphes courts, sans Markdown, 75 mots maximum. Appuie chaque idée sur un chiffre fourni. Variation par rapport à la période précédente de même durée. Ignore les valeurs nulles. Ne déduis ni cause ni bénéfice garanti, n’invente aucun chiffre ou plat." },
          { role: "user", content: JSON.stringify(signals(report)) },
        ],
      }),
    });
    if (response.ok) {
      const result = await response.json();
      const advice = result.choices?.[0]?.message?.content;
      if (typeof advice === "string" && advice.trim())
        return Response.json({ advice: advice.trim() }, { headers: { "Cache-Control": "private, no-store" } });
    }
  } catch {
    // Le conseil local reste affiché. Ne jamais journaliser la clé ou les ventes.
  }
  return Response.json({ error: "Conseils IA indisponibles pour le moment." }, { status: 503 });
}
