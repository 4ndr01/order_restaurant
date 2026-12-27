import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { ensureSchema, createId, sql } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { seedRestaurant } from "./seed";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSession,
  verifySessionToken,
  type SessionPayload,
} from "./session";
import { CURRENT_PLAN, TRIAL_PERIOD_DAYS } from "./plans";
import { isDemoSlug } from "./demo";
import { isSlugTaken } from "./repo";
import type { Restaurant } from "./types";

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSession(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Empreinte du hachage du mot de passe, glissée dans la session. Le hachage
 * change à chaque nouveau mot de passe (sel neuf) : une réinitialisation
 * déconnecte donc tous les appareils, y compris celui d'un éventuel intrus.
 */
function passwordFingerprint(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("base64url").slice(0, 22);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  const session = await verifySessionToken(token);
  if (!session) {
    return null;
  }
  // La signature prouve que la session a été ouverte par nous ; la base dit si
  // elle vaut encore (mot de passe ou code équipe inchangé, compte toujours là).
  if (session.role === "team") {
    const [restaurant] = await sql<{ team_code_hash: string | null }[]>`
      SELECT team_code_hash FROM restaurants WHERE id = ${session.restaurantId}
    `;
    if (!restaurant?.team_code_hash || passwordFingerprint(restaurant.team_code_hash) !== session.pwd) {
      return null;
    }
    return session;
  }
  const [owner] = await sql<{ password_hash: string }[]>`
    SELECT password_hash FROM restaurant_owners
    WHERE id = ${session.ownerId} AND restaurant_id = ${session.restaurantId}
  `;
  if (!owner || passwordFingerprint(owner.password_hash) !== session.pwd) {
    return null;
  }
  return session;
}

/** Session du restaurateur lui-même, null pour une session équipe. */
export async function getOwnerSession(): Promise<SessionPayload | null> {
  const session = await getSession();
  return session?.role === "owner" ? session : null;
}

/**
 * À utiliser en tête de chaque route API d'administration : l'identité du
 * restaurant vient toujours de la session signée, jamais d'un paramètre
 * fourni par le client, pour qu'un restaurant ne puisse jamais agir sur les
 * données d'un autre.
 *
 * Réservé au restaurateur par défaut : une route ne s'ouvre à l'équipe que
 * si elle le demande avec `allowTeam`.
 */
export async function requireSession(
  options: { allowTeam?: boolean } = {},
): Promise<{ session: SessionPayload } | { response: Response }> {
  const session = await getSession();
  if (!session) {
    return { response: Response.json({ error: "Non authentifié." }, { status: 401 }) };
  }
  if (session.role === "team" && !options.allowTeam) {
    return {
      response: Response.json(
        { error: "Réservé au responsable du restaurant." },
        { status: 403 },
      ),
    };
  }
  return { session };
}

export type SignupInput = {
  restaurantName: string;
  slug: string;
  email: string;
  password: string;
  /** Vrai quand l'inscription publique a coché l'accord de sous-traitance. */
  dpaAccepted?: boolean;
};

export async function signup(
  input: SignupInput,
): Promise<{ restaurant: Restaurant; session: SessionPayload } | { error: string }> {
  await ensureSchema();

  const restaurantName = input.restaurantName.trim().slice(0, 80);
  const slug = input.slug.trim().toLowerCase().slice(0, 60);
  const email = input.email.trim().toLowerCase().slice(0, 120);

  if (!restaurantName) {
    return { error: "Le nom du restaurant est obligatoire." };
  }
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) {
    return { error: "L'adresse doit faire au moins 3 caractères (lettres, chiffres, tirets)." };
  }
  if (isDemoSlug(slug)) {
    return { error: "Cette adresse est réservée à la démonstration. Choisissez-en une autre." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Adresse email invalide." };
  }
  if (input.password.length < 8 || input.password.length > 256) {
    return { error: "Le mot de passe doit faire entre 8 et 256 caractères." };
  }
  if (await isSlugTaken(slug)) {
    return { error: "Cette URL de restaurant est déjà prise. Choisissez une autre adresse pour votre restaurant (ce n’est pas votre email)." };
  }

  const [existingOwner] = await sql`SELECT 1 FROM restaurant_owners WHERE email = ${email}`;
  if (existingOwner) {
    return { error: "Un compte existe déjà avec cet email." };
  }

  const restaurantId = createId();
  const ownerId = createId();
  const passwordHash = await hashPassword(input.password);
  const trialStartedAt = new Date();
  const trialEndsAt = new Date(trialStartedAt.getTime() + TRIAL_PERIOD_DAYS * 86_400_000);

  try {
    // Le restaurant, son propriétaire et la carte d'exemple forment une seule
    // unité : aucune inscription incomplète si une requête échoue.
    await sql.begin(async (tx) => {
      await tx`
        INSERT INTO restaurants (
          id, slug, name, plan, price_cents, trial_started_at, trial_ends_at
        )
        VALUES (
          ${restaurantId}, ${slug}, ${restaurantName}, ${CURRENT_PLAN.id}, ${CURRENT_PLAN.priceCents},
          ${trialStartedAt}, ${trialEndsAt}
        )
      `;
      await tx`
        INSERT INTO restaurant_owners (id, restaurant_id, email, password_hash, dpa_accepted_at)
        VALUES (
          ${ownerId}, ${restaurantId}, ${email}, ${passwordHash},
          ${input.dpaAccepted ? new Date() : null}
        )
      `;
      await seedRestaurant(restaurantId, tx);
    });
  } catch (error) {
    // Deux inscriptions concurrentes peuvent passer le contrôle initial.
    // La contrainte unique arbitre, la transaction perdante est annulée.
    const conflict = error as { code?: string; constraint_name?: string };
    if (conflict.code === "23505") {
      if (conflict.constraint_name === "restaurants_slug_key") {
        return { error: "Cette URL de restaurant est déjà prise. Choisissez une autre adresse pour votre restaurant (ce n’est pas votre email)." };
      }
      if (conflict.constraint_name === "restaurant_owners_email_key") {
        return { error: "Un compte existe déjà avec cet email." };
      }
    }
    throw error;
  }

  const session: SessionPayload = {
    restaurantId,
    ownerId,
    slug,
    role: "owner",
    pwd: passwordFingerprint(passwordHash),
  };
  return {
    restaurant: {
      id: restaurantId,
      slug,
      name: restaurantName,
      plan: CURRENT_PLAN.id,
      priceCents: CURRENT_PLAN.priceCents,
      stripeAccountId: null,
      onlinePayment: false,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      stripeSubscriptionStatus: null,
      stripeTrialConsumed: false,
      trialStartedAt: trialStartedAt.toISOString(),
      trialEndsAt: trialEndsAt.toISOString(),
      stripeStatusSince: null,
      ordersPaused: false,
      openingHours: null,
      isDemo: false,
      tipsEnabled: false,
      googlePlaceId: null,
      googleReviewUrl: null,
      googleReviewsEnabled: false,
      googleReviewClicks: 0,
      googleReviewCity: null,
    },
    session,
  };
}

export type LoginInput = { email: string; password: string };

export async function login(
  input: LoginInput,
): Promise<{ session: SessionPayload } | { error: string }> {
  await ensureSchema();

  const email = input.email.trim().toLowerCase();
  const rows = await sql<
    { id: string; restaurant_id: string; password_hash: string; slug: string }[]
  >`
    SELECT o.id, o.restaurant_id, o.password_hash, r.slug
    FROM restaurant_owners o
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE o.email = ${email}
  `;
  const owner = rows[0];
  if (!owner || !(await verifyPassword(input.password, owner.password_hash))) {
    return { error: "Email ou mot de passe incorrect." };
  }

  return {
    session: {
      restaurantId: owner.restaurant_id,
      ownerId: owner.id,
      slug: owner.slug,
      role: "owner",
      pwd: passwordFingerprint(owner.password_hash),
    },
  };
}

// ---- Réinitialisation de mot de passe ----

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Crée un jeton de réinitialisation si l'email correspond à un compte.
 * Renvoie `null` quand aucun compte ne correspond : l'appelant doit répondre
 * la même chose dans les deux cas, pour ne pas révéler quels emails sont
 * inscrits.
 */
export async function createPasswordResetToken(email: string): Promise<string | null> {
  await ensureSchema();

  const normalized = email.trim().toLowerCase();
  const [owner] = await sql<{ id: string }[]>`
    SELECT id FROM restaurant_owners WHERE email = ${normalized}
  `;
  if (!owner) {
    return null;
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await sql`
    INSERT INTO password_resets (token_hash, owner_id, expires_at)
    VALUES (${hashToken(token)}, ${owner.id}, ${expiresAt})
  `;
  return token;
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ ok: true } | { error: string }> {
  await ensureSchema();

  if (newPassword.length < 8) {
    return { error: "Le mot de passe doit faire au moins 8 caractères." };
  }

  const [reset] = await sql<{ owner_id: string }[]>`
    SELECT owner_id FROM password_resets
    WHERE token_hash = ${hashToken(token)}
      AND used_at IS NULL
      AND expires_at > now()
  `;
  if (!reset) {
    return { error: "Ce lien de réinitialisation est invalide ou a expiré." };
  }

  const passwordHash = await hashPassword(newPassword);
  await sql.begin(async (tx) => {
    await tx`
      UPDATE restaurant_owners SET password_hash = ${passwordHash} WHERE id = ${reset.owner_id}
    `;
    // Le jeton est consommé, et les autres jetons en attente du même compte
    // sont invalidés : un lien plus ancien resté dans une boîte mail ne doit
    // plus rien permettre.
    await tx`
      UPDATE password_resets SET used_at = now()
      WHERE owner_id = ${reset.owner_id} AND used_at IS NULL
    `;
    return [];
  });

  return { ok: true };
}

// ---- Accès équipe ----

// Sans 0/O ni 1/I/L : le code se lit et se dicte sans ambiguïté.
const TEAM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const TEAM_CODE_LENGTH = 8;

/** Majuscules, sans espaces ni tirets : « k7p4-9xq2 » vaut « K7P49XQ2 ». */
export function normalizeTeamCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** « K7P4-9XQ2 » */
export function formatTeamCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/**
 * Crée (ou remplace) le code équipe du restaurant et le renvoie en clair,
 * une seule fois : seule son empreinte est gardée. Le remplacer déconnecte
 * les appareils de l'équipe.
 */
export async function createTeamCode(restaurantId: string): Promise<string> {
  await ensureSchema();
  const code = Array.from(
    { length: TEAM_CODE_LENGTH },
    () => TEAM_CODE_ALPHABET[randomInt(TEAM_CODE_ALPHABET.length)],
  ).join("");
  const hash = await hashPassword(code);
  await sql`
    UPDATE restaurants SET team_code_hash = ${hash}, team_code_created_at = now()
    WHERE id = ${restaurantId}
  `;
  return code;
}

/** Supprime l'accès équipe : les appareils connectés avec l'ancien code sont déconnectés. */
export async function removeTeamCode(restaurantId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE restaurants SET team_code_hash = NULL, team_code_created_at = NULL
    WHERE id = ${restaurantId}
  `;
}

export async function getTeamAccess(restaurantId: string): Promise<{ createdAt: string } | null> {
  await ensureSchema();
  const [row] = await sql<{ team_code_created_at: Date | null; team_code_hash: string | null }[]>`
    SELECT team_code_hash, team_code_created_at FROM restaurants WHERE id = ${restaurantId}
  `;
  return row?.team_code_hash && row.team_code_created_at
    ? { createdAt: row.team_code_created_at.toISOString() }
    : null;
}

export async function teamLogin(
  slug: string,
  code: string,
): Promise<{ session: SessionPayload } | { error: string }> {
  await ensureSchema();
  const [restaurant] = await sql<{ id: string; slug: string; team_code_hash: string | null }[]>`
    SELECT id, slug, team_code_hash FROM restaurants WHERE slug = ${slug.trim().toLowerCase()}
  `;
  const normalized = normalizeTeamCode(code);
  if (
    !restaurant?.team_code_hash ||
    normalized.length !== TEAM_CODE_LENGTH ||
    !(await verifyPassword(normalized, restaurant.team_code_hash))
  ) {
    return { error: "Code équipe incorrect." };
  }
  return {
    session: {
      restaurantId: restaurant.id,
      ownerId: "",
      slug: restaurant.slug,
      role: "team",
      pwd: passwordFingerprint(restaurant.team_code_hash),
    },
  };
}
