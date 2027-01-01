-- When a person lay down and when they got up. No target, no score.
CREATE TABLE IF NOT EXISTS sleeps (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    slept_at TIMESTAMPTZ NOT NULL,
    woke_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id),
    CHECK (woke_at IS NULL OR (woke_at > slept_at AND woke_at <= slept_at + INTERVAL '24 hours'))
);
CREATE INDEX IF NOT EXISTS sleeps_owner ON sleeps(user_id, slept_at DESC);
-- Only one night can still be going on.
CREATE UNIQUE INDEX IF NOT EXISTS sleeps_open ON sleeps(user_id) WHERE woke_at IS NULL;
