-- A candle may burn for as long as someone says, from one minute to two hours.
ALTER TABLE focus_sessions DROP CONSTRAINT IF EXISTS focus_sessions_duration_seconds_check;
ALTER TABLE focus_sessions ADD CONSTRAINT focus_sessions_duration_seconds_check CHECK (duration_seconds BETWEEN 60 AND 7200);
