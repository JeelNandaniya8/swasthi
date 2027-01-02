-- Time spent with books, as the person wrote it. No goal is kept, because none is asked for.
CREATE TABLE IF NOT EXISTS study_times (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    subject VARCHAR(60) NOT NULL DEFAULT '',
    minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
    day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
CREATE INDEX IF NOT EXISTS study_times_owner ON study_times(user_id,day DESC,id DESC);
