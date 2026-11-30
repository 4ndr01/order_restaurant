-- Pourboire au paiement à table, et partage de l'addition.
--
-- À appliquer sur Neon (production comprise) avant le déploiement de ce code,
-- ou en même temps. Les mêmes instructions sont aussi rejouées au démarrage
-- de l'application (ensureSchema), toutes idempotentes : les relancer ne
-- change rien une seconde fois.
--
-- Cette migration ne touche pas Stripe : pas de compte, pas de webhook, pas de secret.

ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS tips_enabled boolean NOT NULL DEFAULT false;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS tip numeric(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount numeric(10, 2) NOT NULL DEFAULT 0;

-- Commandes déjà encaissées avant le partage : le montant payé est le total.
UPDATE orders
SET paid_amount = total
WHERE payment_status = 'paye'
  AND paid_amount = 0;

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
);

CREATE UNIQUE INDEX IF NOT EXISTS bill_payments_checkout_session_idx
  ON bill_payments (stripe_checkout_session_id)
  WHERE stripe_checkout_session_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS bill_payments_payment_intent_idx
  ON bill_payments (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS bill_payments_open_client_token_idx
  ON bill_payments (restaurant_id, client_token)
  WHERE client_token IS NOT NULL AND status = 'en_attente';

CREATE INDEX IF NOT EXISTS bill_payments_restaurant_status_idx
  ON bill_payments (restaurant_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS bill_payments_order_ids_idx
  ON bill_payments USING gin (order_ids);

-- Idempotence des notifications Stripe : un même event_id n'est appliqué qu'une fois.
CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  status text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
