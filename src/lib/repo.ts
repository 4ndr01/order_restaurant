import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { normalizeAllergens } from "./allergens";
import { foldText } from "./menu-import";
import { normalizeCategoryTranslations, normalizeItemTranslations } from "./menu-locale";
import { normalizeOptionGroups, resolveOptions } from "./menu-options";
import { normalizeOpeningHours, serviceRefusal, type OpeningHours } from "./service-hours";
import { createId, ensureSchema, sql } from "./db";
import { orderingRefusal } from "./access";
import { DEMO_ORDER_TTL_HOURS } from "./demo";
import { LAUNCH_PLAN, subscriptionOutranks } from "./plans";
import { currentStripeMode, type StripeMode } from "./stripe-mode";
import type {
  Category,
  MenuItem,
  Order,
  OrderLine,
  OrderStatus,
  PaymentStatus,
  Restaurant,
  RestaurantTable,
} from "./types";

type CategoryRow = {
  id: string;
  restaurant_id: string;
  name: string;
  position: number;
  translations?: unknown;
};
type MenuItemRow = {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  price: string;
  available: boolean;
  photo_updated_at: Date | null;
  allergens: string[] | null;
  option_groups: unknown;
  translations?: unknown;
};
type TableRow = { id: string; restaurant_id: string; name: string };
type OrderRow = {
  id: string;
  restaurant_id: string;
  reference_number: number;
  request_hash?: string | null;
  table_id: string | null;
  table_name: string;
  customer_email: string | null;
  lines: OrderLine[];
  total: string;
  tip: string;
  paid_amount: string;
  note: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  created_at: Date;
  updated_at: Date;
};

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    name: row.name,
    position: row.position,
    translations: normalizeCategoryTranslations(row.translations),
  };
}

function mapMenuItem(row: MenuItemRow): MenuItem {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    available: row.available,
    photoUrl: photoUrl(row.id, row.photo_updated_at),
    allergens: normalizeAllergens(row.allergens),
    optionGroups: normalizeOptionGroups(row.option_groups),
    translations: normalizeItemTranslations(row.translations),
  };
}

function photoUrl(itemId: string, updatedAt: Date | null): string | null {
  return updatedAt ? `/api/photos/${encodeURIComponent(itemId)}?v=${updatedAt.getTime()}` : null;
}

function mapTable(row: TableRow): RestaurantTable {
  return { id: row.id, restaurantId: row.restaurant_id, name: row.name };
}

function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    reference: String(row.reference_number).padStart(3, "0"),
    tableId: row.table_id,
    tableName: row.table_name,
    customerEmail: row.customer_email,
    lines: row.lines,
    total: Number(row.total),
    tip: Number(row.tip ?? 0),
    paidAmount: Number(row.paid_amount ?? 0),
    note: row.note,
    status: row.status,
    paymentStatus: row.payment_status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

type RestaurantRow = {
  id: string;
  slug: string;
  name: string;
  plan: string;
  price_cents: number;
  stripe_account_id: string | null;
  stripe_charges_enabled: boolean;
  stripe_account_mode: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_subscription_status: string | null;
  stripe_billing_mode: string | null;
  stripe_trial_consumed: boolean;
  trial_started_at: Date | null;
  trial_ends_at: Date | null;
  stripe_status_since: Date | null;
  orders_paused: boolean;
  opening_hours: unknown;
  is_demo: boolean;
  tips_enabled: boolean;
  google_place_id: string | null;
  google_review_url: string | null;
  google_reviews_enabled: boolean;
  google_review_clicks: number;
  google_review_city: string | null;
};

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

/**
 * Compte Stripe utilisable dans le mode courant : après le passage en
 * production, un compte relié en test est ignoré et le restaurant repasse à
 * « Activer le paiement en ligne ».
 */
function usableStripeAccount(accountId: string | null, mode: string | null): string | null {
  return accountId && mode === currentStripeMode() ? accountId : null;
}

function mapRestaurant(row: RestaurantRow): Restaurant {
  const stripeAccountId = usableStripeAccount(row.stripe_account_id, row.stripe_account_mode);
  // Même règle que le compte connecté : un client de facturation créé en
  // test n'existe pas avec la clé live, on fait comme s'il n'y en avait pas.
  const billingHere = row.stripe_billing_mode === currentStripeMode();
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    plan: row.plan,
    priceCents: row.price_cents,
    stripeAccountId,
    onlinePayment: !row.is_demo && Boolean(stripeAccountId) && row.stripe_charges_enabled,
    stripeCustomerId: billingHere ? row.stripe_customer_id : null,
    stripeSubscriptionId: billingHere ? row.stripe_subscription_id : null,
    stripeSubscriptionStatus: billingHere ? row.stripe_subscription_status : null,
    stripeTrialConsumed: billingHere && row.stripe_trial_consumed,
    trialStartedAt: iso(row.trial_started_at),
    trialEndsAt: iso(row.trial_ends_at),
    stripeStatusSince: billingHere ? iso(row.stripe_status_since) : null,
    ordersPaused: row.orders_paused,
    openingHours: normalizeOpeningHours(row.opening_hours),
    isDemo: row.is_demo,
    tipsEnabled: row.tips_enabled,
    googlePlaceId: row.google_place_id,
    googleReviewUrl: row.google_review_url,
    googleReviewsEnabled: row.google_reviews_enabled,
    googleReviewClicks: row.google_review_clicks,
    googleReviewCity: row.google_review_city,
  };
}

function restaurantColumns() {
  return sql`
    id, slug, name, plan, price_cents, stripe_account_id, stripe_charges_enabled,
    stripe_account_mode, stripe_customer_id, stripe_subscription_id,
    stripe_subscription_status, stripe_billing_mode, stripe_trial_consumed,
    trial_started_at, trial_ends_at, stripe_status_since, orders_paused, opening_hours,
    is_demo, tips_enabled, google_place_id, google_review_url, google_reviews_enabled,
    google_review_clicks, google_review_city
  `;
}

/**
 * Un prélèvement déjà en échec sans date de départ prend sa grâce au
 * premier chargement, une seule fois.
 */
async function stampPastDue(row: RestaurantRow): Promise<RestaurantRow> {
  if (row.stripe_subscription_status !== "past_due" || row.stripe_status_since) return row;
  if (row.stripe_billing_mode !== currentStripeMode()) return row;
  const [updated] = await sql<{ stripe_status_since: Date }[]>`
    UPDATE restaurants
    SET stripe_status_since = now()
    WHERE id = ${row.id}
      AND stripe_subscription_status = 'past_due'
      AND stripe_status_since IS NULL
    RETURNING stripe_status_since
  `;
  if (updated) return { ...row, stripe_status_since: updated.stripe_status_since };
  const [current] = await sql<{ stripe_status_since: Date | null }[]>`
    SELECT stripe_status_since FROM restaurants WHERE id = ${row.id}
  `;
  if (!current?.stripe_status_since) return row;
  return { ...row, stripe_status_since: current.stripe_status_since };
}

