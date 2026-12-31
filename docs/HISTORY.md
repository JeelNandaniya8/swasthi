# Release notes

What changed and why, kept from the original README. Newer work is described in its pull requests.

## September reliability release

- Official Google identity verification replaces the insecure email-only fallback. `GOOGLE_CLIENT_ID` must be configured; otherwise email signup remains available.
- Pending or expired signup requests no longer reserve usernames. The final OTP verification still enforces unique confirmed usernames.
- Validated, owned mock tests hide answers before submission, preserve one scored attempt and enforce a server deadline. Mindmaps fail clearly when AI content is unavailable or malformed.
- Wellbeing tools provide general preparation prompts, optional sounds and comfortable 4-second inhale / 6-second exhale pacing. They do not diagnose, prescribe or promise healing. Reminders use the user’s actual saved schedule.
- Verified payment orders check ownership, amount, capture, signatures and expiry. Webhooks and repeated confirmations are idempotent; full refunds revoke the remaining purchased time.
- Referral rewards require a verified invitee, one day and a completed task or test, capped at 28 days. No automatic reward is issued merely for a Google login.
- Shared readable workspace styling, compact chat sound controls, signup first on mobile, optional completion sounds and name-free scorecards by default.

Migration `015` retires existing sessions **once** because the old Google fallback accepted an email without identity proof. Existing users must sign in again. It does not delete their saved content. Existing finite paid grants are retained; undated legacy upgrades do not count as paid access.

## Streaming and navigation

Streaming recovery release: the browser reads UTF-8 chunks directly with Fetch, including regenerated answers. Stop and connection errors preserve received text on the current screen with an unsaved notice. Retries reuse the request ID. Partial replies are not persisted. The Render entrypoints use one worker and eight threads so a long response does not monopolize the sole worker. Verify a logged-in streaming request in browser Network timing after deployment; local chunk tests cannot prove CDN delivery.

Workspace navigation release (`2026-09-09-workspace-navigation`): Dashboard section changes now create history entries, while successful sign-in replaces the login entry. Valid sessions revisiting `/account` return to the workspace. Each dashboard section loads independently and can recover through Retry; failed requests do not trigger logout unless the server returns 401. Private pages are marked no-store and streaming responses retain no-transform. Heading tracking uses normal spacing across the workspace and public pages. Care shortcuts remain optional; journal entries and check-ins are not sent to the AI.

Regression checks run the production navigation and request functions against a DOM/history model, including Today → Planner/Reminders/Memory → Back → Forward, preserved drafts, deep links, mobile focus, missing notifications, connection failures, Retry and sign-in history. After deployment, repeat these paths in a real signed-in browser at desktop and mobile widths, including refreshed deep links and Stop during a Gujarati reply. The automated model does not verify rendered layout or live proxy streaming.

## Daily workspace update (15 September 2026)

Dashboard navigation now opens Today, Study, Care and Notes directly; other tools remain in More. Study supports up to 30 subject spaces, each with 300 owned links to chats, attachments, notes, mock tests and mindmaps. Deleting a subject never deletes its original resources; deleting an original removes its link automatically.

Wrong mock-test answers and flashcards marked Review again enter a private revision queue. Again schedules ten minutes, Hard one day, and Got it progresses through 1, 3, 7, 14 and 30 days. Version checks prevent stale or repeated answers from advancing a card twice. Include past work imports the most recent 100 tests and 100 flashcard sets without additional AI calls or resetting review dates.

Care offers a listening draft, a small step, and a preview of lower-priority dated tasks to move to tomorrow. Only explicitly selected tasks change; stale dates, changed priorities and changed timezone proposals are rejected. High-priority tasks and reminders remain as configured.

Account > Your rhythm saves an IANA timezone, browser quiet hours, an optional daily reminder digest and optional milestone celebrations. Quiet hours and digests apply to browser alerts; email reminders retain their individually configured schedule. Digests use the existing protected cron endpoint, VAPID configuration and device opt-in. They send a generic summary once per device per local day when reminders are due, with bounded retries and a unique delivery claim. They do not include private titles on the lock screen. Browser delivery remains best effort. No new paid services or AI providers are required.

