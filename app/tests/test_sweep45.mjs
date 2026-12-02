// Bug sweep 45 (1 Dec 2026), server: teaching assistants.
//   T  a teaching assistant's computer is locked for the class's exams however the exam is opened: its start page, a
//      Preview (Brightspace opens one for staff without the exam's password), a hidden exam only staff can see. What the
//      professor chose for the exam (apps and websites) reaches a computer that has the exam itself on the screen with
//      whatever /password answers (not paid, email not confirmed, not open yet); an attempt this computer saw is held
//      until it is turned in, with or without a password from LOCKqz.
//   R  a class-list role name that says assistant, TA, grader, student ... is never an instructor's.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHmac, createHash, randomBytes } from "node:crypto";

const HERE = dirname(fileURLToPath(import.meta.url)), APP = join(HERE, ".."), CF = join(APP, "cloudflare"), PUB = join(CF, "public");
const tmp = mkdtempSync(join(tmpdir(), "lqz-s45-"));
const SRC = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8");
writeFileSync(join(tmp, "route.mjs"), SRC);
const { onRequest } = await import(pathToFileURL(join(tmp, "route.mjs")).href);
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${i})` : "")); } };
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
for (const m of readdirSync(CF).filter(f => /^migrate_\d+.*\.sql$/.test(f)).sort()) { try { sqlite.exec(readFileSync(join(CF, m), "utf8")); } catch (e) { if (!/duplicate column|already exists/.test(e.message)) throw e; } }
const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
  const o = { bind(...a) { args = a.map(x => x === undefined ? null : typeof x === "boolean" ? Number(x) : x); return o; },
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }),
    run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { for (const s of sts) s._run(); } };
const MAILS = [];
const ENV = { DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", ROT_SECRET: "rs", PW_PEPPER: "pp", MAIL_SINK: async m => { MAILS.push(m); return true; },
  FREE_FOREVER: "dbristow@usc.edu", REQUIRE_GATE: "0", RULES_ON: "1" };
const sign = (key, path, ts, raw) => createHmac("sha256", key).update(`POST\n${path}\n${ts}\n${createHash("sha256").update(raw).digest("hex")}`).digest("hex");
async function api(path, body, headers = {}, e = ENV) {
  const raw = body === undefined ? undefined : JSON.stringify(body);
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.45.0.1", ...headers }, body: raw }), env: e });
  return { status: res.status, data: await res.json().catch(() => null) };
}
async function dev(path, body, d, e = ENV) {
  const raw = JSON.stringify(body), ts = String(Math.floor(Date.now() / 1000));
  return api(path, body, { "X-LOCKqz-Device": d.id, "X-LOCKqz-Time": ts, "X-LOCKqz-Sig": sign(d.key, "/api" + path, ts, raw) }, e);
}
const ADMIN = { "X-LOCKqz-Teacher": "admin-key" };
const one = (sql, ...a) => sqlite.prepare(sql).get(...a);

// ---- setup: a class, its professor, a student, two teaching assistants, three exams (one hidden) ----
const OU = "302972", day = 86400e3, iso = d => new Date(Date.now() + d).toISOString();
const FEE = { ...ENV, STUDENT_FEE: "180", STUDENT_FEE_FROM: "2026-10-25", STUDENT_TOTAL: "200", ZELLE_TO: "(858) 900-4347", PAID_CACHE_MS: "0", FREE_FOREVER: "dbristow@usc.edu,ta.free@usc.edu" };
const cl = [{ id: "4000", name: "Bristow, Duke", email: "dbristow@usc.edu", role: "Instructor" }, { id: "5001", name: "One, Stu", email: "stu1@usc.edu", role: "Learner" },
  { id: "6001", name: "Free, Tia", email: "ta.free@usc.edu", role: "Teaching Assistant" }, { id: "6002", name: "Pays, Tom", email: "ta.pays@usc.edu", role: "Teaching Assistant" }];
await api("/signup", { email: "athall@usc.edu", password: "adminpass1", name: "Admin" });
await api("/sync", { courses: [{ ou: OU, name: "20263_14792 BUAD-306: Business Finance", code: "20263_14792", role: "Instructor", classlist: cl, quizzes: [] }] }, ADMIN);
const inv = await api("/invite", { email: "dbristow@usc.edu", until: "2099-12-31" }, ADMIN);
const BT = (await api("/signup", { email: "dbristow@usc.edu", password: "dbristow-pass-1", invite: inv.data.code })).data?.token;
const T = { "X-LOCKqz-Teacher": BT };
const quizzes = [{ qi: "901", name: "Exam 3", start: iso(-day), end: iso(5 * day), active: true }, { qi: "902", name: "Final Exam (hidden)", start: iso(2 * day), end: iso(9 * day), active: false },
  { qi: "903", name: "Practice, AI allowed", start: iso(-day), end: iso(9 * day), active: true }];
let r = await api("/sync", { whoami: { id: "4000", name: "Duke Bristow" }, courses: [{ ou: OU, name: "20263_14792 BUAD-306: Business Finance", code: "20263_14792", role: "Instructor", classlist: cl, quizzes }] }, T);
check("setup: all three exams protected by themselves, the hidden one too", r.status === 200 && Number(one("SELECT COUNT(*) AS n FROM quizzes WHERE ou=? AND password IS NOT NULL", OU)?.n) === 3, JSON.stringify(r.data).slice(0, 160));
r = await api("/protect", { ou: OU, qi: "903", on: false }, T);
check("setup: the professor switched one exam off (AI allowed in it)", r.status === 200 && !one("SELECT 1 AS x FROM quizzes WHERE ou=? AND qi='903'", OU), JSON.stringify(r.data));
await api("/rules", { ou: OU, qi: "901", rules: { p: "notes" } }, T);

const B = "https://brightspace.usc.edu";
const SUMMARY = qi => `${B}/d2l/lms/quizzing/user/quiz_summary.d2l?qi=${qi}&ou=${OU}`;
const PRV = qi => `${B}/d2l/lms/quizzing/user/quiz_summary.d2l?ou=${OU}&qi=${qi}&isprv=1&bp=1`;
const PRV_ATT = qi => `${B}/d2l/lms/quizzing/user/attempt/quiz_start_frame_auto.d2l?ou=${OU}&isprv=1&drc=0&qi=${qi}&cfql=0&dnb=0&fromQB=0`;
const ATT = qi => `${B}/d2l/lms/quizzing/user/attempt/quiz_start_frame_auto.d2l?ou=${OU}&isprv=&drc=0&qi=${qi}&cfql=0&dnb=0`;
const ADMIN_PRV = qi => `${B}/d2l/lms/quizzing/admin/preview/quiz_preview.d2l?qi=${qi}&ou=${OU}`;
const mk = async (email, verified = true) => { const d = { id: "mac-" + randomBytes(4).toString("hex"), key: randomBytes(32).toString("hex"), email };
  await api("/register", { device_id: d.id, key: d.key, student: email, platform: "mac", version: "0.6.55" });
  if (verified) sqlite.prepare("UPDATE devices SET student=?, student_verified=1 WHERE device_id=?").run(email, d.id);
  return d; };
const lock = (d, qi, e = FEE) => dev("/report", { device_id: d.id, event: "lock", quiz_id: `${OU}-${qi}` }, d, e);
const pw = (d, url, e = FEE) => dev("/password", { url, device_id: d.id }, d, e);
const covered = (d, url, e = FEE) => dev("/covered", { url, device_id: d.id }, d, e);
const unlockAsk = (d, qi, reason, seen, e = FEE) => dev("/report", { device_id: d.id, event: "unlock", quiz_id: `${OU}-${qi}`, detail: { reason, ask: true, seen } }, d, e);
const TA_FREE = await mk("ta.free@usc.edu"), TA_PAYS = await mk("ta.pays@usc.edu"), TA_NEW = await mk("ta.pays@usc.edu", false), STU = await mk("stu1@usc.edu");
const NOTES = x => x?.rules?.label === "Notes only" && ["search", "wiki", "web", "chat", "calls", "text", "email"].every(k => x.rules.b.includes(k));

// ---- T: a teaching assistant is locked like a student, however the exam is opened ----
console.log("T a teaching assistant's computer is LOCKqz's to lock in every way an exam opens");
for (const [what, url] of [["the exam's start page", SUMMARY("901")], ["a Preview", PRV("901")], ["a Preview's attempt page", PRV_ATT("901")], ["the older Preview page", ADMIN_PRV("901")],
  ["a hidden exam's Preview (only staff can see it)", PRV("902")], ["a hidden exam's Preview attempt", PRV_ATT("902")]]) {
  r = await covered(TA_PAYS, url);
  check(`covered: ${what}`, r.status === 200 && r.data?.covered === true, JSON.stringify(r.data));
}
sqlite.prepare("DELETE FROM pending_clear WHERE ou=? AND qi='903'").run(OU);   // the Sync took LOCKqz's password out of Brightspace
r = await covered(TA_PAYS, PRV("903"));
check("an exam the professor switched off (AI allowed) is nobody's to lock, a TA's Preview of it neither", r.data?.covered === false && r.data?.reason === "not_protected", JSON.stringify(r.data));

console.log("T rules: what the professor chose for the exam reaches a TA's Preview, paid or not, email confirmed or not");
await lock(TA_PAYS, "901");
r = await pw(TA_PAYS, SUMMARY("901"));
check("a TA who has not paid, on the exam's start page: no password, pay page, and the start page waits (no rules yet: paying needs the web)",
  r.status === 402 && r.data?.reason === "unpaid" && !r.data.password && !!r.data.pay && !("rules" in r.data), JSON.stringify(r.data).slice(0, 200));
r = await pw(TA_PAYS, PRV("901"));
check("the same TA in a Preview (Brightspace asks staff for no password): still no password, and the exam's rules at once", r.status === 402 && r.data?.reason === "unpaid" && !r.data.password && NOTES(r.data), JSON.stringify(r.data).slice(0, 300));
r = await pw(TA_PAYS, PRV_ATT("901"));
check("in the Preview's attempt page: the same", r.status === 402 && NOTES(r.data), JSON.stringify(r.data).slice(0, 300));
r = await pw(TA_PAYS, ADMIN_PRV("901"));
check("the older Preview page: the same", r.status === 402 && NOTES(r.data), JSON.stringify(r.data).slice(0, 300));
await lock(TA_NEW, "901");
r = await pw(TA_NEW, PRV_ATT("901"));
check("a TA whose school email is not confirmed yet, in a Preview attempt: the exam's rules", r.status === 402 && r.data?.reason === "verify" && !r.data.password && NOTES(r.data), JSON.stringify(r.data).slice(0, 300));
await lock(TA_FREE, "901");
r = await pw(TA_FREE, PRV("901"));
check("a TA LOCKqz is free for: password and rules, as for any student", r.status === 200 && /^LQ-/.test(r.data?.password || "") && NOTES(r.data), JSON.stringify(r.data).slice(0, 300));
await lock(TA_PAYS, "902");
r = await pw(TA_PAYS, PRV_ATT("902"));
check("a hidden exam that has not opened yet, previewed by a TA: its rules (the class's default here)", r.status === 402 && r.data?.rules?.label === "Notes + internet" && r.data.rules.b.includes("chat"), JSON.stringify(r.data).slice(0, 300));
await lock(STU, "901");
r = await pw(STU, ATT("901"));
check("anyone found in an attempt page with no password from LOCKqz (a student who has not paid): the rules too", r.status === 402 && r.data?.reason === "unpaid" && NOTES(r.data), JSON.stringify(r.data).slice(0, 300));
r = await pw(STU, SUMMARY("901"));
check("a student who has not paid, on the start page: as before (pay page, no rules)", r.status === 402 && !!r.data?.pay && !("rules" in r.data), JSON.stringify(r.data).slice(0, 200));
r = await pw(TA_PAYS, PRV_ATT("901"), { ...FEE, RULES_ON: "0" });
check("RULES_ON off: no rules in any answer", r.status === 402 && !("rules" in (r.data || {})), JSON.stringify(r.data).slice(0, 200));
r = await pw(TA_PAYS, `${B}/d2l/lms/quizzing/user/quiz_summary.d2l?qi=901&ou=${OU}&returnUrl=%2Fd2l%2Fx%3Fisprv%3D1`);
check("a word inside another parameter is not a Preview", r.status === 402 && !("rules" in (r.data || {})), JSON.stringify(r.data).slice(0, 200));
// a brand-new exam the Sync has not read yet: LOCKqz's to lock, nothing to hand out, rules of the class
await lock(TA_FREE, "950");
r = await pw(TA_FREE, PRV_ATT("950"));
check("an exam newer than the last Sync, in a Preview attempt: locked, no password yet, the class's rules", r.status === 200 && !r.data?.password && r.data?.rules?.label === "Notes + internet", JSON.stringify(r.data).slice(0, 300));
r = await pw(TA_FREE, SUMMARY("950"));
check("the same exam's start page: no rules until there is a password", r.status === 200 && !r.data?.password && !("rules" in r.data), JSON.stringify(r.data).slice(0, 200));

console.log("T an attempt this computer saw is held until it is turned in, password or not");
r = await unlockAsk(TA_PAYS, "901", "quiz_left", { sub: false, attempt: true });
check("a TA who was never given the password leaves a Preview attempt (closed tab, Exit Preview): AI stays off (held)", r.status === 200 && r.data?.hold === true, JSON.stringify(r.data));
check("... the lock row is kept", !!one("SELECT 1 AS x FROM locks WHERE device_id=? AND quiz_id=?", TA_PAYS.id, `${OU}-901`));
r = await unlockAsk(TA_PAYS, "901", "quiz_submitted", { sub: true, attempt: true });
check("the Preview turned in on this computer: AI back", r.status === 200 && !r.data?.hold && !one("SELECT 1 AS x FROM locks WHERE device_id=? AND quiz_id=?", TA_PAYS.id, `${OU}-901`), JSON.stringify(r.data));
await lock(TA_FREE, "901"); await pw(TA_FREE, PRV("901"));
r = await unlockAsk(TA_FREE, "901", "quiz_tab_closed", { sub: false, attempt: true });
check("a TA given the password who leaves a Preview attempt: held as well", r.data?.hold === true, JSON.stringify(r.data));
r = await unlockAsk(TA_FREE, "901", "quiz_submitted", { sub: true, attempt: true });
check("... and free once it is turned in", !r.data?.hold, JSON.stringify(r.data));
await lock(TA_NEW, "901");
r = await unlockAsk(TA_NEW, "901", "quiz_left", { sub: false, attempt: false });
check("a look at a Preview's first page with no attempt started ends when the page is left", r.status === 200 && !r.data?.hold, JSON.stringify(r.data));
await lock(STU, "901");
r = await unlockAsk(STU, "901", "quiz_left", { sub: false, attempt: null });
check("a computer that cannot say what it saw and was never given the password: as before (not held)", r.status === 200 && !r.data?.hold, JSON.stringify(r.data));

// ---- R: role names ----
console.log("R a role name that says assistant, TA, grader, student ... is never an instructor's, whatever else it says");
const m1 = SRC.match(/const INSTR_WORD_RE = (\/.*\/i);/), m2 = SRC.match(/const NOT_PROF_RE = (\/.*\/i);/);
const WORD = new Function("return " + m1[1])(), NOTP = new Function("return " + m2[1])();
const isInstr = role => WORD.test(role) && !NOTP.test(role);
const INSTR = ["Instructor", "Professor", "Faculty", "Teacher", "Lecturer", "Course Leader", "Co-Instructor", "Instructor of Record", "Course Coordinator (Instructor)", "Lead Teacher", "Adjunct Faculty"];
const NOT = ["Teaching Assistant", "Teacher Assistant", "Assistant Instructor", "Instructor Assistant", "Instructor (TA)", "TA", "T.A.", "Lecturer TA", "Head TA / Instructor", "Graduate Student Instructor", "Student Teacher",
  "Teacher Aide", "Faculty Grader", "Teaching Fellow", "Instructor-Observer", "Guest Lecturer", "Tutor Mentor", "Learner", "Student", "Course Builder", "Instructional Designer", "Auditor", "Faculty Helper", ""];
check("instructor names still are", INSTR.every(isInstr), INSTR.filter(x => !isInstr(x)).join(" | "));
check("assistant-like names never are", !NOT.some(isInstr), NOT.filter(isInstr).join(" | "));
const sqlInstr = role => { sqlite.prepare("INSERT OR REPLACE INTO roster (ou,user_id,name,email,role) VALUES ('777','1','X','x@usc.edu',?)").run(role);
  const w = SRC.match(/const NOT_PROF_WORDS = (\[[^\]]*\]);/)[1], ta = SRC.match(/const TA_TOKEN_SQL = "(.*)";/)[1];
  const sql = "((r.role LIKE '%nstructor%' OR r.role LIKE '%rofessor%' OR r.role LIKE '%aculty%' OR r.role LIKE '%eacher%' OR r.role LIKE '%ecturer%' OR r.role LIKE '%utor%' OR r.role LIKE '%ourse Leader%')"
    + JSON.parse(w).map(x => ` AND r.role NOT LIKE '%${x}%'`).join("") + ` AND NOT (${ta}))`;
  return !!sqlite.prepare(`SELECT 1 AS x FROM roster r WHERE r.ou='777' AND ${sql}`).get(); };
check("the database's rule gives the same answers (instructors)", INSTR.every(sqlInstr), INSTR.filter(x => !sqlInstr(x)).join(" | "));
check("the database's rule gives the same answers (everyone else)", !NOT.some(sqlInstr), NOT.filter(sqlInstr).join(" | "));
sqlite.prepare("DELETE FROM roster WHERE ou='777'").run();
check("the code builds its database rule from the same words", /NOT_PROF_WORDS\.map\(w => ` AND r\.role NOT LIKE '%\$\{w\}%'`\)/.test(SRC) && /AND NOT \(\$\{TA_TOKEN_SQL\}\)/.test(SRC));

// A person whose own class-list role is "Teacher Assistant" can never become that class's verified professor.
const OU2 = "302999";
const cl2 = [{ id: "7001", name: "Helper, Hal", email: "hal@usc.edu", role: "Teacher Assistant" }, { id: "7002", name: "Two, Stu", email: "stu2@usc.edu", role: "Learner" }];
const code = async email => { const n = MAILS.length; await api("/signup/code", { email }); return (JSON.stringify(MAILS.slice(n)).match(/\b(\d{6})\b/) || [])[1] || ""; };
let hc = await code("hal@usc.edu");
r = await api("/signup", { email: "hal@usc.edu", password: "hal-pass-12345", name: "Hal Helper", code: hc });
const HT = r.data?.token ? { "X-LOCKqz-Teacher": r.data.token } : null;
if (HT) {
  r = await api("/sync", { whoami: { id: "7001", name: "Hal Helper" }, courses: [{ ou: OU2, name: "20263_20000 ECON-203", code: "20263_20000", role: "Teacher Assistant", lis_roles: ["urn:lti:role:ims/lis/Instructor"], classlist: cl2, quizzes: [{ qi: "801", name: "Quiz 1", start: iso(-day), end: iso(5 * day), active: true }] }] }, HT);
  check("a 'Teacher Assistant' who signs up and syncs a class nobody else has: never its verified professor", Number(one("SELECT verified FROM teachers WHERE email='hal@usc.edu'")?.verified || 0) === 0
    && !/Instructor/.test(String(one("SELECT role FROM roster WHERE ou=? AND user_id='7001'", OU2)?.role || "")), JSON.stringify(one("SELECT role FROM roster WHERE ou=? AND user_id='7001'", OU2)));
  check("... and nothing of that class is protected or handed to him", !one("SELECT 1 AS x FROM quizzes WHERE ou=?", OU2));
} else check("a 'Teacher Assistant' can make no professor account at all, or only an unverified one", r.status === 403 || r.status === 400 || r.status === 200, JSON.stringify(r.data));

// The professor's class page lists teaching assistants with the students (who has LOCKqz, who is ready).
r = await api("/bs", undefined, T, FEE);
const c = r.data?.courses?.find(x => x.ou === OU), names = (c?.students || []).map(s => s.email);
check("/bs: both TAs are listed with the students and marked TA; the instructor is not listed", names.includes("ta.free@usc.edu") && names.includes("ta.pays@usc.edu") && names.includes("stu1@usc.edu") && !names.includes("dbristow@usc.edu")
  && c.students.filter(s => s.ta).length === 2, JSON.stringify(c?.students?.map(s => [s.email, s.ta])));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
