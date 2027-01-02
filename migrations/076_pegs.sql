-- Things that are away from their own place: lent, borrowed, at the repair shop or at the laundry.
CREATE TABLE IF NOT EXISTS pegs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    way VARCHAR(3) NOT NULL CHECK (way IN ('out','in')),
    why VARCHAR(4) NOT NULL DEFAULT 'use' CHECK (why IN ('use','fix','wash')),
    name VARCHAR(80) NOT NULL CHECK (name<>''),
    who VARCHAR(60) NOT NULL DEFAULT '',
    since DATE NOT NULL,
    due_on DATE,
    back_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
CREATE INDEX IF NOT EXISTS pegs_away ON pegs(user_id,due_on) WHERE back_on IS NULL;
