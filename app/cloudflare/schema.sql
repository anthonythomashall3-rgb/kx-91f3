-- LOCKqz D1 schema.  Apply:  wrangler d1 execute lockqz --file=schema.sql --remote
CREATE TABLE IF NOT EXISTS devices (
  device_id   TEXT PRIMARY KEY,
  student     TEXT,
  platform    TEXT,
  version     TEXT,
  installed_at TEXT,
  last_seen   TEXT,
  device_key  TEXT,            -- per-install signing key (set once by /register)
  registered_at TEXT,
  reg_ip      TEXT,
  revoked     INTEGER DEFAULT 0,
  student_verified INTEGER DEFAULT 0   -- 1 = student typed the code emailed to `student`
);
CREATE INDEX IF NOT EXISTS idx_devices_student ON devices(student);   -- /bs: installed devices by email (migrate_022)

-- qi = the Brightspace quiz-id parsed from the pasted link (auto-detect, no title tag).
CREATE TABLE IF NOT EXISTS quizzes (
  quiz_id   TEXT PRIMARY KEY,
  title     TEXT,
  url       TEXT,
  password  TEXT,
  created_at TEXT,
  qi        TEXT,
  teacher_id TEXT,
  lock_id   TEXT,
  ou        TEXT,
  gated     INTEGER DEFAULT 0,  -- quiz hidden to all but LOCKqz-locked students (AllowOnlyUsersWithSpecialAccess)
  bs_code   TEXT,                -- exact password last written into Brightspace for a gated quiz (migrate_012)
  sa_keep   TEXT                 -- JSON: special-access user ids that pre-date the gate (accommodations; migrate_013)
);
-- Quizzes a professor turned LOCKqz OFF for; auto-protect never re-adds them (migrate_014).
CREATE TABLE IF NOT EXISTS lockqz_off (ou TEXT, qi TEXT, teacher_id TEXT, at TEXT, PRIMARY KEY (ou, qi));
CREATE INDEX IF NOT EXISTS idx_quizzes_qi ON quizzes(qi);

-- Protect a whole course once: one password for every quiz in it. ou = course-id.
CREATE TABLE IF NOT EXISTS courses (
  ou        TEXT PRIMARY KEY,
  title     TEXT,
  password  TEXT,
  created_at TEXT,
  teacher_id TEXT
);

