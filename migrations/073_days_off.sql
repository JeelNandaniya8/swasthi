-- Days on which school, college or work is closed. Classes do not meet on them.
CREATE TABLE IF NOT EXISTS days_off (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    from_on DATE NOT NULL,
    until_on DATE NOT NULL,
    words VARCHAR(80) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id),
    CHECK (until_on BETWEEN from_on AND from_on+120)
);
CREATE INDEX IF NOT EXISTS days_off_owner ON days_off(user_id,until_on);
