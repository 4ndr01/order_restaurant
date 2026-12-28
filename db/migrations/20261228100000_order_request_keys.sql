ALTER TABLE orders ADD COLUMN IF NOT EXISTS request_key text, ADD COLUMN IF NOT EXISTS request_hash text;
CREATE UNIQUE INDEX IF NOT EXISTS orders_restaurant_request_key_idx ON orders (restaurant_id, request_key) WHERE request_key IS NOT NULL;
