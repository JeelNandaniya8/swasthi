-- starts_at is the first occurrence. Weekly meetings keep its local weekday and time.
CREATE TABLE IF NOT EXISTS meetings (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    title VARCHAR(120) NOT NULL,
    place VARCHAR(500) NOT NULL DEFAULT '',
    starts_at TIMESTAMPTZ NOT NULL,
    minutes SMALLINT NOT NULL CHECK (minutes BETWEEN 5 AND 720),
    repeats TEXT NOT NULL CHECK (repeats IN ('once','weekly')),
    remind_minutes SMALLINT CHECK (remind_minutes IN (60,180,1440)),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS meetings_owner ON meetings(user_id, starts_at);
CREATE TABLE IF NOT EXISTS meeting_notes (
    id BIGSERIAL PRIMARY KEY,
    meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    held_at TIMESTAMPTZ NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    next_step VARCHAR(200) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (meeting_id, held_at)
);
CREATE INDEX IF NOT EXISTS meeting_notes_owner ON meeting_notes(user_id, held_at DESC);
