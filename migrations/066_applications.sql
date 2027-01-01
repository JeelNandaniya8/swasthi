-- Places someone has asked to take them: an internship, a job, a college, a scholarship, and how far each has come.
CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    place VARCHAR(80) NOT NULL CHECK (place<>''),
    role VARCHAR(80) NOT NULL DEFAULT '',
    stage VARCHAR(8) NOT NULL DEFAULT 'sent' CHECK (stage IN ('ready','sent','called','yes','no')),
    day DATE,
    at TIME,
    sent_on DATE,
    moved_on DATE NOT NULL,
    note VARCHAR(300) NOT NULL DEFAULT '',
    remind BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id,client_id)
);
CREATE INDEX IF NOT EXISTS applications_owner_idx ON applications(user_id,stage,day);
