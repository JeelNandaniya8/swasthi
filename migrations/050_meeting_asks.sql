-- What someone wants to ask, say or carry, written before they go.
CREATE TABLE IF NOT EXISTS meeting_asks (
    id BIGSERIAL PRIMARY KEY,
    meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    words VARCHAR(200) NOT NULL CHECK (words <> ''),
    done_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (meeting_id, words)
);
CREATE INDEX IF NOT EXISTS meeting_asks_owner ON meeting_asks(user_id, meeting_id, id);
