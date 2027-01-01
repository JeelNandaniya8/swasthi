-- What someone told the person, kept in the person's own words. Never given to the AI and never shown to anyone else.
-- A story outlives the entry in "Your people" and keeps the name that person had there.
CREATE TABLE IF NOT EXISTS stories (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    person_id BIGINT REFERENCES people(id) ON DELETE SET NULL,
    who VARCHAR(80) NOT NULL,
    question VARCHAR(200) NOT NULL DEFAULT '',
    words VARCHAR(6000) NOT NULL,
    day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS stories_owner ON stories(user_id, day DESC, id DESC);
CREATE INDEX IF NOT EXISTS stories_person ON stories(person_id);
