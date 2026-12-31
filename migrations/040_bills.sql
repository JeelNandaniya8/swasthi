-- Bills keep one next due date. Each payment is its own row, so history survives edits.
CREATE TABLE IF NOT EXISTS bills (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL,
    title VARCHAR(120) NOT NULL,
    amount NUMERIC(12,2) CHECK (amount > 0),
    due_date DATE NOT NULL,
    due_day SMALLINT NOT NULL CHECK (due_day BETWEEN 1 AND 31),
    repeats VARCHAR(8) NOT NULL DEFAULT 'monthly' CHECK (repeats IN ('once','monthly','yearly')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS bills_owner_due ON bills(user_id, due_date) WHERE active;
CREATE TABLE IF NOT EXISTS bill_payments (
    id BIGSERIAL PRIMARY KEY,
    bill_id BIGINT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    due_date DATE NOT NULL,
    amount NUMERIC(12,2),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (bill_id, due_date)
);
CREATE INDEX IF NOT EXISTS bill_payments_owner ON bill_payments(user_id, paid_at DESC);
