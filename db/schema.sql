CREATE TABLE IF NOT EXISTS visitors (
 id uuid PRIMARY KEY, acknowledged_version text, acknowledged_at timestamptz,
 expires_at timestamptz NOT NULL DEFAULT now() + interval '365 days'
);
CREATE TABLE IF NOT EXISTS chain (
 id integer PRIMARY KEY CHECK(id=1), hash text NOT NULL, input_hash text NOT NULL,
 contribution_id uuid, version bigint NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS jobs (
 sequence bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 id uuid PRIMARY KEY, visitor_id uuid NOT NULL REFERENCES visitors(id),
 idempotency_key uuid NOT NULL, payload_hash text NOT NULL,
 action text NOT NULL CHECK(action IN ('contribution','draw')), payload jsonb NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','processing','complete','failed')),
 created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
 result jsonb, error text, share_token text UNIQUE,
 UNIQUE(visitor_id,idempotency_key)
);
CREATE INDEX IF NOT EXISTS jobs_queue ON jobs(sequence) WHERE status IN ('queued','processing');
CREATE TABLE IF NOT EXISTS events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 job_id uuid NOT NULL UNIQUE REFERENCES jobs(id), data jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cap_nonces (signature text PRIMARY KEY, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS cap_tokens (token_key text PRIMARY KEY, scope text NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS rate_limits (key text PRIMARY KEY, count integer NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS upstream (id integer PRIMARY KEY CHECK(id=1), next_at timestamptz NOT NULL);
INSERT INTO upstream VALUES (1, now()) ON CONFLICT DO NOTHING;
