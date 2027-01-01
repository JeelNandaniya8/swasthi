-- The health of the people someone looks after: a grandmother, a father, a small child. Kept by the one who cares for them.
CREATE TABLE IF NOT EXISTS kin (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    name VARCHAR(60) NOT NULL CHECK (name<>''),
    born_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS kin_one_name ON kin(user_id,LOWER(name));
CREATE TABLE IF NOT EXISTS kin_notes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kin_id INTEGER NOT NULL REFERENCES kin(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    kind VARCHAR(12) NOT NULL CHECK (kind IN ('pressure','sugar','weight','temperature','oxygen','blood','allergies','conditions','medicines','ache','visit','rasi','word')),
    value NUMERIC(6,2),
    second NUMERIC(6,2),
    words VARCHAR(280) NOT NULL DEFAULT '',
    day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id),
    CHECK (value IS NOT NULL OR words<>'')
);
CREATE INDEX IF NOT EXISTS kin_notes_owner ON kin_notes(user_id,kin_id,day DESC,id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS kin_one_rasi ON kin_notes(kin_id,words) WHERE kind='rasi';