export async function getRestaurantBySlug(slug: string): Promise<Restaurant | null> {
  await ensureSchema();
  const rows = await sql<RestaurantRow[]>`
    SELECT ${restaurantColumns()} FROM restaurants WHERE slug = ${slug}
  `;
  return rows[0] ? mapRestaurant(await stampPastDue(rows[0])) : null;
}

export async function getRestaurantById(id: string): Promise<Restaurant | null> {
  await ensureSchema();
  const rows = await sql<RestaurantRow[]>`
    SELECT ${restaurantColumns()} FROM restaurants WHERE id = ${id}
  `;
  return rows[0] ? mapRestaurant(await stampPastDue(rows[0])) : null;
}

export async function findRestaurantIdByStripeCustomer(customerId: string): Promise<string | null> {
  await ensureSchema();
  const [row] = await sql<{ id: string }[]>`
    SELECT id FROM restaurants WHERE stripe_customer_id = ${customerId}
  `;
  return row?.id ?? null;
}

/**
 * Enregistre le client de facturation avant la redirection vers Stripe.
 * Ne touche pas à un abonnement déjà lié au même mode. Un changement de mode
 * (test → live) remplace l'ancien client, qui n'existe pas dans le nouveau.
 */
export async function attachStripeCustomer(restaurantId: string, customerId: string): Promise<boolean> {
  const mode = currentStripeMode();
  if (!mode) return false;
  await ensureSchema();
  const rows = await sql<{ id: string }[]>`
    UPDATE restaurants SET
      stripe_customer_id = ${customerId},
      stripe_billing_mode = ${mode},
      stripe_subscription_id = CASE
        WHEN stripe_billing_mode IS NOT DISTINCT FROM ${mode} THEN stripe_subscription_id
        ELSE NULL
      END,
      stripe_subscription_status = CASE
        WHEN stripe_billing_mode IS NOT DISTINCT FROM ${mode} THEN stripe_subscription_status
        ELSE NULL
      END,
      stripe_trial_consumed = CASE
        WHEN stripe_billing_mode IS NOT DISTINCT FROM ${mode} THEN stripe_trial_consumed
        ELSE false
      END,
      stripe_status_since = CASE
        WHEN stripe_billing_mode IS NOT DISTINCT FROM ${mode} THEN stripe_status_since
        ELSE NULL
      END,
      plan = CASE
        WHEN stripe_billing_mode IS NOT DISTINCT FROM ${mode} THEN plan
        ELSE ${LAUNCH_PLAN.id}
      END,
      price_cents = CASE
        WHEN stripe_billing_mode IS NOT DISTINCT FROM ${mode} THEN price_cents
        ELSE ${LAUNCH_PLAN.priceCents}
      END
    WHERE id = ${restaurantId}
      AND (
        stripe_customer_id IS NULL
        OR stripe_customer_id = ${customerId}
        OR stripe_billing_mode IS DISTINCT FROM ${mode}
      )
      AND NOT EXISTS (
        SELECT 1 FROM restaurants AS other
        WHERE other.stripe_customer_id = ${customerId} AND other.id <> ${restaurantId}
      )
    RETURNING id
  `;
  return rows.length > 0;
}

/**
 * Aligne le restaurant sur un abonnement du compte plateforme.
 * Un événement en retard qui concerne un autre abonnement, déjà résilié,
 * n'écrase pas l'abonnement en cours. `trialUsedNow` ne repasse jamais à faux.
 */
