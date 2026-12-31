-- Things of the house: where something is kept, and the next date it needs someone.
CREATE TABLE IF NOT EXISTS home_things (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    title VARCHAR(120) NOT NULL,
    place VARCHAR(120) NOT NULL DEFAULT '',
    next_on DATE,
    next_day SMALLINT CHECK (next_day BETWEEN 1 AND 31),
    every_months SMALLINT CHECK (every_months IN (1,2,3,6,12)),
    remind_days SMALLINT CHECK (remind_days IN (0,1,7,30)),
    done_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS home_things_owner ON home_things(user_id, next_on);
