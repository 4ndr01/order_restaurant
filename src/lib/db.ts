import "server-only";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { TRIAL_PERIOD_DAYS } from "./plans";
import { currentStripeMode } from "./stripe-mode";

// Résolu à la première requête, pas au chargement du module : sinon,
// l'étape "collect page data" de `next build` évalue le module de chaque
// route dynamique et ferait échouer toute la construction si la variable
// n'est pas encore définie, alors qu'aucune requête n'a encore eu lieu.
let client: postgres.Sql | null = null;
function getClient(): postgres.Sql {
  if (!client) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL manquant. Ajoutez la chaîne de connexion Postgres (Neon) dans .env.local en local, " +
          "et dans les variables d'environnement du service sur Render en production.",
      );
    }
    // "prefer" utilise le chiffrement quand le serveur le propose (Neon
    // l'impose de toute façon) et retombe sur une connexion en clair pour un
    // Postgres local sans TLS configuré (développement).
    //
    // prepare: false — pas de requêtes préparées nommées. Le pooler de Neon
    // les partage entre connexions en les reconnaissant à leur texte : après
    // un ajout de colonne, il resservait une version préparée avant la
    // migration et Postgres refusait de l'exécuter (« cached plan must not
    // change result type », code 0A000), même après un redémarrage du site.
    // Les paramètres restent envoyés séparément du texte SQL.
    // idle_timeout et max_lifetime sont en secondes. Sans eux, postgres.js
    // garde chaque connexion jusqu'à 30–60 minutes (max_lifetime par défaut)
    // et n'en ferme aucune pour inactivité : le compute Neon ne peut pas
    // s'éteindre tant que le processus Node tourne, même sans aucune requête.
    // 20 s d'inactivité suffisent à enchaîner les requêtes d'une même page ;
    // au-delà, la connexion se ferme et Neon s'endort après son propre délai.
    client = postgres(connectionString, {
      ssl: "prefer",
      max: 5,
      prepare: false,
      idle_timeout: 20,
      max_lifetime: 60 * 5,
    });
  }
  return client;
}

export const sql: postgres.Sql = new Proxy(function sql() {} as unknown as postgres.Sql, {
  apply(_target, _thisArg, args: unknown[]) {
    const fn = getClient() as unknown as (...a: unknown[]) => unknown;
    return fn(...args);
  },
  get(_target, prop, receiver) {
    const value = Reflect.get(getClient() as object, prop, receiver);
    return typeof value === "function" ? value.bind(getClient()) : value;
  },
});

