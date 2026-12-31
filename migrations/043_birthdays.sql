-- Month and day only. Swasthi never needs to know how old someone is.
ALTER TABLE people ADD COLUMN IF NOT EXISTS birthday CHAR(5) CHECK (birthday ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$');
