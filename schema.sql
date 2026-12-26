CREATE TABLE IF NOT EXISTS icm_catalog (
 id integer PRIMARY KEY CHECK(id=1),
 rev integer NOT NULL DEFAULT 0,
 items jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(items)='array'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO icm_catalog(id) VALUES (1) ON CONFLICT DO NOTHING;
