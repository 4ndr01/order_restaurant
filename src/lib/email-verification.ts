import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { resolveBaseUrl } from "./base-url";
import { BRAND_NAME } from "./brand";
import { ensureSchema, sql } from "./db";
import { sendEmail } from "./email";
import { verificationMessage } from "./verification-email";

/** Le restaurateur ouvre souvent sa boîte plus tard : trois jours, puis un renvoi. */
export const VERIFICATION_TTL_MS = 72 * 60 * 60 * 1000;

const INVALID = "Ce lien de vérification est invalide ou a expiré.";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Nouveau lien pour ce compte. Les liens précédents non utilisés sont
 * invalidés : un renvoi ne laisse pas plusieurs liens actifs.
 */
export async function issueVerificationToken(ownerId: string): Promise<string> {
  await ensureSchema();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);
  await sql.begin(async (tx) => {
    await tx`
      UPDATE email_verifications
      SET used_at = now()
      WHERE owner_id = ${ownerId} AND used_at IS NULL
    `;
    await tx`
      INSERT INTO email_verifications (token_hash, owner_id, expires_at)
      VALUES (${hashToken(token)}, ${ownerId}, ${expiresAt})
    `;
  });
  return token;
}

export function verificationLink(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/$/, "")}/verifier-email/${encodeURIComponent(token)}`;
}

export async function sendVerificationEmail(input: {
  to: string;
  token: string;
  headers: Headers;
  origin: string;
}): Promise<void> {
  const baseUrl = resolveBaseUrl(input.headers, null, input.origin);
  const message = verificationMessage({
    brand: BRAND_NAME,
    link: verificationLink(baseUrl, input.token),
  });
  await sendEmail({ to: input.to, subject: message.subject, text: message.text, html: message.html });
}

/** null si le compte n'existe pas. `verified` est faux tant que le lien n'a pas été confirmé. */
export async function ownerVerification(ownerId: string): Promise<{ verified: boolean } | null> {
  await ensureSchema();
  const [row] = await sql<{ email_verified_at: Date | null }[]>`
    SELECT email_verified_at FROM restaurant_owners WHERE id = ${ownerId}
  `;
  if (!row) return null;
  return { verified: row.email_verified_at !== null };
}

/**
 * Confirme l'adresse. Ne crée pas de session : le lien prouve l'email,
 * pas le droit d'ouvrir l'espace sur l'appareil qui l'ouvre.
 */
export async function confirmVerificationToken(
  token: string,
): Promise<{ ok: true; slug: string } | { error: string }> {
  await ensureSchema();
  if (!token || token.length > 200) {
    return { error: INVALID };
  }
  const [row] = await sql<{ owner_id: string; slug: string }[]>`
    SELECT v.owner_id, r.slug
    FROM email_verifications v
    JOIN restaurant_owners o ON o.id = v.owner_id
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE v.token_hash = ${hashToken(token)}
      AND v.used_at IS NULL
      AND v.expires_at > now()
  `;
  if (!row) {
    return { error: INVALID };
  }
  await sql.begin(async (tx) => {
    await tx`
      UPDATE restaurant_owners
      SET email_verified_at = COALESCE(email_verified_at, now())
      WHERE id = ${row.owner_id}
    `;
    await tx`
      UPDATE email_verifications
      SET used_at = now()
      WHERE owner_id = ${row.owner_id} AND used_at IS NULL
    `;
  });
  return { ok: true, slug: row.slug };
}
