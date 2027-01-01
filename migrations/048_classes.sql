-- A student's classes: when each one meets, how often they must be there, and which ones they were at.
CREATE TABLE IF NOT EXISTS classes (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    place VARCHAR(80) NOT NULL DEFAULT '',
    need SMALLINT NOT NULL DEFAULT 75 CHECK (need BETWEEN 0 AND 100),
    -- What was already counted before Swasthi. An edit can move it below zero, never the total.
    before_held SMALLINT NOT NULL DEFAULT 0,
    before_there SMALLINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE TABLE IF NOT EXISTS class_times (
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    weekday SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
    starts TIME NOT NULL,
    PRIMARY KEY (class_id, weekday, starts)
);
CREATE TABLE IF NOT EXISTS class_marks (
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    starts TIME NOT NULL,
    state VARCHAR(6) NOT NULL CHECK (state IN ('there','missed','off')),
    PRIMARY KEY (class_id, day, starts)
);
