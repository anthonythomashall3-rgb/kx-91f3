// Bug sweep 45 (1 Dec 2026), end to end: the REAL Mac / Linux helper (lockqzd.py, dry-run: nothing on this computer is
// changed) talks over real HTTP, with its own key and signatures, to the REAL API (in-memory database) about a class
// with a teaching assistant. Driven through the helper's own control port, as the agent drives it.
//   E1 a TA's Preview locks (the server says the exam is LOCKqz's); an exam switched off does not
//   E2 not paid, in a Preview: no password, and the exam's rules are on this computer (rules.json) at once
//   E3 the professor changes the rules during the Preview: the next answer brings them
//   E4 the TA leaves the Preview attempt: held; turned in on this computer: AI back, rules gone
//   E5 a hidden exam only staff can see: the same
//   E6 a TA LOCKqz is free for: password and rules together
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, copyFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHmac, createHash, randomBytes } from "node:crypto";

const HERE = dirname(fileURLToPath(import.meta.url)), APP = join(HERE, ".."), CF = join(APP, "cloudflare"), PUB = join(CF, "public");
const tmp = mkdtempSync(join(tmpdir(), "lqz-s45e-"));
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


// ---- the real API behind a local port ----
const srv = createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks);
  try {
    const headers = { ...req.headers, "CF-Connecting-IP": "10.45.9.9" }; delete headers.host; delete headers["content-length"];
    const r = await onRequest({ request: new Request("https://lockqz.pages.dev" + req.url, { method: req.method, headers, body: req.method === "GET" ? undefined : raw }), env: FEE });
    const out = Buffer.from(await r.arrayBuffer());
    res.writeHead(r.status, { "Content-Type": r.headers.get("Content-Type") || "application/json", "Content-Length": out.length }); res.end(out);
  } catch (e) { res.writeHead(500, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: String(e) })); }
});
await new Promise(r => srv.listen(0, "127.0.0.1", r));
const API_PORT = srv.address().port;
const freePort = () => new Promise(r => { const s = createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const CTRL = await freePort(), dir = join(tmp, "helper"), TOKEN = "e2e-token-0123456789abcdef", DEV = "e2e-ta-mac";
mkdirSync(dir, { recursive: true });
copyFileSync(join(APP, "mac", "blocklist.txt"), join(dir, "blocklist.txt"));
writeFileSync(join(dir, "helper.token"), TOKEN);
const SUID = typeof process.getuid === "function" && process.getuid() > 0 ? process.getuid() : 501;   // root runs the tests in CI: a pretend console user
writeFileSync(join(dir, "sessions.json"), JSON.stringify({ console: SUID, alive: [SUID] }));
writeFileSync(join(dir, "config.json"), JSON.stringify({ port: CTRL, token: TOKEN, api_base: `http://127.0.0.1:${API_PORT}/api`, device_id: DEV, student: "ta.pays@usc.edu", max_minutes: 180 }));
const helperLog = [];
const hp = spawn("python3", [join(APP, "mac", "lockqzd.py")], { env: { ...process.env, LOCKQZ_TOKEN_FILE: join(dir, "helper.token"), LOCKQZ_TOKEN_DIR: join(dir, "tokens"), LOCKQZ_LOCKFILE: join(dir, "active_lock.json"),
  LOCKQZ_NO_DEVMODE: "1", LOCKQZ_DRYRUN: "1", LOCKQZ_CONFIG: join(dir, "config.json"), LOCKQZ_KEY_PATH: join(dir, "device.key"), LOCKQZ_BLOCKLIST: join(dir, "blocklist.txt"), LOCKQZ_TEST_SESSIONS: join(dir, "sessions.json"), LOCKQZ_UPDATE_DELAY: "99999", FAKETIME_DONT_FAKE_MONOTONIC: "1",
  NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost" } });
hp.stdout.on("data", d => helperLog.push(String(d))); hp.stderr.on("data", d => helperLog.push(String(d)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let TOK = TOKEN;
const helper = async (path, body, tok = TOK) => { try { const r = await fetch(`http://127.0.0.1:${CTRL}${path}`, { method: body === undefined ? "GET" : "POST", headers: { "X-LOCKqz-Token": tok, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) }; } catch (e) { return { status: 0, data: null, err: String(e) }; } };
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(250); } return false; };
const rulesFile = join(dir, "rules.json"), heldRules = () => existsSync(rulesFile) ? JSON.parse(readFileSync(rulesFile, "utf8")) : null;
try {
  check("the helper started and answers on its control port", await until(async () => (await helper("/status")).status === 200));
  check("it registered its own key with the API", await until(async () => !!one("SELECT 1 AS x FROM devices WHERE device_id=?", DEV)), helperLog.join("").slice(-400));
  sqlite.prepare("UPDATE devices SET student='ta.pays@usc.edu', student_verified=1 WHERE device_id=?").run(DEV);   // the TA confirmed the school email once
  // the agent's own token (the console user's): only it is asked to wait for LOCKqz before an unlock
  await until(async () => existsSync(join(dir, "tokens", String(SUID))), 15000);
  const utok = existsSync(join(dir, "tokens", String(SUID))) ? readFileSync(join(dir, "tokens", String(SUID)), "utf8").trim() : "";
  check("the agent's own token is there", !!utok); if (utok) TOK = utok;

  console.log("E1 a TA's Preview locks; an exam switched off does not");
  sqlite.prepare("DELETE FROM pending_clear WHERE ou=? AND qi='903'").run(OU);
  let h = await helper("/lock", { quiz_id: `${OU}-903`, student: "ta.pays@usc.edu", url: PRV("903") });
  check("the exam the professor switched off: not locked, nothing closed", h.status === 200 && h.data?.not_protected === true && (await helper("/status")).data?.state === "unlocked", JSON.stringify(h.data));
  h = await helper("/lock", { quiz_id: `${OU}-901`, student: "ta.pays@usc.edu", url: PRV("901") });
  check("the Preview of a protected exam: locked", h.status === 200 && h.data?.ok === true && (await helper("/status")).data?.state === "locked", JSON.stringify(h.data));
  check("the lock reached LOCKqz, signed with this computer's key", await until(async () => Number(one("SELECT signed FROM locks WHERE device_id=? AND quiz_id=?", DEV, `${OU}-901`)?.signed) === 1));

  console.log("E2 not paid, in a Preview: no password, the exam's rules at once");
  h = await helper("/password", { url: PRV("901") });
  check("no password, the pay page, and the rule's name for the note", h.status === 200 && !h.data?.password && h.data?.reason === "unpaid" && !!h.data?.pay && h.data?.exam === "Notes only", JSON.stringify(h.data).slice(0, 300));
  let rf = heldRules();
  check("the rules are on this computer: Notes only (other websites, search and messaging blocked), for this exam and its own site",
    rf?.quiz_id === `${OU}-901` && ["web", "search", "wiki", "chat", "email", "calls", "text"].every(k => rf.rules.b.includes(k)) && rf.quiz_host === "brightspace.usc.edu", JSON.stringify(rf).slice(0, 300));
  check("no password was ever released to this computer", !one("SELECT 1 AS x FROM events WHERE device_id=? AND event='password_released'", DEV));

  console.log("E3 the professor changes the rules during the Preview");
  await api("/rules", { ou: OU, qi: "901", rules: { p: "open" } }, T);
  h = await helper("/password", { url: PRV_ATT("901") });
  rf = heldRules();
  check("asked from the attempt page: the new rule (Notes + internet) is on this computer", h.data?.exam === "Notes + internet" && rf?.rules?.label === "Notes + internet" && !rf.rules.b.includes("web") && rf.rules.b.includes("chat"), JSON.stringify(rf).slice(0, 300));

  console.log("E4 leaving the Preview attempt: held; turned in on this computer: AI back");
  h = await helper("/unlock", { quiz_id: `${OU}-901`, reason: "quiz_left", seen: { sub: false, attempt: true } });
  check("left without turning it in: the block stays (LOCKqz holds it)", h.status === 202 && h.data?.pending === "brightspace" && (await helper("/status")).data?.state === "locked", JSON.stringify(h));
  check("... and the rules stay with it", heldRules()?.quiz_id === `${OU}-901`);
  await sleep(31000);   // the helper gives the same answer for 30 s without asking again
  h = await helper("/unlock", { quiz_id: `${OU}-901`, reason: "quiz_submitted", seen: { sub: true, attempt: true } });
  check("turned in on this computer: unlocked", h.status === 200 && h.data?.ok === true && (await helper("/status")).data?.state === "unlocked", JSON.stringify(h));
  check("the exam's rules left this computer with the lock", heldRules() === null);
  check("LOCKqz has no lock row left for it", await until(async () => !one("SELECT 1 AS x FROM locks WHERE device_id=? AND quiz_id=?", DEV, `${OU}-901`)));

  console.log("E5 a hidden exam only staff can see");
  h = await helper("/lock", { quiz_id: `${OU}-902`, student: "ta.pays@usc.edu", url: PRV_ATT("902") });
  check("its Preview locks", h.data?.ok === true, JSON.stringify(h.data));
  h = await helper("/password", { url: PRV_ATT("902") });
  check("no password, the class's rules on this computer", !h.data?.password && h.data?.exam === "Notes + internet" && heldRules()?.quiz_id === `${OU}-902`, JSON.stringify(h.data).slice(0, 200));
  h = await helper("/unlock", { quiz_id: `${OU}-902`, reason: "quiz_tab_closed", seen: { sub: false, attempt: false } }, TOKEN);
  check("(unlocked by the test's own key for the next part)", h.data?.ok === true, JSON.stringify(h));

  console.log("E6 a TA LOCKqz is free for");
  sqlite.prepare("UPDATE devices SET student='ta.free@usc.edu' WHERE device_id=?").run(DEV);
  h = await helper("/lock", { quiz_id: `${OU}-901`, student: "ta.free@usc.edu", url: PRV("901") });
  h = await helper("/password", { url: PRV("901") });
  check("password and rules together, as for any student", /^LQ-/.test(h.data?.password || "") && h.data?.exam === "Notes + internet" && heldRules()?.quiz_id === `${OU}-901`, JSON.stringify(h.data).slice(0, 200));
  await helper("/unlock", { quiz_id: `${OU}-901`, reason: "quiz_submitted" }, TOKEN);
} finally {
  hp.kill(); srv.close();
}
if (fail) console.log("helper log (end):\n" + helperLog.join("").slice(-1500));
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
