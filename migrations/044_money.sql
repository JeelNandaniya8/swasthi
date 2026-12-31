-- One period says "I have this much until that date". The newest is the current one; older ones are kept as history.
CREATE TABLE IF NOT EXISTS money_periods (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    starts_on DATE NOT NULL,
    ends_on DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (ends_on >= starts_on),
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS money_periods_owner ON money_periods(user_id, id DESC);
-- An entry belongs to the period it changes. Without one it is only a note of what happened.
CREATE TABLE IF NOT EXISTS money_entries (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_id BIGINT REFERENCES money_periods(id) ON DELETE SET NULL,
    client_id UUID NOT NULL,
    kind VARCHAR(5) NOT NULL CHECK (kind IN ('spent','came')),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    note VARCHAR(80) NOT NULL DEFAULT '',
    happened_on DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS money_entries_owner ON money_entries(user_id, happened_on DESC, id DESC);
CREATE INDEX IF NOT EXISTS money_entries_period ON money_entries(period_id);
