-- An ordinary reminder state intent must not overwrite a newer state intent.
ALTER TABLE reminders ADD COLUMN active_revision BIGINT NOT NULL DEFAULT 0;

CREATE FUNCTION bump_general_reminder_active_revision() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW.active_revision := OLD.active_revision + 1;
    RETURN NEW;
END;
$$;

-- Includes legacy toggle, explicit state writes and other ordinary active updates.
-- Create replays (client_id-only updates) and medication updates do not fire this.
CREATE TRIGGER general_reminder_active_revision
BEFORE UPDATE OF active ON reminders
FOR EACH ROW WHEN (OLD.kind = 'general' AND NEW.kind = 'general')
EXECUTE FUNCTION bump_general_reminder_active_revision();
