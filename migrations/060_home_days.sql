-- Something at home can come round after some days or weeks too, and after any number of months up to two years.
ALTER TABLE home_things ADD COLUMN IF NOT EXISTS every_days SMALLINT CHECK (every_days BETWEEN 1 AND 365);
ALTER TABLE home_things DROP CONSTRAINT IF EXISTS home_things_every_months_check;
ALTER TABLE home_things ADD CONSTRAINT home_things_every_months_check CHECK (every_months BETWEEN 1 AND 24);
