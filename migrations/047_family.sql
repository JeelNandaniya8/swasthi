-- What each person lets the other see. A missing row means nothing is shared.
CREATE TABLE IF NOT EXISTS family_shares (
    contact_id BIGINT NOT NULL REFERENCES trusted_contacts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    light BOOLEAN NOT NULL DEFAULT FALSE,
    bills BOOLEAN NOT NULL DEFAULT FALSE,
    home BOOLEAN NOT NULL DEFAULT FALSE,
    health BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (contact_id, user_id)
);
-- Only the last light is kept. There is no history of when someone was well.
CREATE TABLE IF NOT EXISTS family_lights (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    lit_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    words TEXT NOT NULL DEFAULT '' CHECK (char_length(words) <= 120)
);
CREATE TABLE IF NOT EXISTS family_thoughts (
    id BIGSERIAL PRIMARY KEY,
    contact_id BIGINT NOT NULL REFERENCES trusted_contacts(id) ON DELETE CASCADE,
    from_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    seen_at TIMESTAMPTZ,
    UNIQUE (contact_id, from_user)
);
