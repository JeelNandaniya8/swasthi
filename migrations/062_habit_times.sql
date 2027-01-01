-- Water is drunk many times in a day. A habit's day can hold how many times, and every old day holds one.
ALTER TABLE habit_entries ADD COLUMN IF NOT EXISTS times SMALLINT NOT NULL DEFAULT 1 CHECK (times BETWEEN 1 AND 99);
