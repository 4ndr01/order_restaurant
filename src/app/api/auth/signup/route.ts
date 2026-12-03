import { setSessionCookie, signup } from "@/lib/auth";
import { issueVerificationToken, sendVerificationEmail } from "@/lib/email-verification";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  if (body.dpaAccepted !== true) {
    return Response.json(
      { error: "Acceptez l'accord de sous-traitance pour créer le restaurant." },
      { status: 400 },
    );
  }

  const result = await signup({
    restaurantName: typeof body.restaurantName === "string" ? body.restaurantName : "",
    slug: typeof body.slug === "string" ? body.slug : "",
    email: typeof body.email === "string" ? body.email : "",
    password: typeof body.password === "string" ? body.password : "",
    dpaAccepted: true,
  });

  if ("error" in result) {
    return Response.json({ error: result.error }, { status: 400 });
  }

  await setSessionCookie(result.session);

  // L'échec d'envoi n'empêche pas l'inscription : l'espace et l'essai
  // s'ouvrent tout de suite, le bandeau proposera de renvoyer le lien.
  const email = (typeof body.email === "string" ? body.email : "").trim().toLowerCase().slice(0, 120);
  try {
    const token = await issueVerificationToken(result.session.ownerId);
    await sendVerificationEmail({
      to: email,
      token,
      headers: request.headers,
      origin: new URL(request.url).origin,
    });
  } catch (error) {
    console.error("Envoi de l'email de vérification impossible:", error);
  }

  return Response.json({ slug: result.restaurant.slug }, { status: 201 });
}
