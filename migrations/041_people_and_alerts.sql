-- Bills and people reuse the reminder delivery path. source_id names the row that owns the alert.
ALTER TABLE reminders ADD COLUMN IF NOT EXISTS source_id BIGINT;
CREATE UNIQUE INDEX IF NOT EXISTS reminders_source_unique ON reminders(kind, source_id) WHERE source_id IS NOT NULL;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS remind_days SMALLINT CHECK (remind_days IN (0,1,3,7));
CREATE TABLE IF NOT EXISTS people (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    phone VARCHAR(24) NOT NULL DEFAULT '',
    every_days SMALLINT NOT NULL CHECK (every_days BETWEEN 1 AND 365),
    since DATE NOT NULL,
    quiet_until DATE,
    paused BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE TABLE IF NOT EXISTS person_talks (
    id BIGSERIAL PRIMARY KEY,
    person_id BIGINT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    talked_on DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (person_id, talked_on)
);
CREATE INDEX IF NOT EXISTS person_talks_owner ON person_talks(user_id, created_at DESC);