-- Every lock / unlock / heartbeat / tamper / auto_unlock / install event.
CREATE TABLE IF NOT EXISTS events (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id TEXT,
  student   TEXT,
  quiz_id   TEXT,
  event     TEXT,
  detail    TEXT,
  ts        TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_dev_quiz ON events(device_id, quiz_id, event);   -- /password (migrate_022)
CREATE INDEX IF NOT EXISTS idx_events_quiz_ev ON events(quiz_id, event);              -- /live, /sessions (migrate_022)
-- rate limits (login_fail, code_sent ...) (migrate_021). PARTIAL (migrate_029): only these rows are indexed, so a
-- lock/unlock/install/password event writes one index row less; queries repeat the exact term (RL_EV in the API).
CREATE INDEX IF NOT EXISTS idx_events_event_ts ON events(event, ts) WHERE event IN ('login_fail','pay_code_new','pay_start','pay_stripe','pay_bank','signup','stripe_sess','code_sent','code_send_failed','reset_request','email_verified');
CREATE INDEX IF NOT EXISTS idx_events_released ON events(student, ts) WHERE event='password_released';   -- /password sharing check (migrate_028)

-- Current live lock per device+quiz. last_lock is refreshed by lock + quiz-time
-- heartbeats; the password is released only while it is fresh, and the live monitor
-- flags "went dark" when it goes stale during an active quiz. helper_seen/ext_seen let
-- the monitor say specifically whether the HELPER was killed vs the browser closed.
CREATE TABLE IF NOT EXISTS locks (
  device_id TEXT,
  quiz_id   TEXT,
  last_lock TEXT,
  helper_seen TEXT,
  ext_seen  TEXT,
  signed    INTEGER DEFAULT 0, -- 1 = lock proven by a request signed with the device key
  ip        TEXT,              -- device IP at lock (used by the gate to restrict the quiz to locked IPs)
  locked_at TEXT,              -- when this lock began (migrate_023)
  student   TEXT,              -- copy of devices.student / platform / student_verified (migrate_029):
  platform  TEXT,              -- /live reads the lock rows alone (no devices join). Set by the lock
  sv        INTEGER,           -- write itself and kept in step by the devices triggers below.
  PRIMARY KEY (device_id, quiz_id)
);
CREATE INDEX IF NOT EXISTS idx_locks_quiz ON locks(quiz_id);   -- live monitor (migrate_021)

-- Teacher accounts (email + password; token = session). TEACHER_KEY stays the admin master key.
CREATE TABLE IF NOT EXISTS teachers (
  id        TEXT PRIMARY KEY,
  email     TEXT UNIQUE,
  name      TEXT,
  pw_hash   TEXT,
  salt      TEXT,
  token     TEXT,
  created_at TEXT,
  role      TEXT,
  active_until TEXT,
  sync_key  TEXT,
  verified  INTEGER DEFAULT 0,  -- proven instructor/TA via their own Brightspace login
  bs_user_id TEXT,              -- their own Brightspace user id, bound from a trusted roster at sync (migrate_016)
  vouched   INTEGER DEFAULT 0,  -- 1 = the admin vouched for the account holder (invite / first account); only these can verify (migrate_020)
  sync_key_kept INTEGER DEFAULT 0, -- 1 = sync_key kept through a password reset only because a gate ran (migrate_025)
  ext_seen  TEXT                   -- when the professor's browser extension last checked in (migrate_034)
);
CREATE INDEX IF NOT EXISTS idx_teachers_token ON teachers(token);
CREATE INDEX IF NOT EXISTS idx_teachers_sync_key ON teachers(sync_key);
CREATE INDEX IF NOT EXISTS idx_teachers_role ON teachers(role);

-- Invite-only teacher sign-up: the admin creates a one-time code; sign-up needs it.
CREATE TABLE IF NOT EXISTS invites (
  code         TEXT PRIMARY KEY,
  email        TEXT,
  active_until TEXT,
  created_at   TEXT,
  used_at      TEXT,
  used_by      TEXT
);

-- Brightspace connector (23 Oct 2026): courses a teacher synced, class lists, quizzes,
-- and LOCKqz passwords waiting to be removed from Brightspace. Safe to re-run.
CREATE TABLE IF NOT EXISTS teacher_courses (teacher_id TEXT, ou TEXT, name TEXT, code TEXT, role TEXT, synced_at TEXT, in_sync INTEGER, PRIMARY KEY (teacher_id, ou));
-- A class the professor turned LOCKqz off for (migrate_032): auto-protect skips its new quizzes.
CREATE TABLE IF NOT EXISTS course_off (ou TEXT PRIMARY KEY, teacher_id TEXT, at TEXT);
CREATE TABLE IF NOT EXISTS roster (ou TEXT, user_id TEXT, name TEXT, email TEXT, username TEXT, org_id TEXT, role TEXT, synced_at TEXT, PRIMARY KEY (ou, user_id));
CREATE INDEX IF NOT EXISTS idx_roster_email ON roster(email);
-- orig = the professor's own settings before LOCKqz changed the quiz: JSON {"pw":..., "hidden":...} (migrate_024)
CREATE TABLE IF NOT EXISTS bs_quizzes (ou TEXT, qi TEXT, name TEXT, active INTEGER, start_date TEXT, end_date TEXT, due_date TEXT, bs_has_password INTEGER, bs_password_is_ours INTEGER, synced_at TEXT, orig TEXT, over_min INTEGER, prot_at TEXT, unprot_at TEXT, sync_err TEXT, tool TEXT, PRIMARY KEY (ou, qi));  -- prot_at/unprot_at: migrate_035; sync_err: migrate_050; tool: migrate_051
CREATE TABLE IF NOT EXISTS pending_clear (ou TEXT, qi TEXT, password TEXT, PRIMARY KEY (ou, qi));

-- One pending email code per device (hash only; 15 min; 5 tries). See migrate_014.
CREATE TABLE IF NOT EXISTS email_codes (device_id TEXT PRIMARY KEY, email TEXT, code_hash TEXT, expires INTEGER, tries INTEGER DEFAULT 0, created_at TEXT);
CREATE TABLE IF NOT EXISTS usc_sections (
  term TEXT NOT NULL, section TEXT NOT NULL, course TEXT, title TEXT,
  first TEXT, last TEXT, seats INTEGER, registered INTEGER,
  PRIMARY KEY (term, section, last, first)
);
CREATE INDEX IF NOT EXISTS usc_sections_name ON usc_sections (last, first);
CREATE INDEX IF NOT EXISTS idx_usc_sections_lname ON usc_sections(lower(last), lower(first));   -- name lookups ignore case
CREATE TABLE IF NOT EXISTS paid_sections (
  teacher_id TEXT NOT NULL, term TEXT NOT NULL, section TEXT NOT NULL, course TEXT,
  first TEXT, last TEXT, until TEXT, paid_at TEXT, via TEXT,
  PRIMARY KEY (teacher_id, term, section)
);
CREATE TABLE IF NOT EXISTS pay_codes (teacher_id TEXT PRIMARY KEY, code TEXT UNIQUE);

-- Server-confirmed Brightspace submissions (migrate_017): a trusted Sync session reports who
-- actually submitted, so a forced client unlock cannot masquerade as a clean submit.
-- at = Brightspace's completion time when the Sync tab sends it (C5), else when it was reported.
CREATE TABLE IF NOT EXISTS submissions (ou TEXT, qi TEXT, user_id TEXT, at TEXT, ats TEXT, PRIMARY KEY (ou, qi, user_id));
CREATE TABLE IF NOT EXISTS pay_codes_students (email TEXT PRIMARY KEY, code TEXT UNIQUE);
-- Students deleted on request (admin /forget): the Sync never imports their class-list rows again (migrate_022).
CREATE TABLE IF NOT EXISTS forgotten (email TEXT PRIMARY KEY, at TEXT);
-- matched: NULL = counts; 'review' = alert the script could not read (admin assigns it); 'void' = voided.
CREATE TABLE IF NOT EXISTS payments (
  txn TEXT PRIMARY KEY, code TEXT, amount REAL, via TEXT, payer TEXT, note TEXT, term TEXT, received_at TEXT, matched TEXT
);
CREATE INDEX IF NOT EXISTS payments_code ON payments (code, term);

-- Brightspace's own quiz-submission emails (22 Nov 2026, migrate_047): LOCKqz's Email Worker hands each one to POST
-- /mailin; mailinRun reads it into submissions. The text stays only when no student was found in it, 14 days at most.
CREATE TABLE IF NOT EXISTS mailin (id INTEGER PRIMARY KEY AUTOINCREMENT, ou TEXT, qi TEXT, at TEXT NOT NULL, sender TEXT, subject TEXT, body TEXT, state TEXT NOT NULL DEFAULT 'new', user_id TEXT);
CREATE INDEX IF NOT EXISTS idx_mailin_new ON mailin(state, ou, qi) WHERE state='new';

-- One row (one password) per Brightspace quiz. Kept LAST: on an existing database with duplicate rows
-- this statement fails until migrate_021 removes the duplicates (deploy.sh runs it right after).
CREATE UNIQUE INDEX IF NOT EXISTS idx_quizzes_ou_qi ON quizzes(ou, qi);
CREATE TABLE IF NOT EXISTS renew_optout (email TEXT PRIMARY KEY, at TEXT);
CREATE TABLE IF NOT EXISTS renew_sent (email TEXT NOT NULL, term TEXT NOT NULL, at TEXT, PRIMARY KEY (email, term));
CREATE TABLE IF NOT EXISTS pay_nudge (email TEXT PRIMARY KEY, at TEXT NOT NULL, sent INTEGER DEFAULT 1);   -- one pay reminder per student (migrate_040)
CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, at TEXT NOT NULL);   -- per-address hourly counters (migrate_043)
CREATE INDEX IF NOT EXISTS idx_rl_at ON rl(at);
CREATE TABLE IF NOT EXISTS letin (ou TEXT NOT NULL, qi TEXT NOT NULL, email TEXT NOT NULL, user_id TEXT, by_teacher TEXT, at TEXT, PRIMARY KEY (ou, qi, email));   -- students a professor lets into an exam without LOCKqz (migrate_038)
CREATE TABLE IF NOT EXISTS gsign (n TEXT PRIMARY KEY, device_id TEXT NOT NULL, at TEXT NOT NULL, email TEXT, done INTEGER DEFAULT 0);   -- one-time Google sign-in links for a computer's setup (migrate_039)
CREATE INDEX IF NOT EXISTS idx_gsign_dev_at ON gsign(device_id, at);
CREATE INDEX IF NOT EXISTS idx_gsign_at ON gsign(at);
-- Student card auto-renew (migrate_033): saved card per email, charged off-session each Fall/Spring from /pay/tick.
CREATE TABLE IF NOT EXISTS card_renew (
  email TEXT PRIMARY KEY, customer TEXT, pm TEXT, brand TEXT, last4 TEXT,
  autorenew INTEGER DEFAULT 1, created_at TEXT, updated_at TEXT,
  rterm TEXT, state TEXT, charge_on TEXT, amount INTEGER, reminded_at TEXT,
  tries INTEGER DEFAULT 0, fail_day TEXT, fail_msg TEXT, pi TEXT
);
CREATE INDEX IF NOT EXISTS idx_card_renew_due ON card_renew(autorenew, rterm);
-- professor emailed once when a student opens a quiz newer than their last Sync
CREATE TABLE IF NOT EXISTS sync_nudges (ou TEXT, qi TEXT, at TEXT, PRIMARY KEY (ou, qi));
-- Emails LOCKqz sent for a class (migrate_034): one row per class per kind per day. kind 'all'/'missing'
-- (dashboard Email students), 'r48:<qi>'/'r3:<qi>' (automatic reminders), 'ck:<qi>' (T-70 check-in).
CREATE TABLE IF NOT EXISTS mail_sent (ou TEXT NOT NULL, kind TEXT NOT NULL, day TEXT NOT NULL, n INTEGER, at TEXT, PRIMARY KEY (ou, kind, day));
CREATE INDEX IF NOT EXISTS idx_mail_sent_day ON mail_sent(day);
-- A class the professor turned automatic reminders off for (migrate_034); no row = on.
CREATE TABLE IF NOT EXISTS class_mail (ou TEXT PRIMARY KEY, reminders INTEGER DEFAULT 1, teacher_id TEXT, at TEXT);
-- unique Zelle amount per unpaid student per term (no memo needed)
-- A student's "first|last" as Brightspace names them, for payments with no memo (migrate_046).
CREATE TABLE IF NOT EXISTS pay_names (email TEXT PRIMARY KEY, nkey TEXT) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_pay_names_nkey ON pay_names(nkey);
CREATE TABLE IF NOT EXISTS pay_slots (term TEXT NOT NULL, cents INTEGER NOT NULL, code TEXT NOT NULL, at TEXT, PRIMARY KEY (term, cents), UNIQUE (term, code));