export async function saveRestaurantSubscription(input: {
  restaurantId: string;
  customerId: string;
  subscriptionId: string | null;
  status: string | null;
  plan: string;
  priceCents: number;
  trialUsedNow: boolean;
}): Promise<boolean> {
  const mode = currentStripeMode();
  if (!mode) return false;
  await ensureSchema();
  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('billing:' || ${input.restaurantId}))`;
    const [row] = await tx<
      {
        stripe_customer_id: string | null;
        stripe_subscription_id: string | null;
        stripe_subscription_status: string | null;
        stripe_billing_mode: string | null;
        stripe_trial_consumed: boolean;
      }[]
    >`
      SELECT stripe_customer_id, stripe_subscription_id, stripe_subscription_status,
        stripe_billing_mode, stripe_trial_consumed
      FROM restaurants WHERE id = ${input.restaurantId}
      FOR UPDATE
    `;
    if (!row) return false;

    const sameMode = row.stripe_billing_mode === mode;
    if (sameMode && row.stripe_customer_id && row.stripe_customer_id !== input.customerId) {
      return false;
    }
    const [other] = await tx<{ id: string }[]>`
      SELECT id FROM restaurants
      WHERE stripe_customer_id = ${input.customerId} AND id <> ${input.restaurantId}
    `;
    if (other) return false;

    const sameSubscription =
      !row.stripe_subscription_id || row.stripe_subscription_id === input.subscriptionId;
    const replace =
      !sameMode || sameSubscription || subscriptionOutranks(input.status, row.stripe_subscription_status);
    const trialConsumed = (sameMode && row.stripe_trial_consumed) || input.trialUsedNow;

    if (!replace) {
      if (trialConsumed && !row.stripe_trial_consumed) {
        await tx`
          UPDATE restaurants SET stripe_trial_consumed = true WHERE id = ${input.restaurantId}
        `;
      }
      return true;
    }

    const updated = await tx<{ id: string }[]>`
      UPDATE restaurants SET
        stripe_customer_id = ${input.customerId},
        stripe_subscription_id = ${input.subscriptionId},
        stripe_subscription_status = ${input.status},
        stripe_billing_mode = ${mode},
        plan = ${input.plan},
        price_cents = ${input.priceCents},
        stripe_trial_consumed = ${trialConsumed},
        stripe_status_since = CASE
          WHEN ${sameMode} AND stripe_subscription_status IS NOT DISTINCT FROM ${input.status}
          THEN stripe_status_since
          ELSE now()
        END
      WHERE id = ${input.restaurantId}
      RETURNING id
    `;
    return updated.length > 0;
  });
}

export async function getOwnerEmail(restaurantId: string, ownerId: string): Promise<string | null> {
  await ensureSchema();
  const [row] = await sql<{ email: string }[]>`
    SELECT email FROM restaurant_owners WHERE id = ${ownerId} AND restaurant_id = ${restaurantId}
  `;
  return row?.email ?? null;
}

export async function isSlugTaken(slug: string): Promise<boolean> {
  await ensureSchema();
  const rows = await sql`SELECT 1 FROM restaurants WHERE slug = ${slug}`;
  return rows.length > 0;
}

// ---- Menu (lecture) ----

export async function listCategories(restaurantId: string): Promise<Category[]> {
  await ensureSchema();
  const rows = await sql<CategoryRow[]>`
    SELECT * FROM categories WHERE restaurant_id = ${restaurantId} ORDER BY position ASC
  `;
  return rows.map(mapCategory);
}

export async function listMenuItems(
  restaurantId: string,
  options: { availableOnly?: boolean } = {},
): Promise<MenuItem[]> {
  await ensureSchema();
  const rows = options.availableOnly
    ? await sql<MenuItemRow[]>`
        SELECT * FROM menu_items WHERE restaurant_id = ${restaurantId} AND available = true
      `
    : await sql<MenuItemRow[]>`
        SELECT * FROM menu_items WHERE restaurant_id = ${restaurantId}
      `;
  return rows.map(mapMenuItem);
}

export async function listTables(restaurantId: string): Promise<RestaurantTable[]> {
  await ensureSchema();
  const rows = await sql<TableRow[]>`
    SELECT * FROM restaurant_tables WHERE restaurant_id = ${restaurantId} ORDER BY name ASC
  `;
  return rows.map(mapTable);
}

export async function getPublicMenu(restaurantId: string) {
  const [allCategories, items, tables] = await Promise.all([
    listCategories(restaurantId),
    listMenuItems(restaurantId, { availableOnly: true }),
    listTables(restaurantId),
  ]);
  const categories = allCategories.filter((category) =>
    items.some((item) => item.categoryId === category.id),
  );
  return { categories, items, tables };
}

// ---- Prise de commande (fermeture manuelle, horaires) ----

/**
 * Met à jour l'interrupteur des commandes et/ou les horaires. `openingHours`
 * à null : commandes à toute heure. Renvoie le restaurant à jour.
 */
export async function updateRestaurantService(
  restaurantId: string,
  patch: { ordersPaused?: boolean; openingHours?: OpeningHours | null },
): Promise<Restaurant | null> {
  await ensureSchema();
  if (patch.ordersPaused !== undefined) {
    await sql`
      UPDATE restaurants SET orders_paused = ${patch.ordersPaused} WHERE id = ${restaurantId}
    `;
  }
  if (patch.openingHours !== undefined) {
    await sql`
      UPDATE restaurants
      SET opening_hours = ${patch.openingHours ? sql.json(patch.openingHours) : null}
      WHERE id = ${restaurantId}
    `;
  }
  return getRestaurantById(restaurantId);
}

/** Lien d'avis Google, interrupteur, et ville pour la recherche automatique. */
export async function setGoogleReviewSettings(
  restaurantId: string,
  input: {
    enabled: boolean;
    reviewUrl: string | null;
    placeId: string | null;
    city: string | null;
  },
): Promise<Restaurant | null> {
  await ensureSchema();
  await sql`
    UPDATE restaurants SET
      google_reviews_enabled = ${input.enabled},
      google_review_url = ${input.reviewUrl},
      google_place_id = ${input.placeId},
      google_review_city = ${input.city}
    WHERE id = ${restaurantId}
  `;
  return getRestaurantById(restaurantId);
}

/**
 * Enregistre un lieu trouvé par l'API Places, sans écraser un lien déjà collé.
 */
export async function saveResolvedGooglePlace(
  restaurantId: string,
  placeId: string,
  reviewUrl: string,
): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE restaurants SET
      google_place_id = ${placeId},
      google_review_url = ${reviewUrl}
    WHERE id = ${restaurantId}
      AND google_review_url IS NULL
  `;
}