The skippable first-run form saves language and primary goal. Useful, Wrong and Unclear feedback stays attached to the user's own AI answer; it does not automatically send conversations elsewhere. Migration 017 is additive. New records are included in account export and cascade on account deletion. Payment activation is unchanged.


### Reply recovery update (16 September 2026)

Chat distinguishes AI access, quota, model, timeout and connection failures. A rejected model or unsupported thinking setting gets at most one compatibility retry before any output, with a successful workaround reused for three minutes. Quota and credential errors are not automatically retried, and response-stream failures are never replayed automatically. The existing Gemini defaults remain configurable through `GEMINI_FAST_MODEL` and `GEMINI_MODEL`; see [Google’s model lifecycle](https://ai.google.dev/gemini-api/docs/deprecations).

PostgreSQL connections are reused in a bounded pool per server process, with rollback before reuse and stale-connection replacement before application SQL. No failed write is replayed. The configured four-thread Render process uses at most eight pooled connections.

Unsent chat and Quick Note drafts recover on the same browser for 24 hours, scoped to the account and cleared on logout. Reattach files after refreshing. Restored note versions preserve conflict detection, and unchanged chat retries preserve their request ID.

Account → Reply performance shows browser-measured first-text and completion times. It makes no extra Gemini call and stores no message or file text. Weekly review uses saved activity in the selected timezone. Migration `018_response_insights.sql` adds timing records and task completion dates; historical completion dates are intentionally left unknown. Timings keep at most 100 records per account and remove records older than 30 days when read or written.

Deployment check: `python scripts/smoke_test.py https://YOUR-SERVICE.onrender.com`. This checks release `2026-09-16-reply-recovery`; it does not verify signed-in Gemini output or promise a production latency.

### Workspace update, 19 September 2026

Today shows up to three due or undated tasks, due revision and the latest saved chat. Search (Ctrl/Cmd+K) finds owned conversation titles/message text, notes and tasks, using literal text queries of 2–100 characters and up to 18 results. Search does not call AI.

Focus sessions run for 25 or 50 minutes, optionally linked to an open task. Server time and account-level transaction locks keep pause/resume and retries consistent across tabs. The panel can close without stopping the timer. Opening it again refreshes server state. Closing the page does not mark the linked task complete. The latest 100 sessions are retained and included in account exports. Migration `019_focus_sessions.sql` runs with the existing startup migrations.

Chat messages can be edited and resent as a new follow-up while preserving earlier messages. Reattaching an original file counts as a new upload under the existing allowance. Cancelling while the file loads does not send the edited message. Verified PDF references open an owned, sandboxed inline PDF at its cited page. Unmatched or ambiguous references stay as text. Secondary reply controls are grouped under More.

The referral panel is in Account. Today has one dismissible Care card, and the repeated chat Care banner is removed. Reminder scheduling and browser notifications remain available. Mock tests, mindmaps and the wellbeing scripts load only when opened, with retry after a failed load. Gujarati interface copy loads only when Gujarati is selected; saved user writing and AI output are not translated by the interface observer.

CI runs PostgreSQL ownership/concurrency checks, the existing Node behavior checks, and real Chromium desktop/mobile flows with local fixture responses. The browser checks require Playwright 1.62.1 (`NODE_PATH=/tmp/saathi-browser-tests/node_modules node tests/workspace_browser.cjs` after the install steps in `.github/workflows/ci.yml`). They do not send prompts to an AI provider. Provider latency and hosting wake-up time still depend on the live services.

### Classroom file selection

Selected-course sync retains Drive file references without downloading contents. See [the attachment recovery evidence and Google Picker setup](audits/2026-10-21-classroom-attachments.md). The separate per-file flow is disabled until `CLASSROOM_FILE_PICKER_ENABLED=true`; it prepares a reviewable Chat attachment and never sends to AI automatically. The existing upload allowance applies on Send.
