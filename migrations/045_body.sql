-- What a doctor asks: lasting facts, and numbers a person measured. Swasthi keeps them and never says what they mean.
CREATE TABLE IF NOT EXISTS body_facts (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(12) NOT NULL CHECK (kind IN ('blood','allergies','conditions','medicines')),
    value VARCHAR(400) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, kind)
);
CREATE TABLE IF NOT EXISTS body_readings (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    kind VARCHAR(12) NOT NULL CHECK (kind IN ('pressure','sugar','weight','temperature','oxygen')),
    value NUMERIC(6,2) NOT NULL CHECK (value > 0),
    second NUMERIC(6,2) CHECK (second > 0),
    meal VARCHAR(8) NOT NULL DEFAULT '' CHECK (meal IN ('','fasting','after')),
    taken_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id),
    CHECK ((kind = 'pressure') = (second IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS body_readings_owner ON body_readings(user_id, kind, taken_at DESC, id DESC);
