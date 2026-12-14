import { createHash } from "node:crypto";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getRestaurantBySlug, incrementGoogleReviewClicks } from "@/lib/repo";

export const dynamic = "force-dynamic";

const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|headless|lighthouse/i;

/** Compte un clic sur le bouton d'avis. Rien n'est gardé sur le visiteur. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT_PATTERN.test(userAgent)) {
    return new Response(null, { status: 204 });
  }

  const { slug } = await params;
  const visitor = createHash("sha256")
    .update(`${clientIp(request)}|${userAgent}`)
    .digest("hex")
    .slice(0, 24);
  if (!rateLimit(`google-review:${slug}:${visitor}`, 1, 30 * 60_000).allowed) {
    return new Response(null, { status: 204 });
  }

  const restaurant = await getRestaurantBySlug(slug);
  if (restaurant) await incrementGoogleReviewClicks(restaurant.id);
  return new Response(null, { status: 204 });
}
