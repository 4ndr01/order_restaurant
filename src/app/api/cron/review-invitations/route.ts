import { deliverDueReviewInvitations } from "@/lib/google-review-send";
import { cronSecretMatches, readCronSecret } from "@/lib/trial-email";

export const dynamic = "force-dynamic";

/**
 * Rattrapage des invitations d'avis que Resend n'a pas acceptées à l'heure
 * du paiement. Le chemin normal n'attend pas cet appel : le webhook programme
 * l'envoi chez Resend pour deux minutes plus tard.
 *
 * Le même secret que les emails de fin d'essai (`CRON_SECRET`). Le passage
 * quotidien de /api/cron/trial-emails vide aussi cette file.
 */
export async function POST(request: Request) {
  const configured = process.env.CRON_SECRET;
  if (!configured?.trim()) {
    console.error("CRON_SECRET manquant : /api/cron/review-invitations refuse l'appel.");
  }
  if (!cronSecretMatches(readCronSecret(request.headers), configured)) {
    return Response.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
    const report = await deliverDueReviewInvitations();
    return Response.json({ ok: true, ...report });
  } catch (error) {
    console.error("Envoi des invitations d'avis impossible:", error);
    return Response.json({ error: "Envoi impossible." }, { status: 500 });
  }
}
