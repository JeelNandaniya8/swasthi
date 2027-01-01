-- What someone would like to do one day: a film, a book, a place, something to learn. There is no date and nothing is ever late.
CREATE TABLE IF NOT EXISTS someday (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    kind VARCHAR(8) NOT NULL CHECK (kind IN ('watch','read','go','learn','do')),
    title VARCHAR(120) NOT NULL CHECK (title<>''),
    told_by VARCHAR(80) NOT NULL DEFAULT '',
    lived_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
CREATE INDEX IF NOT EXISTS someday_owner_idx ON someday(user_id,lived_on,id);
