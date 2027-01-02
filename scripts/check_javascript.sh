#!/usr/bin/env bash
set -euo pipefail

for page in account.html chat.html dashboard.html saathi.html support.html; do
  sed -n '/<script>/,/<\/script>/p' "$page" | sed '1d;$d' | node --check -
done

node --check service-worker.js
node --check chat-viewport.js
node tests/chat_viewport.cjs
node --check theme.js
node --check workspace.js
node --check chat-study.js
node --check recovery.js
node --check daily-workspace.js
for script in arrange.js paper.js sky.js lighter.js lock.js away.js plans.js answers.js statement.js phone.js mend.js deeds.js capture.js meetings.js people.js urgent.js real.js classes.js exams.js food.js supplies.js bring.js someday.js cycle.js kin.js move.js balance.js nights.js pegs.js daily.js results.js trips.js applications.js gifts.js debts.js dreams.js moments.js stories.js bills.js money.js body.js month.js week.js year.js known.js self.js study.js home.js keys.js sleep.js journal.js family.js workspace-hub.js i18n.js locale-gu.js lazy-tools.js dashboard-study.js dashboard-mindmaps.js dashboard-care.js; do node --check "$script"; done

node tests/capture.cjs
node tests/answers.cjs
node tests/deeds.cjs
node tests/stream_reader.cjs
node tests/voice_call.cjs

node tests/workspace_behavior.cjs
node tests/workspace_extras.cjs

node tests/daily_workspace.cjs
node tests/recovery.cjs
node tests/chat_recovery.cjs
node tests/chat_loading.cjs
node tests/chat_editing.cjs
node tests/chat_keyboard.cjs
node tests/chat_record_saves.cjs

node --check personal-context.js
for test in tests/chat_history_races.cjs tests/dashboard_save_races.cjs tests/notes_loading_races.cjs tests/stream_painter.cjs tests/dashboard_startup.cjs tests/calm_foundation.cjs tests/mindmap_layout.cjs; do node "$test"; done

node tests/mock_recovery.cjs

node --check care-routines.js

node --check classroom.js

node --check care-support.js

node --check locale-hi.js

node --check chat-actions.js
node --check landing-locales.js
node tests/chat_actions.cjs

node --check account-clock.js
node --check care-words.js
node --check market.js
node --check wish-words.js
node --check cycle-words.js
node --check kin-words.js
node tests/move_words.cjs
node --check night-words.js
node tests/night_words.cjs
node tests/peg_words.cjs
node --check day-words.js
node --check places.js
node tests/places.cjs
node tests/paper.cjs
node --check everyday.js
node --check trouble.js
node tests/trouble.cjs
node --check bank-words.js
node --check festivals.js
node tests/festivals.cjs
node --check get.js
node --check computer.js
node tests/bank_words.cjs
node --check chat-keep.js
node tests/care_words.cjs
node --check study-jobs.js
node tests/account_clock.cjs

node --check message-format.js
node tests/math_tables.cjs

node tests/reliability_retry_oct17.cjs
node tests/stop_receipts_oct17.cjs
node tests/quota_recovery_oct17.cjs
node tests/study_job_races.cjs
node tests/study_status.cjs
node tests/exact_links_oct17.cjs

node --check classroom-file-draft.js
node tests/classroom_file_draft.cjs

node --check functions/alertsclock/index.mjs
node tests/alerts_clock.cjs
node tests/real_signs.cjs
node tests/mend.cjs
# The browser gets the word rules with their letters written out (quick_words.py). The same language tests run on those.
sent=$(mktemp -d)
python3 quick_words.py "$sent"
cp -r tests ./*.html "$sent"/
for test in capture answers deeds places move_words night_words peg_words trouble care_words festivals mend bank_words; do (cd "$sent" && node "tests/$test.cjs"); done
rm -rf "$sent"
