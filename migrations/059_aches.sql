-- Something that hurts, in the person's own words, with the day it began and the day it stopped. A doctor asks "since when?" first.
CREATE TABLE IF NOT EXISTS body_aches (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    words VARCHAR(120) NOT NULL CHECK (words <> ''),
    began_on DATE NOT NULL,
    ended_on DATE CHECK (ended_on >= began_on),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
-- The same words are open only once.
CREATE UNIQUE INDEX IF NOT EXISTS body_aches_open ON body_aches(user_id, LOWER(words)) WHERE ended_on IS NULL;
CREATE INDEX IF NOT EXISTS body_aches_owner ON body_aches(user_id, began_on DESC, id DESC);