/** Un clic sur le bouton d'avis. Ignoré si la fonction est coupée ou sans lien. */
export async function incrementGoogleReviewClicks(restaurantId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE restaurants
    SET google_review_clicks = google_review_clicks + 1
    WHERE id = ${restaurantId}
      AND google_reviews_enabled = true
      AND (google_review_url IS NOT NULL OR google_place_id IS NOT NULL)
  `;
}

/** Active ou coupe le pourboire au paiement en ligne. */
export async function setTipsEnabled(
  restaurantId: string,
  enabled: boolean,
): Promise<Restaurant | null> {
  await ensureSchema();
  await sql`
    UPDATE restaurants SET tips_enabled = ${enabled} WHERE id = ${restaurantId}
  `;
  return getRestaurantById(restaurantId);
}

/**
 * Commandes dont une partie seulement est encaissée. La cuisine ne les voit
 * pas : elles y arrivent quand le solde est payé.
 */
export async function listPartiallyPaidOrders(restaurantId: string): Promise<Order[]> {
  await ensureSchema();
  const rows = await sql<OrderRow[]>`
    SELECT * FROM orders
    WHERE restaurant_id = ${restaurantId}
      AND payment_status = 'en_attente'
      AND paid_amount > 0
    ORDER BY created_at DESC
  `;
  return rows.map(mapOrder);
}

// ---- Menu (écriture, admin) ----

export async function createCategory(restaurantId: string, name: string): Promise<Category> {
  await ensureSchema();
  const rows = await sql<{ position: number }[]>`
    SELECT COALESCE(MAX(position), 0) + 1 AS position
    FROM categories WHERE restaurant_id = ${restaurantId}
  `;
  const id = createId();
  const position = rows[0].position;
  await sql`
    INSERT INTO categories (id, restaurant_id, name, position)
    VALUES (${id}, ${restaurantId}, ${name}, ${position})
  `;
  return { id, restaurantId, name, position, translations: {} };
}

export async function updateCategory(
  restaurantId: string,
  categoryId: string,
  patch: { name?: string; translations?: unknown },
): Promise<Category | { error: string }> {
  await ensureSchema();
  const [existing] = await sql<CategoryRow[]>`
    SELECT * FROM categories WHERE id = ${categoryId} AND restaurant_id = ${restaurantId}
  `;
  if (!existing) return { error: "Catégorie introuvable." };
  const name =
    patch.name !== undefined ? patch.name.trim().slice(0, 40) || existing.name : existing.name;
  const translations =
    patch.translations !== undefined
      ? normalizeCategoryTranslations(patch.translations)
      : normalizeCategoryTranslations(existing.translations);
  await sql`
    UPDATE categories
    SET name = ${name}, translations = ${sql.json(translations)}
    WHERE id = ${categoryId} AND restaurant_id = ${restaurantId}
  `;
  return { id: categoryId, restaurantId, name, position: existing.position, translations };
}

export async function deleteCategory(
  restaurantId: string,
  categoryId: string,
): Promise<{ ok: true } | { error: string; status: number }> {
  await ensureSchema();
  const [category] = await sql<CategoryRow[]>`
    SELECT * FROM categories WHERE id = ${categoryId} AND restaurant_id = ${restaurantId}
  `;
  if (!category) {
    return { error: "Catégorie introuvable.", status: 404 };
  }
  const [{ count }] = await sql<{ count: string }[]>`
    SELECT COUNT(*) FROM menu_items WHERE category_id = ${categoryId}
  `;
  if (Number(count) > 0) {
    return { error: "Supprimez d'abord les plats de cette catégorie.", status: 400 };
  }
  await sql`DELETE FROM categories WHERE id = ${categoryId} AND restaurant_id = ${restaurantId}`;
  return { ok: true };
}

export async function createMenuItem(
  restaurantId: string,
  data: {
    categoryId: string;
    name: string;
    description: string;
    price: number;
    available: boolean;
    allergens?: unknown;
    optionGroups?: unknown;
    translations?: unknown;
  },
): Promise<MenuItem | { error: string }> {
  await ensureSchema();
  const [category] = await sql`
    SELECT 1 FROM categories WHERE id = ${data.categoryId} AND restaurant_id = ${restaurantId}
  `;
  if (!category) {
    return { error: "Catégorie inconnue." };
  }
  const id = createId();
  const allergens = normalizeAllergens(data.allergens);
  const optionGroups = normalizeOptionGroups(data.optionGroups);
  const translations = normalizeItemTranslations(data.translations);
  await sql`
    INSERT INTO menu_items (
      id, restaurant_id, category_id, name, description, price, available, allergens,
      option_groups, translations
    ) VALUES (
      ${id}, ${restaurantId}, ${data.categoryId}, ${data.name.slice(0, 80)},
      ${data.description.slice(0, 200)}, ${Math.round(data.price * 100) / 100}, ${data.available},
      ${sql.array(allergens)}::text[], ${sql.json(optionGroups)}, ${sql.json(translations)}
    )
  `;
  return {
    id,
    restaurantId,
    categoryId: data.categoryId,
    name: data.name.slice(0, 80),
    description: data.description.slice(0, 200),
    price: Math.round(data.price * 100) / 100,
    available: data.available,
    photoUrl: null,
    allergens,
    optionGroups,
    translations,
  };
}

export async function updateMenuItem(
  restaurantId: string,
  itemId: string,
  patch: {
    name?: string;
    description?: string;
    price?: number;
    categoryId?: string;
    available?: boolean;
    allergens?: unknown;
    optionGroups?: unknown;
    translations?: unknown;
  },
): Promise<MenuItem | { error: string }> {
  await ensureSchema();
  const [existing] = await sql<MenuItemRow[]>`
    SELECT * FROM menu_items WHERE id = ${itemId} AND restaurant_id = ${restaurantId}
  `;
  if (!existing) {
    return { error: "Plat introuvable." };
  }
  if (patch.price !== undefined && (!Number.isFinite(patch.price) || patch.price < 0)) {
    return { error: "Prix invalide." };
  }
  if (patch.categoryId !== undefined) {
    const [category] = await sql`
      SELECT 1 FROM categories WHERE id = ${patch.categoryId} AND restaurant_id = ${restaurantId}
    `;
    if (!category) {
      return { error: "Catégorie inconnue." };
    }
  }

  const next = {
    name: patch.name !== undefined ? patch.name.trim().slice(0, 80) || existing.name : existing.name,
    description:
      patch.description !== undefined
        ? patch.description.trim().slice(0, 200)
        : existing.description,
    price: patch.price !== undefined ? Math.round(patch.price * 100) / 100 : Number(existing.price),
    categoryId: patch.categoryId !== undefined ? patch.categoryId : existing.category_id,
    available: patch.available !== undefined ? patch.available : existing.available,
    allergens: normalizeAllergens(
      patch.allergens !== undefined ? patch.allergens : existing.allergens,
    ),
    optionGroups: normalizeOptionGroups(
      patch.optionGroups !== undefined ? patch.optionGroups : existing.option_groups,
    ),
    translations:
      patch.translations !== undefined
        ? normalizeItemTranslations(patch.translations)
        : normalizeItemTranslations(existing.translations),
  };

  await sql`
    UPDATE menu_items SET
      name = ${next.name},
      description = ${next.description},
      price = ${next.price},
      category_id = ${next.categoryId},
      available = ${next.available},
      allergens = ${sql.array(next.allergens)}::text[],
      option_groups = ${sql.json(next.optionGroups)},
      translations = ${sql.json(next.translations)}
    WHERE id = ${itemId} AND restaurant_id = ${restaurantId}
  `;

  return {
    id: itemId,
    restaurantId,
    ...next,
    photoUrl: photoUrl(itemId, existing.photo_updated_at),
  };
}

/**
 * Ajoute les plats d'un import déjà validé. Une catégorie inconnue est créée.
 * Rien n'est remplacé : la carte existante reste en place.
 */
export async function importMenuRows(
  restaurantId: string,
  rows: {
    category: string;
    name: string;
    description: string;
    price: number;
    allergens: readonly string[];
  }[],
): Promise<{ createdItems: number; createdCategories: number }> {
  await ensureSchema();
  return sql.begin(async (tx) => {
    const existing = await tx<{ id: string; name: string; position: number }[]>`
      SELECT id, name, position FROM categories WHERE restaurant_id = ${restaurantId}
    `;
    const byName = new Map(existing.map((category) => [foldText(category.name), category]));
    let position = existing.reduce((max, category) => Math.max(max, category.position), 0);
    let createdCategories = 0;
    let createdItems = 0;

    for (const row of rows) {
      const key = foldText(row.category);
      let category = byName.get(key);
      if (!category) {
        position += 1;
        const id = createId();
        const name = row.category.trim().slice(0, 40);
        await tx`
          INSERT INTO categories (id, restaurant_id, name, position)
          VALUES (${id}, ${restaurantId}, ${name}, ${position})
        `;
        category = { id, name, position };
        byName.set(key, category);
        createdCategories += 1;
      }
      const allergens = normalizeAllergens(row.allergens);
      await tx`
        INSERT INTO menu_items (
          id, restaurant_id, category_id, name, description, price, available, allergens
        ) VALUES (
          ${createId()}, ${restaurantId}, ${category.id}, ${row.name.trim().slice(0, 80)},
          ${row.description.trim().slice(0, 200)}, ${Math.round(row.price * 100) / 100}, true,
          ${tx.array(allergens)}::text[]
        )
      `;
      createdItems += 1;
    }

    return { createdItems, createdCategories };
  });
}

// ---- Photos des plats ----

/** Enregistre (ou remplace) la photo d'un plat de ce restaurant. */
export async function setMenuItemPhoto(
  restaurantId: string,
  itemId: string,
  photo: { data: Buffer; contentType: string },
): Promise<MenuItem | null> {
  await ensureSchema();
  const rows = await sql.begin<MenuItemRow[]>(async (tx) => {
    const updated = await tx<MenuItemRow[]>`
      UPDATE menu_items SET photo_updated_at = clock_timestamp()
      WHERE id = ${itemId} AND restaurant_id = ${restaurantId}
      RETURNING *
    `;
    if (!updated[0]) {
      return [] as MenuItemRow[];
    }
    await tx`
      INSERT INTO menu_item_photos (menu_item_id, restaurant_id, data, content_type, updated_at)
      VALUES (${itemId}, ${restaurantId}, ${photo.data}, ${photo.contentType}, now())
      ON CONFLICT (menu_item_id) DO UPDATE SET
        data = EXCLUDED.data, content_type = EXCLUDED.content_type, updated_at = now()
    `;
    return updated;
  });
  return rows[0] ? mapMenuItem(rows[0]) : null;
}

export async function deleteMenuItemPhoto(
  restaurantId: string,
  itemId: string,
): Promise<MenuItem | null> {
  await ensureSchema();
  const rows = await sql.begin<MenuItemRow[]>(async (tx) => {
    await tx`
      DELETE FROM menu_item_photos
      WHERE menu_item_id = ${itemId} AND restaurant_id = ${restaurantId}
    `;
    return tx<MenuItemRow[]>`
      UPDATE menu_items SET photo_updated_at = NULL
      WHERE id = ${itemId} AND restaurant_id = ${restaurantId}
      RETURNING *
    `;
  });
  return rows[0] ? mapMenuItem(rows[0]) : null;
}

/** Lecture publique d'une photo : les menus sont publics, les photos aussi. */
export async function getMenuItemPhoto(
  itemId: string,
): Promise<{ data: Buffer; contentType: string } | null> {
  await ensureSchema();
  const [row] = await sql<{ data: Buffer; content_type: string }[]>`
    SELECT data, content_type FROM menu_item_photos WHERE menu_item_id = ${itemId}
  `;
  return row ? { data: row.data, contentType: row.content_type } : null;
}

export async function deleteMenuItem(restaurantId: string, itemId: string): Promise<boolean> {
  await ensureSchema();
  const result = await sql`
    DELETE FROM menu_items WHERE id = ${itemId} AND restaurant_id = ${restaurantId}
  `;
  return result.count > 0;
}

// ---- Tables (admin) ----

export async function createTable(restaurantId: string, name?: string): Promise<RestaurantTable> {
  await ensureSchema();
  const [{ count }] = await sql<{ count: string }[]>`
    SELECT COUNT(*) FROM restaurant_tables WHERE restaurant_id = ${restaurantId}
  `;
  const id = createId();
  const finalName = (name?.trim() || `Table ${Number(count) + 1}`).slice(0, 40);
  await sql`
    INSERT INTO restaurant_tables (id, restaurant_id, name) VALUES (${id}, ${restaurantId}, ${finalName})
  `;
  return { id, restaurantId, name: finalName };
}

export async function updateTable(
  restaurantId: string,
  tableId: string,
  name: string,
): Promise<RestaurantTable | null> {
  await ensureSchema();
  const result = await sql`
    UPDATE restaurant_tables SET name = ${name.slice(0, 40)}
    WHERE id = ${tableId} AND restaurant_id = ${restaurantId}
  `;
  if (result.count === 0) {
    return null;
  }
  return { id: tableId, restaurantId, name: name.slice(0, 40) };
}

export async function deleteTable(restaurantId: string, tableId: string): Promise<boolean> {
  await ensureSchema();
  const result = await sql`
    DELETE FROM restaurant_tables WHERE id = ${tableId} AND restaurant_id = ${restaurantId}
  `;
  return result.count > 0;
}

export async function getTable(
  restaurantId: string,
  tableId: string,
): Promise<RestaurantTable | null> {
  await ensureSchema();
  const [row] = await sql<TableRow[]>`
    SELECT * FROM restaurant_tables WHERE id = ${tableId} AND restaurant_id = ${restaurantId}
  `;
  return row ? mapTable(row) : null;
}

// ---- Commandes ----

/**
 * Efface les commandes de démo trop anciennes. Le EXISTS empêche d'effacer
 * les commandes d'un restaurant qui ne serait pas marqué `is_demo`.
 */
export async function purgeExpiredDemoOrders(restaurantId: string): Promise<void> {
  await ensureSchema();
  await sql`
    DELETE FROM orders
    WHERE restaurant_id = ${restaurantId}
      AND created_at < now() - (${DEMO_ORDER_TTL_HOURS} * interval '1 hour')
      AND EXISTS (
        SELECT 1 FROM restaurants WHERE id = ${restaurantId} AND is_demo = true
      )
  `;
}

type IncomingLine = { menuItemId?: unknown; quantity?: unknown; optionIds?: unknown };

export async function createOrder(
  restaurantId: string,
  input: {
    tableId: string | null;
    note: string;
    lines: IncomingLine[];
    customerEmail?: string | null;
    /** Vrai si le restaurant encaisse en ligne : la commande attend alors son paiement. */
    paymentRequired?: boolean;
    requestKey?: string;
  },
): Promise<(Order & { replayed?: true }) | { error: string; closed?: boolean; conflict?: boolean }> {
  await ensureSchema();

  const restaurant = await getRestaurantById(restaurantId);
  if (!restaurant) {
    return { error: "Restaurant introuvable." };
  }
  if (restaurant.isDemo) {
    await purgeExpiredDemoOrders(restaurant.id);
  }
  const requestKey = input.requestKey ?? null;
  // Ne mémorise pas une seconde copie des données du client. Le hash lie la
  // tentative à son contenu initial, même si les prix changent ensuite.
  const requestHash = requestKey ? createHash("sha256").update(JSON.stringify({
    tableId: input.tableId, note: input.note, lines: input.lines,
    customerEmail: restaurant.isDemo ? null : (input.customerEmail ?? null),
  })).digest("hex") : null;
  function replay(row: OrderRow) {
    return row.request_hash === requestHash
      ? { ...mapOrder(row), replayed: true as const }
      : { error: "Cette tentative correspond à une autre commande.", conflict: true as const };
  }
  if (requestKey) {
    const [existing] = await sql<OrderRow[]>`
      SELECT * FROM orders WHERE restaurant_id = ${restaurantId} AND request_key = ${requestKey}
    `;
    if (existing) return replay(existing);
  }
  // La démo reste ouverte même si quelqu'un a posé une pause ou des horaires.
  const refusal = orderingRefusal(restaurant) ?? (restaurant.isDemo ? null : serviceRefusal(restaurant));
  if (refusal) {
    return { error: refusal, closed: true };
  }

  if (input.lines.length === 0 || input.lines.length > 50) {
    return { error: "La commande est vide." };
  }

  let table: TableRow | null = null;
  if (input.tableId) {
    const rows = await sql<TableRow[]>`
      SELECT * FROM restaurant_tables WHERE id = ${input.tableId} AND restaurant_id = ${restaurantId}
    `;
    if (!rows[0]) {
      return { error: "Table inconnue." };
    }
    table = rows[0];
  }

  const menuRows = await sql<MenuItemRow[]>`
    SELECT * FROM menu_items WHERE restaurant_id = ${restaurantId} AND available = true
  `;
  const menuById = new Map(menuRows.map((row) => [row.id, row]));

  const lines: OrderLine[] = [];
  for (const line of input.lines) {
    const item = line && typeof line === "object" ? menuById.get(line.menuItemId as string) : null;
    if (!item) {
      return { error: "Un plat sélectionné n'est plus disponible." };
    }
    const quantity = Math.floor(Number(line.quantity));
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 30) {
      return { error: "Quantité invalide." };
    }
    // Le supplément est recalculé à partir de la carte, jamais repris du client.
    const resolved = resolveOptions(normalizeOptionGroups(item.option_groups), line.optionIds);
    if ("error" in resolved) {
      return { error: `${item.name} : ${resolved.error}` };
    }
    lines.push({
      menuItemId: item.id,
      name: item.name,
      unitPrice: Math.round((Number(item.price) + resolved.extra) * 100) / 100,
      quantity,
      ...(resolved.options.length > 0 ? { options: resolved.options } : {}),
    });
  }

  const total = Math.round(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) * 100) / 100;
  // Filet : une démo ne passe jamais par Stripe, même si l'appelant le demande.
  const paymentRequired = Boolean(input.paymentRequired) && !restaurant.isDemo;
  // Stripe refuse les paiements sous 0,50 €.
  if (paymentRequired && total < 0.5) {
    return { error: "Le paiement en ligne demande une commande d'au moins 0,50 €." };
  }
  const paymentStatus: PaymentStatus = paymentRequired ? "en_attente" : "non_requis";
  const id = createId();
  const tableName = table?.name ?? "À emporter";

  const outcome = await sql.begin(async (tx) => {
    // Verrou propre à ce restaurant : deux commandes du même établissement ne
    // reçoivent jamais le même numéro, sans bloquer les autres restaurants.
    await tx`SELECT pg_advisory_xact_lock(hashtext(${restaurantId}))`;
    if (requestKey) {
      const [existing] = await tx<OrderRow[]>`
        SELECT * FROM orders WHERE restaurant_id = ${restaurantId} AND request_key = ${requestKey}
      `;
      if (existing) return replay(existing);
    }
    const [{ next }] = await tx<{ next: number }[]>`
      SELECT COALESCE(MAX(reference_number), 0) + 1 AS next
      FROM orders WHERE restaurant_id = ${restaurantId}
    `;
    const inserted = await tx<OrderRow[]>`
      INSERT INTO orders (
        id, restaurant_id, reference_number, table_id, table_name, customer_email,
        lines, total, note, status, payment_status, request_key, request_hash
      ) VALUES (
        ${id}, ${restaurantId}, ${next}, ${table?.id ?? null}, ${tableName},
        ${restaurant.isDemo ? null : (input.customerEmail ?? null)}, ${tx.json(lines)}, ${total}, ${input.note}, 'recue',
        ${paymentStatus}, ${requestKey}, ${requestHash}
      )
      RETURNING *
    `;
    return mapOrder(inserted[0]);
  });

  return outcome;
}

export async function getOrder(restaurantId: string, orderId: string): Promise<Order | null> {
  await ensureSchema();
  const [row] = await sql<OrderRow[]>`
    SELECT * FROM orders WHERE id = ${orderId} AND restaurant_id = ${restaurantId}
  `;
  return row ? mapOrder(row) : null;
}

export async function listOrders(
  restaurantId: string,
  status?: OrderStatus | null,
): Promise<Order[]> {
  await ensureSchema();
  // Les commandes non payées n'existent pas pour la cuisine ni pour les
  // statistiques : elles ne comptent qu'une fois l'argent encaissé.
  const rows = status
    ? await sql<OrderRow[]>`
        SELECT * FROM orders
        WHERE restaurant_id = ${restaurantId} AND status = ${status}
          AND payment_status NOT IN ('en_attente', 'expire')
        ORDER BY created_at DESC
      `
    : await sql<OrderRow[]>`
        SELECT * FROM orders
        WHERE restaurant_id = ${restaurantId} AND payment_status NOT IN ('en_attente', 'expire')
        ORDER BY created_at DESC
      `;
  return rows.map(mapOrder);
}

/** La cuisine garde toutes les commandes actives et les sept derniers jours
 * terminés, sans renvoyer tout l'historique à chaque rafraîchissement.
 * L'export et les statistiques gardent leur propre requête. */
export async function listKitchenOrders(
  restaurantId: string,
  status: OrderStatus | null = null,
): Promise<Order[]> {
  await ensureSchema();
  const rows = await sql<OrderRow[]>`
    SELECT * FROM orders
    WHERE restaurant_id = ${restaurantId}
      AND payment_status NOT IN ('en_attente', 'expire')
      AND (${status}::text IS NULL OR status = ${status})
      AND (status IN ('recue', 'en_preparation', 'prete')
           OR updated_at >= now() - interval '7 days')
    ORDER BY created_at DESC
  `;
  return rows.map(mapOrder);
}

export async function updateOrderStatus(
  restaurantId: string,
  orderId: string,
  status: OrderStatus,
  expectedStatus?: OrderStatus,
): Promise<Order | null> {
  await ensureSchema();
  const rows = await sql<OrderRow[]>`
    UPDATE orders SET status = ${status}, updated_at = now()
    WHERE id = ${orderId} AND restaurant_id = ${restaurantId}
      AND payment_status NOT IN ('en_attente', 'expire', 'rembourse')
      AND (${expectedStatus ?? null}::text IS NULL OR status = ${expectedStatus ?? null})
    RETURNING *
  `;
  return rows[0] ? mapOrder(rows[0]) : null;
}

// ---- Paiement en ligne (Stripe) ----

/**
 * Relie un compte Stripe au restaurant, sauf s'il en a déjà un dans ce mode.
 * Un compte d'un autre mode (de test, après le passage en production) est
 * remplacé. Renvoie le compte retenu.
 */
export async function setRestaurantStripeAccount(
  restaurantId: string,
  accountId: string,
  mode: StripeMode,
): Promise<string> {
  await ensureSchema();
  const rows = await sql<{ stripe_account_id: string }[]>`
    UPDATE restaurants SET
      stripe_account_id = ${accountId},
      stripe_account_mode = ${mode},
      stripe_charges_enabled = false,
      stripe_account_idempotency_key = NULL
    WHERE id = ${restaurantId}
      AND (stripe_account_id IS NULL OR stripe_account_mode IS DISTINCT FROM ${mode})
    RETURNING stripe_account_id
  `;
  if (rows[0]) {
    return rows[0].stripe_account_id;
  }
  const [existing] = await sql<{ stripe_account_id: string }[]>`
    SELECT stripe_account_id FROM restaurants WHERE id = ${restaurantId}
  `;
  return existing.stripe_account_id;
}

/**
 * Oublie un compte Stripe devenu inaccessible (relié sous un ancien compte
 * Stripe de la plateforme). Le restaurant repasse au paiement en salle.
 */
export async function unlinkStripeAccount(restaurantId: string, accountId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE restaurants SET
      stripe_account_id = NULL, stripe_account_mode = NULL, stripe_charges_enabled = false,
      stripe_account_idempotency_key = NULL
    WHERE id = ${restaurantId} AND stripe_account_id = ${accountId}
  `;
}

