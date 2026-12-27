-- Pilote Square uniquement, à appliquer sur la base de test.
CREATE TABLE IF NOT EXISTS square_test_exports (
  restaurant_id text NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  square_order text NOT NULL,
  square_payment text NOT NULL,
  exported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (restaurant_id, order_id)
);
