# Conversational saves and controlled context

Signed-in chat asks for missing details and can propose one task, general reminder, note, habit, journal entry, check-in or general memory per reply. Explicit “Add task: …”, “Save note: …” and daily/weekly habit commands can create labelled previews without any AI request, including Gujarati/Hindi task/note prefixes. Ambiguous dates and ordinary conversation use AI. Model-generated previews use the same reply without a second AI call. The user reviews editable fields and presses Save. Memory additionally needs explicit future-use consent. A message-owned receipt makes confirmation retries once-only. Clinical routines and health profiles retain their separate review/consent flow.

Chat context defaults off for Planner tasks, general reminders and selected Classroom assignments. The chat context control independently enables each source. Only up to 20 account-owned records per source are sent, with text limits; source labels accompany the reply. Revocation affects future replies, not earlier saved answers. File-only replies exclude this workspace context. Notes are never read automatically. Consents and save receipts are included in account export and removed through account deletion.

# Free general background alerts

The existing public-repository Actions workflow has a final general-alert step using the already configured Classroom scheduler credential. Server-side `BACKGROUND_ALERTS_ENABLED=true` gates its separate endpoint. Both the initial query and atomic claim exclude medication schedules, including digests and legacy general reminders explicitly mentioning medicine/insulin/injections, regardless of the clinical beta flag. This endpoint never calls medication scheduling, sends emails, or uses AI.

Configure matching VAPID public/private keys and an HTTPS or mailto contact subject on Render. Do not rotate a working pair casually: existing devices must resubscribe after key rotation. Users enable notifications individually in Account and can send a private test alert. Provider acceptance is not physical receipt. No reminder details are sent to the lock screen.

## The clock

GitHub's schedule is only the backup: in late 2026 it ran 3 to 5 times a day instead of 96. The main clock is a small Neon Function, `functions/alertsclock/index.mjs`, called by a Neon schedule trigger every 30 minutes from 06:30 to 23:00 India time. It posts to `/api/cron/background-alerts`, repeats while batches are full, and ignores retries older than 20 minutes. Database claims keep one alert from going twice, even when both clocks run. Every 30 minutes is enough because the shortest meeting alert is one hour ahead, and it lets the free database sleep between runs.

Set it up once:

1. Make a new random secret. Save it on Render as `ALERTS_CLOCK_SECRET`. Do not reuse the Classroom one.
2. Deploy the function on the main Neon branch: `neon functions deploy alertsclock --src functions/alertsclock --no-bundle --env ALERTS_CLOCK_SECRET=... --env ALERTS_URL=https://saathi-md5w.onrender.com/api/cron/background-alerts`.
3. Add the trigger: `neon triggers create --function-slug alertsclock --name alerts-clock --cron '*/30 1-17 * * *'` (UTC).
4. Read its log line after the next half hour: `neon logs query --source function --service-name neon-function/alertsclock`.

A trigger copied to another Neon branch stays off until someone turns it on there.

Account shows unverified/stale scheduler status after 45 minutes and the latest failed device delivery. One dispatch makes at most 10 deliveries; free infrastructure can still delay or drop runs. It is best-effort, unsuitable for time-critical medication or emergency alerts. Existing protected `CRON_SECRET` delivery is unchanged.

On a permitted Android device, enable alerts, send a test, lock the device and observe the alert. On iPhone, install the web app to Home Screen and enable alerts from there. Then schedule a general reminder, close the app, and verify the actual locked-device notification. Repeat after disabling permission and reconnecting. These physical checks cannot be replaced by automated server tests.
