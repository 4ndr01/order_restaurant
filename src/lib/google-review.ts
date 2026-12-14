/**
 * Avis Google : lecture du lien collé par le restaurateur, décision d'envoi,
 * et texte de l'email. Aucun accès réseau ni base : testable tel quel.
 *
 * Le lien ouvert par le client est soit l'URL d'avis collée, soit
 * https://search.google.com/local/writereview?placeid=… construit à partir
 * du Place ID. On n'accepte que des hôtes Google : le bouton et l'email
 * ne doivent pas pouvoir pointer ailleurs.
 */

export const REVIEW_INVITE_DELAY_MS = 2 * 60 * 1000;

const PLACE_ID = /^ChI[A-Za-z0-9_-]{8,240}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_URL_LENGTH = 500;
const MAX_EMAIL_LENGTH = 120;

export const INVALID_REVIEW_LINK =
  "Collez un lien d'avis Google (https://g.page/r/…/review ou https://search.google.com/local/writereview?placeid=…) ou un identifiant de lieu (Place ID).";

export function isPlaceId(value: string): boolean {
  return PLACE_ID.test(value);
}

export function writereviewUrl(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

export type ParsedReviewLink = { url: string; placeId: string | null };

/** Lien d'avis ou Place ID. Chaîne vide : à traiter par l'appelant comme un effacement. */
export function parseReviewInput(raw: string): ParsedReviewLink | { error: string } {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return { error: INVALID_REVIEW_LINK };
  if (!/[./:]/.test(trimmed) && isPlaceId(trimmed)) {
    return { url: writereviewUrl(trimmed), placeId: trimmed };
  }

  const url = toGoogleUrl(trimmed);
  if (!url) return { error: INVALID_REVIEW_LINK };
  const placeId = extractPlaceId(url);
  if (isDirectReviewLink(url)) {
    return { url: publicHref(url), placeId };
  }
  if (placeId && isGoogleHost(url.hostname)) {
    return { url: writereviewUrl(placeId), placeId };
  }
  return { error: INVALID_REVIEW_LINK };
}

export function storedReviewUrl(input: {
  googleReviewUrl: string | null;
  googlePlaceId: string | null;
}): string | null {
  if (input.googleReviewUrl) return input.googleReviewUrl;
  if (input.googlePlaceId && isPlaceId(input.googlePlaceId)) return writereviewUrl(input.googlePlaceId);
  return null;
}

/** Lien montré au client. Null si la fonction est coupée ou si aucun lien n'est connu. */
export function customerReviewUrl(input: {
  googleReviewsEnabled: boolean;
  googleReviewUrl: string | null;
  googlePlaceId: string | null;
}): string | null {
  if (!input.googleReviewsEnabled) return null;
  return storedReviewUrl(input);
}

export type InviteSkipReason = "demo" | "disabled" | "no-email" | "bad-email" | "no-link";

export type ReviewInvitePlan =
  | { send: false; reason: InviteSkipReason }
  | { send: true; email: string; reviewUrl: string; sendAt: Date };

export function planReviewInvite(input: {
  isDemo: boolean;
  enabled: boolean;
  email: string | null;
  reviewUrl: string | null;
  now: Date;
}): ReviewInvitePlan {
  if (input.isDemo) return { send: false, reason: "demo" };
  if (!input.enabled) return { send: false, reason: "disabled" };
  const email = input.email?.trim().toLowerCase() ?? "";
  if (!email) return { send: false, reason: "no-email" };
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL.test(email)) {
    return { send: false, reason: "bad-email" };
  }
  if (!input.reviewUrl) return { send: false, reason: "no-link" };
  return {
    send: true,
    email,
    reviewUrl: input.reviewUrl,
    sendAt: new Date(input.now.getTime() + REVIEW_INVITE_DELAY_MS),
  };
}

