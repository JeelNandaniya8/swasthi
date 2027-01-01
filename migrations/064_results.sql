-- What the papers brought. Each subject holds its results, and what it may still need.
CREATE TABLE IF NOT EXISTS result_subjects (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL CHECK (name<>''),
    total NUMERIC(6,2) CHECK (total>0),
    aim NUMERIC(5,2) CHECK (aim>0 AND aim<=100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK ((total IS NULL)=(aim IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS result_subjects_name_idx ON result_subjects(user_id,LOWER(name));
CREATE TABLE IF NOT EXISTS results (
    id SERIAL PRIMARY KEY,
    subject_id INTEGER NOT NULL REFERENCES result_subjects(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    title VARCHAR(80) NOT NULL DEFAULT '',
    got NUMERIC(6,2) NOT NULL CHECK (got>=0),
    out_of NUMERIC(6,2) NOT NULL CHECK (out_of>0),
    day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (got<=out_of),
    UNIQUE (subject_id,client_id)
);
CREATE INDEX IF NOT EXISTS results_subject_idx ON results(subject_id,day,id);
