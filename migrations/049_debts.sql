-- Money between two people. Only the person who wrote it can see it; the other person is a name, not an account.
CREATE TABLE IF NOT EXISTS debts (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    way VARCHAR(4) NOT NULL CHECK (way IN ('lent','took')),
    name VARCHAR(80) NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    returned NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (returned >= 0),
    note VARCHAR(80) NOT NULL DEFAULT '',
    since DATE NOT NULL,
    closed VARCHAR(4) CHECK (closed IN ('even','gift')),
    closed_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (returned <= amount),
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS debts_owner ON debts(user_id, closed, id DESC);