let ready: Promise<void> | null = null;
export function ensureSchema(): Promise<void> {
  if (!ready) {
    // En cas d'échec (base momentanément injoignable au démarrage, par
    // exemple), on vide le cache pour que la requête suivante retente, au
    // lieu de rejouer indéfiniment la même erreur jusqu'au redémarrage.
    ready = migrate().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function migrate(): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS restaurants (
      id text PRIMARY KEY,
      slug text UNIQUE NOT NULL,
      name text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  // Abonnement : ajouté après coup, donc en ALTER pour que les bases déjà
  // déployées se mettent à jour sans intervention manuelle.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'lancement',
      ADD COLUMN IF NOT EXISTS price_cents integer NOT NULL DEFAULT 0
  `;
  // Paiement en ligne : chaque restaurant encaisse sur son propre compte
  // Stripe, relié à la plateforme. Vide tant qu'il ne l'a pas activé.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS stripe_account_id text UNIQUE,
      ADD COLUMN IF NOT EXISTS stripe_charges_enabled boolean NOT NULL DEFAULT false
  `;
  // Mode Stripe (« test » ou « live ») du compte relié : un compte de test
  // n'existe pas en production. Les comptes reliés avant l'ajout de cette
  // colonne l'ont tous été en mode test.
  await sql`
    ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS stripe_account_mode text
  `;
  // Clé d'idempotence de la création de compte en cours. Elle n'est conservée
  // que tant que le résultat est inconnu (requête pas encore terminée, ou
  // coupure). Une erreur Stripe l'efface : la réutiliser rejouerait cette
  // erreur pendant 24 h, même une fois la cause corrigée.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS stripe_account_idempotency_key text
  `;
  await sql`
    UPDATE restaurants SET stripe_account_mode = 'test'
    WHERE stripe_account_id IS NOT NULL AND stripe_account_mode IS NULL
  `;
  // Abonnement Stripe Billing, sur le compte plateforme (pas le compte
  // connecté qui encaisse les commandes). Vide tant que le restaurateur
  // ne s'abonne pas : aucun restaurant existant n'est facturé par cette
  // migration. stripe_billing_mode distingue un client de test d'un client
  // live. stripe_trial_consumed empêche d'offrir l'essai une seconde fois.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS stripe_customer_id text,
      ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
      ADD COLUMN IF NOT EXISTS stripe_subscription_status text,
      ADD COLUMN IF NOT EXISTS stripe_billing_mode text,
      ADD COLUMN IF NOT EXISTS stripe_trial_consumed boolean NOT NULL DEFAULT false
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS restaurants_stripe_customer_id_idx
      ON restaurants (stripe_customer_id)
      WHERE stripe_customer_id IS NOT NULL
  `;
  // Essai plateforme : il commence à l'inscription, pas au paiement.
  // Les restaurants déjà en base reçoivent leur essai dans
  // backfillPlatformTrials(), une seule fois (trial_ends_at reste vide
  // tant que ce passage n'a pas eu lieu).
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS trial_started_at timestamptz,
      ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz,
      ADD COLUMN IF NOT EXISTS stripe_status_since timestamptz
  `;
  // Démonstration publique. Seul ce drapeau exempte de la facturation,
  // des emails d'essai et de l'encaissement Stripe. Le seed le pose.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false
  `;
  await backfillPlatformTrials();
  // Emails de fin d'essai, un par restaurant : J-3 et le jour où l'essai
  // se termine. Null tant que l'envoi n'a pas abouti, pour ne jamais
  // renvoyer le même message. Voir src/lib/trial-email.ts.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS trial_j3_email_sent_at timestamptz,
      ADD COLUMN IF NOT EXISTS trial_ended_email_sent_at timestamptz
  `;
  // Prise de commande : interrupteur manuel du restaurateur et horaires
  // (src/lib/service-hours.ts). Sans horaires, les commandes sont ouvertes
  // à toute heure, comme avant.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS orders_paused boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS opening_hours jsonb
  `;
  // Accès équipe : empreinte du code (jamais le code lui-même), voir auth.ts.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS team_code_hash text,
      ADD COLUMN IF NOT EXISTS team_code_created_at timestamptz
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS restaurant_owners (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      email text UNIQUE NOT NULL,
      password_hash text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  // Vérification d'email. NULL = pas encore confirmée. Le remplissage des
  // comptes déjà présents est plus bas, une seule fois.
  await sql`
    ALTER TABLE restaurant_owners
      ADD COLUMN IF NOT EXISTS email_verified_at timestamptz
  `;
  // Date d'acceptation de l'accord de sous-traitance, à l'inscription.
  // NULL : compte créé sans cette case (démonstration, tests, comptes antérieurs).
  await sql`
    ALTER TABLE restaurant_owners
      ADD COLUMN IF NOT EXISTS dpa_accepted_at timestamptz
  `;
  // On stocke l'empreinte du jeton, jamais le jeton lui-même : une fuite de
  // la base ne permettrait donc pas de réinitialiser les mots de passe.
  await sql`
    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash text PRIMARY KEY,
      owner_id text NOT NULL REFERENCES restaurant_owners(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL,
      used_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      name text NOT NULL,
      position integer NOT NULL
    )
  `;
  // Noms traduits (en, es, de). Le français reste dans name.
  await sql`
    ALTER TABLE categories
      ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}'
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS menu_items (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      category_id text NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      name text NOT NULL,
      description text NOT NULL DEFAULT '',
      price numeric(10, 2) NOT NULL,
      available boolean NOT NULL DEFAULT true
    )
  `;
  // Photo facultative du plat. Le fichier vit dans une table à part pour que
  // la lecture du menu ne charge jamais les images ; photo_updated_at sert de
  // numéro de version dans l'adresse de l'image (cache navigateur sûr).
  await sql`
    ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS photo_updated_at timestamptz
  `;
  // Allergènes à déclaration obligatoire présents dans le plat (codes de
  // src/lib/allergens.ts). Vide tant que le restaurant n'a rien coché.
  await sql`
    ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS allergens text[] NOT NULL DEFAULT '{}'
  `;
  // Groupes d'options du plat (cuisson, suppléments…), voir src/lib/menu-options.ts.
  await sql`
    ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS option_groups jsonb NOT NULL DEFAULT '[]'
  `;
  // Nom et description traduits (en, es, de). Le français reste dans les
  // colonnes name et description. Voir migrations/20261130_menu_translations.sql.
  await sql`
    ALTER TABLE menu_items
      ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}'
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS menu_item_photos (
      menu_item_id text PRIMARY KEY REFERENCES menu_items(id) ON DELETE CASCADE,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      data bytea NOT NULL,
      content_type text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS restaurant_tables (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      name text NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      reference_number integer NOT NULL,
      table_id text REFERENCES restaurant_tables(id) ON DELETE SET NULL,
      table_name text NOT NULL,
      lines jsonb NOT NULL,
      total numeric(10, 2) NOT NULL,
      note text NOT NULL DEFAULT '',
      status text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  // Email du client, facultatif : renseigné seulement s'il souhaite un reçu.
  await sql`
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_email text
  `;
  // Suivi du paiement en ligne. 'non_requis' pour les restaurants qui
  // encaissent en salle ; une commande 'en_attente' n'est pas envoyée en
  // cuisine tant que Stripe n'a pas confirmé le paiement.
  await sql`
    ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'non_requis',
      ADD COLUMN IF NOT EXISTS stripe_checkout_session_id text,
      ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text,
      ADD COLUMN IF NOT EXISTS paid_at timestamptz
  `;
  // L'identifiant de tentative est privé et permet de rejouer un envoi ambigu.
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS request_key text, ADD COLUMN IF NOT EXISTS request_hash text`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS orders_restaurant_request_key_idx ON orders (restaurant_id, request_key) WHERE request_key IS NOT NULL`;
  // Compteur d'ouvertures du menu, par restaurant et par jour (heure de
  // Paris). Uniquement des totaux : aucune donnée sur les visiteurs.
  await sql`
    CREATE TABLE IF NOT EXISTS menu_views (
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      day date NOT NULL,
      source text NOT NULL,
      views integer NOT NULL DEFAULT 0,
      PRIMARY KEY (restaurant_id, day, source)
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS orders_restaurant_created_idx
      ON orders (restaurant_id, created_at DESC)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS menu_items_restaurant_idx ON menu_items (restaurant_id)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS categories_restaurant_idx ON categories (restaurant_id)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS restaurant_tables_restaurant_idx ON restaurant_tables (restaurant_id)
  `;
  // Pourboire (désactivé tant que le restaurateur ne l'ouvre pas) et montant
  // déjà encaissé quand l'addition est partagée. Le fichier SQL du dépôt
  // reprend les mêmes instructions : db/migrations/20261130160000_tips_and_bill_split.sql
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS tips_enabled boolean NOT NULL DEFAULT false
  `;
  // Avis Google. Colonnes nulles ou à faux par défaut : les restaurants déjà
  // en base ne changent pas de comportement. Le lien et le Place ID viennent
  // du restaurateur ; la ville ne sert qu'à une recherche automatique si
  // GOOGLE_PLACES_API_KEY est définie. Les invitations partent une fois par
  // paiement, deux minutes après la confirmation Stripe.
  await sql`
    ALTER TABLE restaurants
      ADD COLUMN IF NOT EXISTS google_place_id text,
      ADD COLUMN IF NOT EXISTS google_review_url text,
      ADD COLUMN IF NOT EXISTS google_reviews_enabled boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS google_review_clicks integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS google_review_city text
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS google_review_invitations (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      payment_key text NOT NULL,
      customer_email text NOT NULL,
      review_url text NOT NULL,
      send_after timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      claimed_at timestamptz,
      resend_email_id text,
      sent_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS google_review_invitations_payment_key_idx
      ON google_review_invitations (payment_key)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS google_review_invitations_due_idx
      ON google_review_invitations (send_after)
      WHERE status = 'pending'
  `;
  await sql`
    ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS tip numeric(10, 2) NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS paid_amount numeric(10, 2) NOT NULL DEFAULT 0
  `;
  await sql`
    UPDATE orders
    SET paid_amount = total
    WHERE payment_status = 'paye' AND paid_amount = 0
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS bill_payments (
      id text PRIMARY KEY,
      restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      table_id text REFERENCES restaurant_tables(id) ON DELETE SET NULL,
      table_name text NOT NULL DEFAULT '',
      amount numeric(10, 2) NOT NULL,
      tip numeric(10, 2) NOT NULL DEFAULT 0,
      status text NOT NULL,
      share_kind text NOT NULL,
      equal_parts integer,
      allocations jsonb NOT NULL,
      tip_by_order jsonb NOT NULL DEFAULT '[]',
      order_ids text[] NOT NULL,
      refunded_order_ids text[] NOT NULL DEFAULT '{}',
      client_token text,
      stripe_checkout_session_id text,
      stripe_payment_intent_id text,
      created_at timestamptz NOT NULL DEFAULT now(),
      paid_at timestamptz,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS bill_payments_checkout_session_idx
      ON bill_payments (stripe_checkout_session_id)
      WHERE stripe_checkout_session_id IS NOT NULL
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS bill_payments_payment_intent_idx
      ON bill_payments (stripe_payment_intent_id)
      WHERE stripe_payment_intent_id IS NOT NULL
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS bill_payments_open_client_token_idx
      ON bill_payments (restaurant_id, client_token)
      WHERE client_token IS NOT NULL AND status = 'en_attente'
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS bill_payments_restaurant_status_idx
      ON bill_payments (restaurant_id, status, created_at DESC)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS bill_payments_order_ids_idx
      ON bill_payments USING gin (order_ids)
  `;
  // Partage annoncé : les parts d'une même addition se retrouvent par groupe.
  // Les lignes déjà là restent sans groupe (part payée seule).
  await sql`
    ALTER TABLE bill_payments
      ADD COLUMN IF NOT EXISTS split_group_id text,
      ADD COLUMN IF NOT EXISTS share_index integer
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS bill_payments_split_group_idx
      ON bill_payments (restaurant_id, split_group_id)
      WHERE split_group_id IS NOT NULL
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS stripe_webhook_events (
      event_id text PRIMARY KEY,
      event_type text NOT NULL,
      status text NOT NULL,
      received_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  // Lien de confirmation d'email. Seule l'empreinte du jeton est stockée.
  await sql`
    CREATE TABLE IF NOT EXISTS email_verifications (
      token_hash text PRIMARY KEY,
      owner_id text NOT NULL REFERENCES restaurant_owners(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL,
      used_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS email_verifications_owner_idx ON email_verifications (owner_id)
  `;
  await verifyExistingOwners();
}

/**
 * Les comptes déjà en base au premier démarrage de cette version sont
 * vérifiés. Le passage est enregistré : un compte créé ensuite, encore
 * sans confirmation, n'est pas marqué vérifié au redémarrage suivant.
 */
async function verifyExistingOwners(): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    WITH inserted AS (
      INSERT INTO schema_migrations (id)
      VALUES ('2026-11-30-verify-existing-owners')
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    )
    UPDATE restaurant_owners
    SET email_verified_at = created_at
    WHERE email_verified_at IS NULL
      AND EXISTS (SELECT 1 FROM inserted)
  `;
}

/**
 * Donne un essai aux restaurants créés avant cette version, sans toucher
 * à ceux qui ont déjà une date de fin. Un abonnement qui ouvre déjà les
 * commandes (dans le mode Stripe courant) ne reçoit pas un second essai :
 * sa date de fin est posée à maintenant. Les autres, y compris un
 * abonnement de test ignoré en production, partent pour 14 jours à partir
 * de ce démarrage, pour ne pas couper les comptes existants le jour du
 * déploiement.
 */
export async function backfillPlatformTrials(): Promise<void> {
  const mode = currentStripeMode();
  await sql`
    UPDATE restaurants
    SET trial_started_at = now(),
        trial_ends_at = now() + (${TRIAL_PERIOD_DAYS} * interval '1 day')
    WHERE trial_ends_at IS NULL
      AND NOT is_demo
      AND NOT (
        stripe_billing_mode IS NOT DISTINCT FROM ${mode}
        AND COALESCE(stripe_subscription_status, '') IN ('trialing', 'active', 'past_due', 'paused')
      )
  `;
  await sql`
    UPDATE restaurants
    SET trial_started_at = COALESCE(trial_started_at, now()),
        trial_ends_at = COALESCE(trial_ends_at, now())
    WHERE trial_ends_at IS NULL
      AND NOT is_demo
      AND stripe_billing_mode IS NOT DISTINCT FROM ${mode}
      AND stripe_subscription_status IN ('trialing', 'active', 'past_due', 'paused')
  `;
  await sql`
    UPDATE restaurants
    SET stripe_status_since = now()
    WHERE stripe_subscription_status = 'past_due'
      AND stripe_status_since IS NULL
  `;
}

/**
 * Les identifiants de commande servent de jeton d'accès à la page de suivi
 * (/r/<slug>/commande/<id> affiche le détail et le total au porteur du lien).
 * Ils doivent donc être imprévisibles : Math.random n'est pas cryptographique
 * et se prédit, ce qui permettrait de lire les commandes d'autres clients.
 */
export function createId(): string {
  return randomBytes(12).toString("base64url");
}
