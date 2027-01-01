-- How much was bought the last time, so "the gas has come" adds one cylinder and not what happened to be on the shelf.
ALTER TABLE supplies ADD COLUMN IF NOT EXISTS bought NUMERIC(9,2) CHECK (bought > 0);
