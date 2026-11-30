import { requireSession } from "@/lib/auth";
import { issueVerificationToken, ownerVerification, sendVerificationEmail } from "@/lib/email-verification";
import { getOwnerEmail } from "@/lib/repo";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  const ipLimit = rateLimit(`verify-resend:${clientIp(request)}`, 5, 60 * 60_000);
  if (!ipLimit.allowed) {
    return tooManyRequests(ipLimit.retryAfterSeconds, "Trop de demandes. Patientez un moment.");
  }
  const accountLimit = rateLimit(`verify-resend-owner:${auth.session.ownerId}`, 3, 60 * 60_000);
  if (!accountLimit.allowed) {
    return tooManyRequests(
      accountLimit.retryAfterSeconds,
      "Un lien a déjà été envoyé. Patientez avant d'en redemander un.",
    );
  }

  const status = await ownerVerification(auth.session.ownerId);
  if (!status) {
    return Response.json({ error: "Compte introuvable." }, { status: 404 });
  }
  if (status.verified) {
    return Response.json({ ok: true, alreadyVerified: true });
  }

  const email = await getOwnerEmail(auth.session.restaurantId, auth.session.ownerId);
  if (!email) {
    return Response.json({ error: "Compte introuvable." }, { status: 404 });
  }

  try {
    const token = await issueVerificationToken(auth.session.ownerId);
    await sendVerificationEmail({
      to: email,
      token,
      headers: request.headers,
      origin: new URL(request.url).origin,
    });
  } catch (error) {
    console.error("Renvoi de l'email de vérification impossible:", error);
    return Response.json(
      { error: "L'envoi a échoué. Réessayez dans un moment." },
      { status: 503 },
    );
  }

  return Response.json({ ok: true });
}
