-- What comes to a home every day: milk, the paper, a helper. Only the days that were different are written.
CREATE TABLE IF NOT EXISTS daily_comers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    name VARCHAR(60) NOT NULL CHECK (name<>''),
    unit VARCHAR(20) NOT NULL DEFAULT '',
    monthly BOOLEAN NOT NULL DEFAULT FALSE,
    rest_days SMALLINT[] NOT NULL DEFAULT '{}' CHECK (rest_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[] AND COALESCE(array_length(rest_days,1),0)<7),
    began_on DATE NOT NULL,
    ended_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
-- A new price or a new amount holds from its own day. What came before keeps the old one.
CREATE TABLE IF NOT EXISTS daily_terms (
    comer_id INTEGER NOT NULL REFERENCES daily_comers(id) ON DELETE CASCADE,
    from_day DATE NOT NULL,
    usual NUMERIC(7,2) NOT NULL CHECK (usual>0),
    rate NUMERIC(9,2) NOT NULL CHECK (rate>=0),
    PRIMARY KEY (comer_id,from_day)
);
CREATE TABLE IF NOT EXISTS daily_marks (
    comer_id INTEGER NOT NULL REFERENCES daily_comers(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    amount NUMERIC(7,2) NOT NULL CHECK (amount>=0),
    PRIMARY KEY (comer_id,day)
);
CREATE TABLE IF NOT EXISTS daily_paid (
    comer_id INTEGER NOT NULL REFERENCES daily_comers(id) ON DELETE CASCADE,
    month DATE NOT NULL CHECK (EXTRACT(DAY FROM month)=1),
    amount NUMERIC(12,2) NOT NULL CHECK (amount>=0),
    entry_id INTEGER REFERENCES money_entries(id) ON DELETE SET NULL,
    paid_on DATE NOT NULL,
    PRIMARY KEY (comer_id,month)
);
CREATE INDEX IF NOT EXISTS daily_paid_entry_idx ON daily_paid(entry_id) WHERE entry_id IS NOT NULL;
