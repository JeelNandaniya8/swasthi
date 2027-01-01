-- Something a person is saving for, and every time they put some aside or took some out.
CREATE TABLE IF NOT EXISTS dreams (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    name VARCHAR(80) NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    hoped_by DATE,
    came_true DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE TABLE IF NOT EXISTS dream_moves (
    id BIGSERIAL PRIMARY KEY,
    dream_id BIGINT NOT NULL REFERENCES dreams(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    -- Above zero was put aside, below zero was taken out.
    amount NUMERIC(12,2) NOT NULL CHECK (amount <> 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS dream_moves_owner ON dream_moves(user_id, created_at);
CREATE INDEX IF NOT EXISTS dream_moves_dream ON dream_moves(dream_id, id DESC);
