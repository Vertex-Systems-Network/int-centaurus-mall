CREATE TABLE IF NOT EXISTS icm_catalog (
 id integer PRIMARY KEY CHECK(id=1),
 rev integer NOT NULL DEFAULT 0,
 items jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(items)='array'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO icm_catalog(id) VALUES (1) ON CONFLICT DO NOTHING;
ALTER TABLE icm_catalog ADD COLUMN IF NOT EXISTS config jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE IF NOT EXISTS icm_orders (
 id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'Pending',
 details jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS icm_order_time ON icm_orders(created_at DESC);
CREATE TABLE IF NOT EXISTS icm_sessions (
 token_hash text PRIMARY KEY,
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS icm_sessions_expiry ON icm_sessions(expires_at);
CREATE TABLE IF NOT EXISTS icm_staff (id uuid PRIMARY KEY, name text NOT NULL, role text NOT NULL CHECK(role IN ('Viewer','Fulfillment')), key_hash text UNIQUE NOT NULL, enabled boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE icm_sessions ADD COLUMN IF NOT EXISTS staff_id uuid REFERENCES icm_staff(id);
ALTER TABLE icm_sessions ADD COLUMN IF NOT EXISTS drive jsonb;
CREATE TABLE IF NOT EXISTS icm_activity (id bigserial PRIMARY KEY, actor text NOT NULL, action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
