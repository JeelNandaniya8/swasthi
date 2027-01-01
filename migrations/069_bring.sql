-- What a home needs from the market. One open line for each thing, however often it is said.
CREATE TABLE IF NOT EXISTS bring_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    line SMALLINT NOT NULL DEFAULT 0,
    name VARCHAR(80) NOT NULL CHECK (name<>''),
    amount VARCHAR(40) NOT NULL DEFAULT '',
    brought_at TIMESTAMPTZ,
    brought_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id,line)
);
CREATE UNIQUE INDEX IF NOT EXISTS bring_open_idx ON bring_items(user_id,LOWER(name)) WHERE brought_at IS NULL;
CREATE INDEX IF NOT EXISTS bring_brought_idx ON bring_items(user_id,brought_at DESC) WHERE brought_at IS NOT NULL;
-- The list can be shown to someone close, who can then mark what they brought. It is off until the person switches it on.
ALTER TABLE family_shares ADD COLUMN IF NOT EXISTS bring BOOLEAN NOT NULL DEFAULT FALSE;
