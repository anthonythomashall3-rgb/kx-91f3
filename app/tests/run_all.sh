#!/bin/bash
# LOCKqz master test runner. Runs every suite; one combined verdict.
# Safe: no root, no network required, no system changes (engine runs against fake hosts).
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"
FAILED=0
# Under libfaketime (FAKETIME set: every suite as if on a coming day) only Node and its Chromium take the moved clock whole;
# the Python and shell suites keep the real monotonic clock (Python's timed waits hang on a shifted one).
run(){ echo ""; echo "######## $1 ########"; shift
  if [ -n "${FAKETIME:-}" ] && [ "$1" != node ]; then FAKETIME_DONT_FAKE_MONOTONIC=1 "$@" || FAILED=1; else "$@" || FAILED=1; fi; }

run "1/18  Mac engine (block/unblock against fake hosts)"  bash   test_engine.sh
run "2/18  API enforcement logic (password gate)"          node   test_api_logic.mjs
run "3/18  Blocklist integrity (all AIs incl. Claude)"     node   test_blocklist.mjs
run "4/18  Mac daemon control plane (dry-run)"             bash   test_daemon.sh
run "5/18  Windows scripts structural lint"                python3 test_windows_lint.py
run "6/18  Edge cases (power loss, messy data, custom hosts)" bash test_edge_cases.sh
run "Gaps pass: messaging AI bots, warm AI connections, wildcard AI domains, pay page after install" bash test_gaps.sh
run "Linux port: policies, resolver, agent session parsing, engine, installer" python3 test_linux.py
run "Android app: project, manifest, rules, DNS filter, site + CI" python3 test_android.py
run "Download guard: wrong computer / phone / Android" node --no-warnings test_download_guard.mjs
run "7/18  Brightspace URL parsing (all quiz URL shapes)"  node   test_url_parsing.mjs
run "8/18  Live quiz-monitor status + heartbeat logic"     node   test_live_status.mjs
run "9/18 Daemon reporting end-to-end (real HTTP, mock backend)" bash test_daemon_reporting.sh
run "10/18 Mac agent + browser policy (extension replacement)" python3 test_agent.py
run "11/18 Device authentication (real API, in-memory database)" node --no-warnings test_device_auth.mjs
if command -v pwsh >/dev/null 2>&1; then
  run "12/18 Windows device signing (real lockqzd.ps1 code)" pwsh -NoProfile -File test_windows_signing.ps1
else
  echo ""; echo "######## 12/18 Windows device signing ########"; echo "  skipped: PowerShell (pwsh) not installed here; runs on Windows CI"