-- Assistive tools a professor allows one student during locked quizzes (OSAS accommodation), per
-- course. tools = JSON list of keys from ASSIST_TOOLS ([[route]].js); a missing row = none.
CREATE TABLE IF NOT EXISTS assist (ou TEXT NOT NULL, email TEXT NOT NULL, tools TEXT NOT NULL, by_teacher TEXT, at TEXT, PRIMARY KEY (ou, email));
-- Exam rules (27 Nov 2026): what students may use in an exam, set by its professor. qi '*' = the class's rule (every
-- exam without its own); rules = JSON {p, b: blocked row keys, allow: sites, block: sites or programs}.
CREATE TABLE IF NOT EXISTS quiz_rules (ou TEXT NOT NULL, qi TEXT NOT NULL, rules TEXT NOT NULL, by_teacher TEXT, at TEXT, PRIMARY KEY (ou, qi));
-- D1 row budget (migrate_029). roster_snap: one row per course = the class list exactly as the last
-- Sync wrote it (hash of the normalized list + the rows as JSON). A repeat Sync with the same list skips
-- the class-list read; /live and /bs read 1 row per course instead of every student. Any roster write a
-- Sync did not make (/forget, a manual edit) deletes the course's row by trigger (below), and a missing
-- row always falls back to the roster table.
CREATE TABLE IF NOT EXISTS roster_snap (ou TEXT PRIMARY KEY, hash TEXT, rows TEXT, at TEXT) WITHOUT ROWID;
-- bsq_hash: per course, the hash of the Brightspace quiz list the last Sync compared in full, and which
-- quizzes then carried the professor's own password. Any other change to the compared bs_quizzes columns
-- (/sync-result, date edits: they never set synced_at) deletes it by trigger; a Sync's own writes go in
-- one transaction with the new hash. A matching hash therefore means bs_quizzes is unchanged.
CREATE TABLE IF NOT EXISTS bsq_hash (ou TEXT PRIMARY KEY, hash TEXT, own TEXT) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS trg_bsq_hash_ins AFTER INSERT ON bs_quizzes BEGIN DELETE FROM bsq_hash WHERE ou=NEW.ou; END;
CREATE TRIGGER IF NOT EXISTS trg_bsq_hash_del AFTER DELETE ON bs_quizzes BEGIN DELETE FROM bsq_hash WHERE ou=OLD.ou; END;
-- roster_snap: any class-list row written outside a Sync (a Sync's own writes always set synced_at, and
-- write the new snapshot in the same transaction) deletes the course's snapshot.
CREATE TRIGGER IF NOT EXISTS trg_roster_snap_ins AFTER INSERT ON roster BEGIN DELETE FROM roster_snap WHERE ou=NEW.ou; END;
CREATE TRIGGER IF NOT EXISTS trg_roster_snap_upd AFTER UPDATE ON roster WHEN NEW.synced_at IS OLD.synced_at OR NEW.ou IS NOT OLD.ou
  BEGIN DELETE FROM roster_snap WHERE ou IN (OLD.ou, NEW.ou); END;
