-- Days away from home: where, from when to when, and what must come along. Nothing says where anyone is right now.
CREATE TABLE IF NOT EXISTS trips (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    place VARCHAR(80) NOT NULL CHECK (place<>''),
    leaves_on DATE NOT NULL,
    back_on DATE NOT NULL,
    leaves_at TIME,
    ticket VARCHAR(120) NOT NULL DEFAULT '',
    remind BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (back_on>=leaves_on),
    UNIQUE (user_id,client_id)
);
CREATE INDEX IF NOT EXISTS trips_owner_idx ON trips(user_id,back_on);
CREATE TABLE IF NOT EXISTS trip_things (
    id SERIAL PRIMARY KEY,
    trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL CHECK (name<>''),
    done BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE UNIQUE INDEX IF NOT EXISTS trip_things_name_idx ON trip_things(trip_id,LOWER(name));
