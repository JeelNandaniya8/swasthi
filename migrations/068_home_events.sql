-- The life of a thing at home: when it was serviced, when it broke, when it worked again, and how far it has run.
ALTER TABLE home_things ADD COLUMN IF NOT EXISTS km_next INTEGER CHECK (km_next BETWEEN 1 AND 2000000);
CREATE TABLE IF NOT EXISTS home_events (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    thing_id BIGINT NOT NULL REFERENCES home_things(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    kind VARCHAR(5) NOT NULL CHECK (kind IN ('done','broke','fixed','km','plan')),
    words VARCHAR(80) NOT NULL DEFAULT '',
    cost NUMERIC(12,2) CHECK (cost>0),
    km INTEGER CHECK (km BETWEEN 1 AND 2000000),
    day DATE NOT NULL,
    -- What this line changed elsewhere, so that taking it back puts everything where it was.
    made BOOLEAN NOT NULL DEFAULT FALSE,
    entry_id BIGINT REFERENCES money_entries(id) ON DELETE SET NULL,
    task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
    moved_id BIGINT REFERENCES home_things(id) ON DELETE SET NULL,
    moved_from DATE,
    moved_to DATE,
    was_done DATE,
    was_km INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
CREATE INDEX IF NOT EXISTS home_events_thing_idx ON home_events(thing_id,day DESC,id DESC);