CREATE TRIGGER IF NOT EXISTS trg_roster_snap_del AFTER DELETE ON roster BEGIN DELETE FROM roster_snap WHERE ou=OLD.ou; END;
-- /sync + /bs: the few quizzes with saved professor settings (partial: Sync upserts never touch it).
CREATE INDEX IF NOT EXISTS idx_bsq_orig ON bs_quizzes(ou, qi) WHERE orig IS NOT NULL;
-- Guard: on a database the migrations have not reached yet (locks without the copy columns, bs_quizzes
-- without over_min) this fails,
-- so the triggers below are never created before their columns exist (migrate_031_triggers.sql creates them then).
SELECT student, platform, sv FROM locks LIMIT 0;
SELECT over_min FROM bs_quizzes LIMIT 0;
CREATE TRIGGER IF NOT EXISTS trg_bsq_hash_upd AFTER UPDATE OF ou, qi, name, active, start_date, end_date, due_date, bs_has_password, bs_password_is_ours, over_min ON bs_quizzes
  WHEN NEW.synced_at IS OLD.synced_at
  BEGIN DELETE FROM bsq_hash WHERE ou IN (OLD.ou, NEW.ou); END;
CREATE TRIGGER IF NOT EXISTS trg_devices_locks_upd AFTER UPDATE OF student, platform, student_verified ON devices
  WHEN NEW.student IS NOT OLD.student OR NEW.platform IS NOT OLD.platform OR COALESCE(NEW.student_verified,0) IS NOT COALESCE(OLD.student_verified,0)
  BEGIN UPDATE locks SET student=NEW.student, platform=NEW.platform, sv=COALESCE(NEW.student_verified,0) WHERE device_id=NEW.device_id; END;
CREATE TRIGGER IF NOT EXISTS trg_devices_locks_ins AFTER INSERT ON devices
  BEGIN UPDATE locks SET student=NEW.student, platform=NEW.platform, sv=COALESCE(NEW.student_verified,0) WHERE device_id=NEW.device_id; END;

-- Several schools on one site: which school a computer, a professor's sign-in or a Sync key belongs to
-- (hashes only for sign-ins and keys). Empty while there is one school.
CREATE TABLE IF NOT EXISTS who (kind TEXT NOT NULL, k TEXT NOT NULL, school TEXT NOT NULL, at TEXT, PRIMARY KEY (kind, k)) WITHOUT ROWID;