/**
 * Réserve la création du compte Stripe du restaurant.
 *
 * Si le compte du mode courant existe déjà, on le renvoie. Sinon toutes les
 * requêtes concurrentes (double clic, plusieurs instances) partagent une seule
 * clé d'idempotence, écrite ici avant l'appel Stripe. Une clé n'est réécrite
 * que lorsqu'elle a été effacée — c'est-à-dire après une erreur déjà reçue.
 */
export async function claimStripeAccountCreation(
  restaurantId: string,
  mode: StripeMode,
): Promise<{ accountId: string } | { idempotencyKey: string }> {
  await ensureSchema();
  return sql.begin(async (tx) => {
    // Verrou propre à ce restaurant, distinct de celui des numéros de commande.
    await tx`SELECT pg_advisory_xact_lock(hashtext('stripe-account:' || ${restaurantId}))`;
    const [row] = await tx<
      {
        stripe_account_id: string | null;
        stripe_account_mode: string | null;
        stripe_account_idempotency_key: string | null;
      }[]
    >`
      SELECT stripe_account_id, stripe_account_mode, stripe_account_idempotency_key
      FROM restaurants
      WHERE id = ${restaurantId}
      FOR UPDATE
    `;
    if (!row) {
      throw new Error("Restaurant introuvable.");
    }
    if (row.stripe_account_id && row.stripe_account_mode === mode) {
      return { accountId: row.stripe_account_id };
    }
    if (row.stripe_account_idempotency_key) {
      return { idempotencyKey: row.stripe_account_idempotency_key };
    }
    const idempotencyKey = `account-${mode}-${restaurantId}-${randomUUID()}`;
    await tx`
      UPDATE restaurants
      SET stripe_account_idempotency_key = ${idempotencyKey}
      WHERE id = ${restaurantId}
    `;
    return { idempotencyKey };
  });
}

