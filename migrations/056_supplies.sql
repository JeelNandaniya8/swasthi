-- What a home uses up: how much there was when it was last counted, and how fast it goes.
CREATE TABLE IF NOT EXISTS supplies (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    unit VARCHAR(20) NOT NULL DEFAULT '',
    amount NUMERIC(9,2) NOT NULL CHECK (amount >= 0),
    filled NUMERIC(9,2) NOT NULL CHECK (filled > 0),
    used NUMERIC(9,2) NOT NULL CHECK (used > 0),
    every_days SMALLINT NOT NULL CHECK (every_days IN (1,7,30)),
    counted_on DATE NOT NULL,
    remind_days SMALLINT CHECK (remind_days IN (1,3,7,14)),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS supplies_owner ON supplies(user_id);
