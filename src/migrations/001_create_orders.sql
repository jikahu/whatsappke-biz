-- 001_create_orders.sql

-- Enable pgcrypto for gen_random_uuid(); Supabase enables this by default.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Track applied migration files so the runner is idempotent.
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename   TEXT        PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Core orders table.
CREATE TABLE IF NOT EXISTS orders (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  message_sid TEXT        NOT NULL UNIQUE,
  from_number TEXT        NOT NULL,
  media_url   TEXT        NOT NULL,
  transcript  TEXT,
  order_data  JSONB,
  status      TEXT        NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'confirmed', 'failed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE UNIQUE INDEX IF NOT EXISTS orders_message_sid_idx  ON orders (message_sid);
CREATE        INDEX IF NOT EXISTS orders_from_number_idx  ON orders (from_number);
CREATE        INDEX IF NOT EXISTS orders_status_idx       ON orders (status);
CREATE        INDEX IF NOT EXISTS orders_created_at_idx   ON orders (created_at DESC);

-- Auto-update updated_at on every row update.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER orders_set_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