export function reviewInviteMessage(input: {
  restaurantName: string;
  reviewUrl: string;
  brand: string;
}): { subject: string; text: string; html: string } {
  const restaurant = oneLine(input.restaurantName) || "votre restaurant";
  const brand = oneLine(input.brand) || "We Good Kim";
  const subject = `Vous avez apprécié ${restaurant} ?`;
  const text =
    `Bonjour,\n\n` +
    `Merci d'être passé chez ${restaurant}.\n\n` +
    `Si le repas vous a plu, un avis Google aide le restaurant à se faire connaître :\n` +
    `${input.reviewUrl}\n\n` +
    `Vous recevez ce message une seule fois, parce que vous venez de régler l'addition ` +
    `chez ${restaurant}. Aucune autre invitation ne partira pour ce paiement. ` +
    `Vous pouvez l'ignorer.\n\n` +
    `— ${brand}`;
  const safeRestaurant = escapeHtml(restaurant);
  const safeBrand = escapeHtml(brand);
  const safeUrl = escapeHtml(input.reviewUrl);
  const html =
    `<!DOCTYPE html><html lang="fr"><body style="margin:0;background:#f5efe0;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5efe0;padding:32px 16px;">` +
    `<tr><td align="center">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fffcf5;border-radius:16px;padding:32px 28px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#1b2a21;">` +
    `<tr><td>` +
    `<p style="margin:0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#1f4d36;font-weight:700;">${safeBrand}</p>` +
    `<h1 style="margin:16px 0 0;font-size:22px;line-height:1.3;">Merci d'être passé chez ${safeRestaurant}</h1>` +
    `<p style="margin:16px 0 0;font-size:16px;line-height:1.5;">Si le repas vous a plu, un avis Google aide le restaurant à se faire connaître.</p>` +
    `<p style="margin:24px 0 0;">` +
    `<a href="${safeUrl}" style="display:inline-block;background:#1f4d36;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;line-height:1;padding:14px 22px;border-radius:999px;">Laisser un avis Google</a>` +
    `</p>` +
    `<p style="margin:28px 0 0;font-size:12px;line-height:1.5;color:#65705f;">` +
    `Vous recevez ce message une seule fois, parce que vous venez de régler l'addition chez ${safeRestaurant}. ` +
    `Aucune autre invitation ne partira pour ce paiement. Vous pouvez l'ignorer.` +
    `</p>` +
    `<p style="margin:16px 0 0;font-size:12px;color:#65705f;">— ${safeBrand}</p>` +
    `</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

/**
 * Réponse de Find Place from text
 * (https://maps.googleapis.com/maps/api/place/findplacefromtext/json).
 * `none` : rien à enregistrer. `retry` : erreur temporaire (quota, refus, réseau logique).
 */
export function readFindPlace(body: unknown): { placeId: string } | { miss: "none" | "retry" } {
  if (!body || typeof body !== "object") return { miss: "retry" };
  const status = "status" in body ? (body as { status?: unknown }).status : null;
  if (status === "ZERO_RESULTS" || status === "NOT_FOUND") return { miss: "none" };
  if (status !== "OK") return { miss: "retry" };
  const candidates = "candidates" in body ? (body as { candidates?: unknown }).candidates : null;
  if (!Array.isArray(candidates) || candidates.length === 0) return { miss: "none" };
  const first = candidates[0];
  if (!first || typeof first !== "object" || !("place_id" in first)) return { miss: "none" };
  const placeId = (first as { place_id?: unknown }).place_id;
  if (typeof placeId !== "string" || !isPlaceId(placeId)) return { miss: "none" };
  return { placeId };
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, 80);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toGoogleUrl(raw: string): URL | null {
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  url.protocol = "https:";
  url.hash = "";
  if (!isGoogleHost(url.hostname)) return null;
  return url;
}

function isGoogleHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "g.page" ||
    host === "www.g.page" ||
    host === "search.google.com" ||
    host === "maps.app.goo.gl" ||
    host === "maps.google.com" ||
    host === "www.google.com" ||
    host === "google.com"
  );
}

function isDirectReviewLink(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  if ((host === "g.page" || host === "www.g.page") && (path.includes("/r/") || /\/review\/?$/.test(path))) {
    return path.length > 1;
  }
  if (host === "search.google.com") return path === "/local/writereview" || path.startsWith("/local/writereview/");
  if (host === "maps.app.goo.gl") return path.length > 1;
  if (
    (host === "maps.google.com" || host === "www.google.com" || host === "google.com") &&
    path.includes("writereview")
  ) {
    return true;
  }
  return false;
}

function extractPlaceId(url: URL): string | null {
  for (const name of ["placeid", "place_id", "query_place_id"]) {
    const value = url.searchParams.get(name);
    if (value && isPlaceId(value)) return value;
  }
  for (const name of ["q", "query"]) {
    const value = url.searchParams.get(name) ?? "";
    const match = /^place_id:(.+)$/i.exec(value.trim());
    if (match?.[1] && isPlaceId(match[1])) return match[1];
  }
  for (const segment of url.pathname.split("/")) {
    try {
      const decoded = decodeURIComponent(segment);
      if (isPlaceId(decoded)) return decoded;
    } catch {
      // Segment mal encodé : on passe au suivant.
    }
  }
  return null;
}

function publicHref(url: URL): string {
  return url.toString();
}
