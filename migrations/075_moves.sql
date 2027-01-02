-- Walks, runs, games and exercise, as the person wrote them. No goal is kept, because none is asked for.
CREATE TABLE IF NOT EXISTS moves (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    kind VARCHAR(10) NOT NULL CHECK (kind IN ('walk','run','ride','gym','yoga','swim','dance','game','other')),
    what VARCHAR(60) NOT NULL DEFAULT '',
    km NUMERIC(6,2) CHECK (km>0),
    minutes INTEGER CHECK (minutes BETWEEN 1 AND 1440),
    steps INTEGER CHECK (steps BETWEEN 1 AND 200000),
    day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id),
    CHECK (km IS NOT NULL OR minutes IS NOT NULL OR steps IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS moves_owner ON moves(user_id,day DESC,id DESC);