fi
run "13/18 Access gate + teacher self-verify"               node   test_gate.mjs
run "14/18 Signed self-update (real daemon, mock release site)" bash test_update.sh
run "15/18 Professor Sync tab + quiz gate (real sync.js, simulated Brightspace)" node --no-warnings test_sync_gate.mjs
run "Auto re-sync (zero LOCKqz requests when nothing changed) + new-quiz email" node --no-warnings test_sync_auto.mjs
run "Dashboard Sync now button (real Chromium: dashboard + Brightspace tabs)" node --no-warnings test_dashboard_sync_now.mjs
run "Sync tab closed mid-sync: LOCKqz syncs again (real background.js)" node test_sync_tab_closed.mjs
run "Professor browser extension: syncs by itself, Sync now, exam tab + gate (real Chromium, built package)" node --no-warnings test_prof_extension.mjs
run "Extension on a student computer: the exam password entered in the exam page (real Chromium, built package)" node --no-warnings test_student_fill.mjs
run "Per-class scope: LOCKqz only locks/charges a signed-up prof's class; reconnect email once per episode" node --no-warnings test_class_scope.mjs
run "16/18 Security regressions (cross-course, D1 limits, auth, rate limits)" node --no-warnings test_security.mjs
run "17/18 Student email code (once per computer; real API + fake SMTP)" node --no-warnings test_email_verify.mjs
run "Per-section billing (\$1,000 per USC section, Venmo code)" node --no-warnings test_sections.mjs
run "Student fee + automatic Venmo/Zelle matching" node --no-warnings test_pay.mjs
run "Stripe card + bank (ACH): fee-inclusive prices, signed webhook, refunds void" node --no-warnings test_stripe.mjs
run "Sweep 24 (server): access the moment the card is charged - Stripe asked directly, no wait for its notice" node --no-warnings test_sweep24.mjs
run "Sweep 24 (pay page, real Chromium): back from the card checkout = paid at once; Zelle / Venmo checks every 8 s" node --no-warnings test_sweep24_page.mjs
run "Sweep 24 (apps): unpaid at the exam - the password is asked for every few seconds" python3 test_sweep24.py
run "Sweep 25: lockqz.com answers API calls itself (one request, each visitor's own address); dashboard opens in one round" node --no-warnings test_sweep25.mjs
run "Sweep 25 (apps): the lock pass looks at the running programs once for all its lists; open AI connections cut several at a time" bash test_sweep25_apps.sh
run "Pay reminder email (one, 2 h after install, unpaid only)" node --no-warnings test_pay_nudge.mjs
run "Automatic student email only where LOCKqz is on; a held professor's classes wait for his own email; clock note as of its reading" node --no-warnings test_mail_on.mjs
run "Pay page after setup (server): the status check carries the pay page while unpaid; the pay email is off on the live site" node --no-warnings test_pay_after_setup.mjs
run "Pay page after setup (apps): opens once right after setup on Mac, Linux, Windows; never for a paid student" python3 test_pay_after_setup.py
run "Student card auto-renew (reminder, off-session charge, failures, refunds) + /account API" node --no-warnings test_autorenew.mjs
run "Download page gear: Account + Settings, support page, pay page renewal wording (real Chromium)" node --no-warnings test_account_menu.mjs
run "Income tax on top (25%), payments credited by how they came, bank details emailed" node --no-warnings test_tax.mjs
run "Stripe one-time setup script (fake Stripe + wrangler)" bash test_stripe_setup.sh
run "High-volume email: Amazon SES (SigV4 vs AWS test vector, codes/support via SES, Gmail fallback, budgets, bulk Bcc)" node --no-warnings test_mail_ses.mjs
run "Email From lockqz.com: Resend (request shape, test list, budget, codes switch, Gmail backup on/off, bulk Bcc, 429 retry)" node --no-warnings test_mail_resend.mjs
run "Email From lockqz.com: SMTP2GO second sender (request shape, after Resend, failed-in-200, day + month budgets, codes, Bcc)" node --no-warnings test_mail_smtp2go.mjs
run "Email From lockqz.com: Mailjet third sender (request shape, after Resend and SMTP2GO, error-in-200, day + month budgets, codes, lists)" node --no-warnings test_mail_mailjet.mjs
run "Outside watch of the live site (GET /watch: database, clock, email; the Server watch workflow)" node --no-warnings test_watch.mjs
run "5-minute watch Worker (looks, tells once, again after 6 h, fine again; by hand)" node --no-warnings test_watch_worker.mjs
run "A laptop that slept catches up by the clock (list additions, update check; Mac/Linux helper, Windows rule)" python3 test_wake_catchup.py
run "Helper: a computer that runs for weeks without a restart still says it is there (weekly report)" python3 test_sweep36.py
run "Web search during a quiz in Firefox (Mac, Linux) and every Linux browser: AI-free results in a new tab" python3 test_sweep36_search.py
run "A professor's sections are found by name through an index (no whole-table read)" node --no-warnings test_sections_lookup.mjs
run "Mac: a pass right after the preferences service restarted does not wait for it (AirPlay switch look)" bash test_prefs_settling.sh
run "Gmail payment script parser (forged alerts refused)" node test_pay_script.mjs
run "A payment with no memo: counted by the payer's name only when it is certain" node --no-warnings test_pay_name.mjs
run "Sweep 28: an exam attempt ends only when Brightspace or its own computer says so; live view: reopened after submit, taken without LOCKqz" node --no-warnings test_sweep28.mjs
run "Sweep 28 (apps): what the agent saw of the attempt goes with its unlock; the exam's Firefox restarted for the quiz; offline never counts" python3 test_sweep28.py
run "Sweep 28 (engines): VMs, remote shells, proxies and tunnels, local models by their files, Siri, more whole domains" bash test_sweep28_apps.sh
run "Mac engine: lsof looks at each big program at most once a minute (the lock pass repeats every 5 s)" bash test_sweep36_apps.sh
run "Brightspace's own submission email (server): each quiz's address, the one student it is about, AI back for a held computer, the professor told of a submit without LOCKqz" node --no-warnings test_mailin.mjs
run "Brightspace's own submission email (Sync): LOCKqz's address beside the professor's own in Notification Email, only it taken away" node --no-warnings test_mailin_sync.mjs
run "Brightspace's own submission email (Email Worker): the email read (multipart, quoted-printable, its links) and handed to the API" node --no-warnings test_mailin_worker.mjs
run "Sweep 35: an exam taken more than once - each unlock matched with its own attempt; every attempt's time kept" node --no-warnings test_sweep35.mjs
run "Sweep 36: a look at an exam's start page is not red; a later attempt's early unlock is; every kind of computer tested" node --no-warnings test_sweep36.mjs
run "API: every path, every caller, every odd body answers without a crash (fuzz)" node --no-warnings test_api_fuzz.mjs
run "Sweep 39: the professor's pages say what is really sent and needed (reminders, one password, same-day exams, phone rows, free accounts); Store catch-up" node --no-warnings test_sweep39.mjs
run "Exam rules: what students may use in each exam (one list of rows everywhere, saving, /bs, /password, the dashboard pill and panel)" node --no-warnings test_rules.mjs
run "Exam rules on the Mac and Linux: this exam's lists, browser policy, engines, agent (Safari), helper" python3 test_rules_apps.py
run "Sweep 40: AI inside open apps cut where it has its own address; rows whose AI cannot be turned off start blocked; a class turned off lets go of its past exams; rules with every heartbeat" node --no-warnings test_sweep40.mjs
run "Sweep 40 (apps): Notes only opens a notebook on this computer and an open row's sign-in pages; never blocks the quiz's own site; rules changed during the exam reach it" python3 test_sweep40.py
run "Sweep 41 (server, dashboard): an exam with the professor's own Brightspace password is protected like any other; his password saved and put back" node --no-warnings test_sweep41.mjs
run "Professor how-to: once, each exam, exam day - on the dashboard and on Brightspace's quiz pages, true for the live settings and checked against what LOCKqz does" node --no-warnings test_prof_howto.mjs
run "Sign-in note: while LOCKqz syncs with Brightspace (dashboard, extension popup, first-visit card), the professor is told to be signed in to Brightspace; the store packages carry it" node --no-warnings test_signin_note.mjs
run "Sweep 41: browsers without LOCKqz policies closed by the helper and engines themselves; a stopped or unloaded agent brought back and reported; unanswered unlocks stay held; scheduled checks kept on; no release held by a retired Intel Mac image" python3 test_sweep41.py
run "Sweep 42 (server, dashboard, Sync): exams another exam tool runs (LockDown Browser, Proctorio, Honorlock ...) are never taken; a class turned off stays open to LOCKqz until the Sync takes its password out; the own-password note reads /bs" node --no-warnings test_sweep42.mjs
run "Sweep 42 (apps): the Mac agent is LOCKqz's own program file (a copy elsewhere is missing); no message says LOCKqz shows the quiz password" python3 test_sweep42.py
run "Every screen in real Chromium (dashboard for a professor, an unpaid professor and the admin; the student pages on Mac, Windows, Linux, a phone): no script error, no undefined / NaN / null on screen" node --no-warnings test_ui_crawl.mjs
run "Every form in real Chromium: sign-up, sign-in, forgot password, change password, support, the pay page (prices and order from wrangler.toml)" node --no-warnings test_ui_flows.mjs
run "Sweep 43: USC's terms through Summer 2029 on their weekdays; the pay page's dates across 2027-2029 and on a leap day" node --no-warnings test_sweep43.mjs
run "Sweep 44: an exam another tool runs (Honorlock: by what it writes into the exam's description) is let go and never written over; the dashboard and the Sync panel list the same exams; class lists sorted with one collator" node --no-warnings test_sweep44.mjs
run "Sweep 45: a teaching assistant is locked however the exam opens (Preview, hidden exams); the exam's rules reach a computer that has the exam on the screen whatever LOCKqz answers; an attempt it saw is held; assistant-like role names are never an instructor's" node --no-warnings test_sweep45.mjs
run "Sweep 45 (apps): every shape of Preview locks; the agent asks from the attempt page when LOCKqz gave no password; the helper applies rules that come with no password" python3 test_sweep45.py
run "Sweep 45 (end to end): the real helper, with its own key, and the real API: a teaching assistant's Preview locks, gets the exam's rules with no password, is held until turned in" node --no-warnings test_sweep45_e2e.mjs
run "Make-ups: a past exam has the same switch as any exam; switched on, the Sync protects it and a make-up attempt is held until it is turned in (real Chromium)" node --no-warnings test_makeup.mjs
run "26 Oct fixes: one Stripe checkout per code, overpayments carried, unexpected local unlocks red, course password retired" node --no-warnings test_oct26_fixes.mjs
run "Helper hardening: fast user switching, per-user tokens, Windows monotonic cap, local-model apps" bash test_helper_hardening.sh
run "Scale guard: no API query reads a whole big table (every statement planned against the real schema)" node --no-warnings test_scale_indexes.mjs
run "Free-plan scale: server-paced helper heartbeat (BEAT_S, default 600 s) + matching live-monitor window" node --no-warnings test_heartbeat_pace.mjs
run "API audit regressions (query/row budgets, auth, identity)" node --no-warnings test_api_audit.mjs
run "Round-2 API regressions (verify, FERPA, capacity, submissions, payments, deploy contracts)" node --no-warnings test_round2_api.mjs
run "Round-3 API regressions (email-code brute force, Sync-key scope, FERPA scope, big class lists, sign-up + mail caps)" node --no-warnings test_round3_api.mjs
run "Round-2 front-end regressions (Sync gate safety, saved settings, polling)" node --no-warnings test_round2_frontend.mjs
run "Deploy secrets check (Production + Preview, both projects)" bash test_deploy_secrets.sh
run "Front-end audit regressions (dashboard + Sync panel)" node --no-warnings test_frontend_fixes.mjs
run "Sync panel = dashboard (same classes, same on/off, class switch + Send email on every class)" node --no-warnings test_class_parity.mjs
run "Professor zero-effort: default on, password rewrite, HTML emails + cron reminders + T-70 check-in, popup/field lock/notices" node --no-warnings test_prof_zero_effort.mjs
run "Past exams: 'was protected' only on proof from Brightspace (prot_at / unprot_at)" node --no-warnings test_protected_history.mjs
run "Status truth: ready/installed, protected counts, live labels, check-in, agent ready notice" node --no-warnings test_status_truth.mjs
run "Exam switch status: Saving… while a change goes in, Brightspace refused (why), the Sync's quick first step (/sync-state)" node --no-warnings test_switch_status.mjs
run "Wrong-computer guard on the student installers (Mac file on Windows and vice versa)" node --no-warnings test_download_guard.mjs
run "OSAS accommodations + quiz timing (extra time, makeups, mid-gate special access, DST, assistive tools)" node --no-warnings test_osas.mjs
run "Virtual machines: no password inside a VM/emulator, live view + gate, admin exempt, clients carry it" node --no-warnings test_vm.mjs
run "Professor fallbacks: let a student in without LOCKqz (gate + code), backup card, extension keep-awake" node --no-warnings test_letin.mjs
run "Google sign-in: one-time link, ID token checks (key, issuer, audience, expiry, nonce, domain), professor sign-in, apps offer it first" node --no-warnings test_google_signin.mjs
run "Professor sign-up by email code or USC Google (roster professors claim their email, students/TAs refused, invites still work)" node --no-warnings test_prof_signup.mjs
run "Sweep 46: a slip in a typed email corrected everywhere, one click = one code, Google sign-in always answered, the sign-in card and student pages (real Chromium)" node --no-warnings test_sweep46.mjs
run "Professor first visit: names from the class list, Chrome-only set-up on other browsers and phones, Email students chooser, plurals, menu (real Chromium)" node --no-warnings test_prof_polish.mjs
run "Professors confirmed by their verification email (no admin step; students and taken classes refused); welcome email for accounts that pay (real Chromium)" node --no-warnings test_prof_confirm.mjs
run "Bug sweep 4: student install emails name the fee and every way to pay, course codes students know (no 20263_14792), renewal email prices" node --no-warnings test_sweep4.mjs
run "Bug sweep 7: the apps' unpaid message names every way at its own price (never the 180-dollar base)" node --no-warnings test_sweep7.mjs
run "Bug sweep 8: card renewals never within 7 days of the card's own payment, partial refunds, held unlocks when D1 is full, account panel retry" node --no-warnings test_sweep8.mjs
run "Bug sweep 9: 'Access until' is what the student paid, a professor email on the student pay page, Zelle price in the bank email, code boxes, Let in with an apostrophe" node --no-warnings test_sweep9.mjs
run "Bug sweep 10: the same request several times at the same moment (sign-up double click, memo codes, payments, webhooks)" node --no-warnings test_sweep10.mjs
run "Bug sweep 12: an exam deleted in Brightspace is let go, schema.sql has every table, account panel and support form" node --no-warnings test_sweep12.mjs
run "Bug sweep 12 (helper): a list addition during a quiz is applied in the same step, any token text gets a plain 401" python3 test_sweep12.py
run "Bug sweep 22 (helper): a late unlock answer never ends another quiz, the watcher survives a bad cycle, 300 requests at once" python3 test_sweep22.py
run "Bug sweep 12 (same moment): three payment ticks at once send one renewed email" node --no-warnings test_sweep12_race.mjs
run "Bug sweep 13: one-line email subjects, no raw HTML in emails, trimmed class-list emails, pages never framed" node --no-warnings test_sweep13.mjs
run "Bug sweep 15: every request fits the free plan per call at scale - exam emails, renewals, card renewals, email every class" node --no-warnings test_sweep15.mjs
run "Bug sweep 18: a big Sync goes out in parts (class lists first) and leaves LOCKqz exactly as one request does" node --no-warnings test_sweep18.mjs
run "Plain server (app/server): the same API over real HTTP on a SQLite file, database set-up, data import, exam-day run" node --no-warnings test_server.mjs
run "Plain server, several schools: one database per school, requests handed to the right school" node --no-warnings test_server_schools.mjs
run "Exam day with a full-size database: fee on, professors and admin at work, no whole-table reads" node --no-warnings test_scale_full.mjs
run "Plain server on every processor: three server processes, one port, one database file" node --no-warnings test_server_workers.mjs
run "Plain server: a school is added while it runs (own database, reload loses no request)" node --no-warnings test_server_add_school.mjs
run "Each school's own term dates (TERM_DATES); a broken setting changes nothing" node --no-warnings test_term_dates.mjs
run "Several schools on the Cloudflare site: own database each, requests find their school" node --no-warnings test_cf_schools.mjs
run "Microsoft Store button by itself + automatic Store submissions; Firefox package signed by Mozilla" node --no-warnings test_store_ff.mjs
run "Apple Developer ID: Mac installer signing + notarization wiring, signed package never replaced" bash test_signing_mac.sh
run "Download page on a Mac: Apple-signed installer = one download, command one click away (real Chromium)" node --no-warnings test_download_mac.mjs
if command -v xvfb-run >/dev/null 2>&1 && [ "$(id -u)" = 0 ]; then run "Real Chromium loads the quiz policy (AI refused, Web search + notes allowed, extensions off)" xvfb-run -a node --no-warnings test_chrome_policy_real.mjs; fi
if command -v pwsh >/dev/null 2>&1; then
  run "Windows agent/engine logic (titles, unlock retry, policy restore)" pwsh -NoProfile -File test_windows_logic.ps1
  run "Windows exam rules: this exam's lists the same as the Mac's, programs closed and kept, browser lists, helper" pwsh -NoProfile -File test_windows_rules.ps1
  run "Sweep 28 (Windows): what the agent saw of the attempt, the exam's Firefox restarted, offline never counts, more closed" pwsh -NoProfile -File test_windows_sweep28.ps1
  run "Sweep 41 (Windows): the engine's list of browsers without policies, read again every 10 minutes" pwsh -NoProfile -File test_windows_sweep41.ps1
fi
if command -v pwsh >/dev/null 2>&1; then
  run "18/18 Windows email setup (real Setup-Identity, scripted dialogs)" pwsh -NoProfile -File test_windows_email_setup.ps1
else
  echo ""; echo "######## 18/18 Windows email setup ########"; echo "  skipped: PowerShell (pwsh) not installed here; runs on Windows CI"
fi

echo ""
echo "================================================"
if [ "$FAILED" -eq 0 ]; then
  echo "ALL SUITES PASSED ✅"
else
  echo "SOME SUITES FAILED ❌"
fi
echo "================================================"
exit $FAILED