/**
 * Oublie une clé d'idempotence, seulement si c'est encore celle-ci : une
 * création plus récente ne doit pas perdre la sienne.
 */
export async function releaseStripeAccountIdempotencyKey(
  restaurantId: string,
  idempotencyKey: string,
): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE restaurants
    SET stripe_account_idempotency_key = NULL
    WHERE id = ${restaurantId} AND stripe_account_idempotency_key = ${idempotencyKey}
  `;
}

export async function setStripeChargesEnabled(accountId: string, enabled: boolean): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE restaurants SET stripe_charges_enabled = ${enabled}
    WHERE stripe_account_id = ${accountId}
  `;
}

export async function getOrderCheckoutSessionId(
  restaurantId: string,
  orderId: string,
): Promise<string | null> {
  await ensureSchema();
  const [row] = await sql<{ stripe_checkout_session_id: string | null }[]>`
    SELECT stripe_checkout_session_id FROM orders
    WHERE id = ${orderId} AND restaurant_id = ${restaurantId}
  `;
  return row?.stripe_checkout_session_id ?? null;
}

export async function getOrderPaymentIntentId(
  restaurantId: string,
  orderId: string,
): Promise<string | null> {
  await ensureSchema();
  const [row] = await sql<{ stripe_payment_intent_id: string | null }[]>`
    SELECT stripe_payment_intent_id FROM orders
    WHERE id = ${orderId} AND restaurant_id = ${restaurantId}
  `;
  return row?.stripe_payment_intent_id ?? null;
}

