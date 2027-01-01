-- What the people at home would need to know if the person were not there to ask. One entry for each of eight fixed keys.
-- Never given to the AI and never shown to another account. Passwords and full numbers are refused before they reach this table.
CREATE TABLE IF NOT EXISTS home_keys (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(10) NOT NULL CHECK (kind IN ('call','papers','bank','cover','owed','runs','accounts','letter')),
    words VARCHAR(4000) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, kind)
);
