-- Someone with an iPhone can ask to be told when its app can be downloaded. Nothing else about the list changes.
ALTER TABLE plan_waitlist DROP CONSTRAINT IF EXISTS plan_waitlist_plan_check;
ALTER TABLE plan_waitlist ADD CONSTRAINT plan_waitlist_plan_check CHECK (plan IN ('plus', 'family', 'iphone'));