export async function attachCheckoutSession(
  restaurantId: string,
  orderId: string,
  sessionId: string,
): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE orders SET stripe_checkout_session_id = ${sessionId}
    WHERE id = ${orderId} AND restaurant_id = ${restaurantId}
  `;
}

/**
 * Passe la commande en « payée ». Ne renvoie la commande qu'à la première
 * confirmation : le webhook et le retour du client peuvent arriver en même
 * temps, et un seul des deux doit déclencher l'email de reçu.
 */
export async function markOrderPaid(
  restaurantId: string,
  orderId: string,
  payment: { paymentIntentId: string | null; customerEmail: string | null },
): Promise<Order | null> {
  await ensureSchema();
  const rows = await sql<OrderRow[]>`
    UPDATE orders SET
      payment_status = 'paye',
      paid_amount = total,
      stripe_payment_intent_id = ${payment.paymentIntentId},
      customer_email = COALESCE(customer_email, ${payment.customerEmail}),
      paid_at = now(),
      updated_at = now()
    WHERE id = ${orderId} AND restaurant_id = ${restaurantId} AND payment_status = 'en_attente'
    RETURNING *
  `;
  return rows[0] ? mapOrder(rows[0]) : null;
}

/** Abandonne une commande dont le paiement n'a pas abouti. */
export async function markOrderPaymentExpired(
  restaurantId: string,
  orderId: string,
): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE orders SET payment_status = 'expire', status = 'annulee', updated_at = now()
    WHERE id = ${orderId} AND restaurant_id = ${restaurantId} AND payment_status = 'en_attente'
  `;
}

