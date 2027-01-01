-- What went from one home to another at a wedding or a birthday: the notebook many families keep by hand.
CREATE TABLE IF NOT EXISTS gifts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    line SMALLINT NOT NULL DEFAULT 0,
    name VARCHAR(80) NOT NULL CHECK (name<>''),
    way VARCHAR(4) NOT NULL CHECK (way IN ('gave','got')),
    amount NUMERIC(12,2) CHECK (amount>0),
    thing VARCHAR(80) NOT NULL DEFAULT '',
    occasion VARCHAR(80) NOT NULL DEFAULT '',
    day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (amount IS NOT NULL OR thing<>''),
    UNIQUE (user_id,client_id,line)
);
CREATE INDEX IF NOT EXISTS gifts_owner_idx ON gifts(user_id,LOWER(name),day DESC);
