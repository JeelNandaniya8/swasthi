-- What is running out at home can be shown to someone close. It is off until the person switches it on.
ALTER TABLE family_shares ADD COLUMN IF NOT EXISTS supplies BOOLEAN NOT NULL DEFAULT FALSE;