export async function markOrderRefunded(
  restaurantId: string,
  orderId: string,
): Promise<Order | null> {
  await ensureSchema();
  const rows = await sql<OrderRow[]>`
    UPDATE orders SET payment_status = 'rembourse', status = 'annulee', updated_at = now()
    WHERE id = ${orderId}
      AND restaurant_id = ${restaurantId}
      AND (
        payment_status = 'paye'
        OR (payment_status = 'en_attente' AND paid_amount > 0)
      )
    RETURNING *
  `;
  return rows[0] ? mapOrder(rows[0]) : null;
}

// ---- Administration de la plateforme (lecture seule, tous restaurants) ----

export type PlatformRestaurant = {
  id: string;
  slug: string;
  name: string;
  isDemo: boolean;
  ownerEmail: string | null;
  createdAt: string;
  stripeStatus: "inactif" | "inscription" | "actif";
  ordersToday: number;
  orders7d: number;
  ordersTotal: number;
  paidOnlineTotal: number;
  lastOrderAt: string | null;
  viewsToday: number;
  views7d: number;
};

type PlatformRow = {
  id: string;
  slug: string;
  name: string;
  is_demo: boolean;
  owner_email: string | null;
  created_at: Date;
  stripe_account_id: string | null;
  stripe_charges_enabled: boolean;
  stripe_account_mode: string | null;
  orders_today: string;
  orders_7d: string;
  orders_total: string;
  paid_online_total: string;
  last_order_at: Date | null;
  views_today: string;
  views_7d: string;
};

/**
 * Vue d'ensemble de tous les restaurants. Seules les commandes réellement
 * passées comptent (pas celles restées sur la page de paiement), et
 * « aujourd'hui » s'entend à l'heure de Paris.
 */
export async function getPlatformOverview(): Promise<PlatformRestaurant[]> {
  await ensureSchema();
  const rows = await sql<PlatformRow[]>`
    SELECT
      r.id, r.slug, r.name, r.is_demo, r.created_at, r.stripe_account_id, r.stripe_charges_enabled,
      r.stripe_account_mode,
      (
        SELECT ow.email FROM restaurant_owners ow
        WHERE ow.restaurant_id = r.id ORDER BY ow.created_at ASC LIMIT 1
      ) AS owner_email,
      COUNT(o.id) FILTER (
        WHERE o.created_at >= (date_trunc('day', now() AT TIME ZONE 'Europe/Paris') AT TIME ZONE 'Europe/Paris')
      ) AS orders_today,
      COUNT(o.id) FILTER (WHERE o.created_at >= now() - interval '7 days') AS orders_7d,
      COUNT(o.id) AS orders_total,
      COALESCE(SUM(o.total) FILTER (WHERE o.payment_status = 'paye'), 0) AS paid_online_total,
      MAX(o.created_at) AS last_order_at,
      (
        SELECT COALESCE(SUM(v.views), 0) FROM menu_views v
        WHERE v.restaurant_id = r.id AND v.day = (now() AT TIME ZONE 'Europe/Paris')::date
      ) AS views_today,
      (
        SELECT COALESCE(SUM(v.views), 0) FROM menu_views v
        WHERE v.restaurant_id = r.id
          AND v.day > (now() AT TIME ZONE 'Europe/Paris')::date - 7
      ) AS views_7d
    FROM restaurants r
    LEFT JOIN orders o
      ON o.restaurant_id = r.id AND o.payment_status NOT IN ('en_attente', 'expire')
    GROUP BY r.id
    ORDER BY r.created_at DESC
  `;
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    isDemo: row.is_demo,
    ownerEmail: row.owner_email,
    createdAt: row.created_at.toISOString(),
    stripeStatus: !usableStripeAccount(row.stripe_account_id, row.stripe_account_mode)
      ? "inactif"
      : row.stripe_charges_enabled
        ? "actif"
        : "inscription",
    ordersToday: Number(row.orders_today),
    orders7d: Number(row.orders_7d),
    ordersTotal: Number(row.orders_total),
    paidOnlineTotal: Number(row.paid_online_total),
    lastOrderAt: row.last_order_at ? row.last_order_at.toISOString() : null,
    viewsToday: Number(row.views_today),
    views7d: Number(row.views_7d),
  }));
}

// ---- Compteur d'ouvertures du menu ----

export type MenuViewSource = "qr" | "lien";

export async function recordMenuView(restaurantId: string, source: MenuViewSource): Promise<void> {
  await ensureSchema();
  await sql`
    INSERT INTO menu_views (restaurant_id, day, source, views)
    VALUES (${restaurantId}, (now() AT TIME ZONE 'Europe/Paris')::date, ${source}, 1)
    ON CONFLICT (restaurant_id, day, source) DO UPDATE SET views = menu_views.views + 1
  `;
}

export type MenuViewStats = { today: number; todayFromQr: number; last7Days: number };

/** Ouvertures du menu aujourd'hui et sur les 7 derniers jours (aujourd'hui compris). */
export async function getMenuViewStats(restaurantId: string): Promise<MenuViewStats> {
  await ensureSchema();
  const [row] = await sql<{ today: string; today_qr: string; last7: string }[]>`
    SELECT
      COALESCE(SUM(views) FILTER (WHERE day = (now() AT TIME ZONE 'Europe/Paris')::date), 0) AS today,
      COALESCE(SUM(views) FILTER (
        WHERE day = (now() AT TIME ZONE 'Europe/Paris')::date AND source = 'qr'
      ), 0) AS today_qr,
      COALESCE(SUM(views), 0) AS last7
    FROM menu_views
    WHERE restaurant_id = ${restaurantId}
      AND day > (now() AT TIME ZONE 'Europe/Paris')::date - 7
  `;
  return {
    today: Number(row.today),
    todayFromQr: Number(row.today_qr),
    last7Days: Number(row.last7),
  };
}

// ---- Export des commandes ----

/**
 * Commandes réellement passées entre deux jours inclus (heure de Paris), de la
 * plus ancienne à la plus récente. Les paiements abandonnés n'y figurent pas.
 * Une addition encore ouverte mais déjà encaissée en partie y figure.
 */
export async function listOrdersBetweenDays(
  restaurantId: string,
  fromDay: string,
  toDay: string,
): Promise<Order[]> {
  await ensureSchema();
  const rows = await sql<OrderRow[]>`
    SELECT * FROM orders
    WHERE restaurant_id = ${restaurantId}
      AND payment_status <> 'expire'
      AND NOT (payment_status = 'en_attente' AND paid_amount = 0)
      AND created_at >= (${fromDay}::date::timestamp AT TIME ZONE 'Europe/Paris')
      AND created_at < ((${toDay}::date + 1)::timestamp AT TIME ZONE 'Europe/Paris')
    ORDER BY created_at ASC
  `;
  return rows.map(mapOrder);
}
