-- The days a period began and ended. Kept for the person alone: no alert, no family share and no AI reads this table.
CREATE TABLE IF NOT EXISTS cycles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    began_on DATE NOT NULL,
    ended_on DATE,
    note VARCHAR(200) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id),
    UNIQUE (user_id,began_on),
    CHECK (ended_on IS NULL OR ended_on>=began_on)
);
