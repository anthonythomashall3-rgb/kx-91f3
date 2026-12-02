// A switch on past exams, for a make-up (owner, 2 Dec 2026). Real API on an in-memory database, the dashboard in real
// Chromium.
//   M1 an exam that was over before LOCKqz first saw it starts unprotected (as before) and can be switched on: the
//      next Sync gets it to protect, later Syncs keep it, the student's computer is handed the password after its end
//   M2 a make-up attempt (a lock that began after the exam's scheduled end, its attempt page seen on that computer) is
//      held like any attempt until it is turned in; a look at the past exam's start page ends when the page is left;
//      a computer that cannot say what it saw is treated as before
//   M3 switched off again: nothing is handed out, protect-by-default does not take it back
//   M4 the class page: every past exam has the same switch as any exam ("Make-up?" when off); its record ("was
//      protected") stays; a click protects it; an exam another exam tool runs has no switch
import { createHmac, createHash, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("RESULT: 0 passed, 0 failed (skipped: no playwright)"); process.exit(0); }
const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare"), PUB = join(CF, "public");
const tmp = mkdtempSync(join(tmpdir(), "lqz-makeup-"));
writeFileSync(join(tmp, "route.mjs"), readFileSync(join(CF, "functions", "api", "[[route]].js")));
const { onRequest } = await import(pathToFileURL(join(tmp, "route.mjs")).href);
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${String(i).slice(0, 400)})` : "")); } };

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
for (const m of readdirSync(CF).filter(f => /^migrate_\d+.*\.sql$/.test(f)).sort())
  for (const st of readFileSync(join(CF, m), "utf8").replace(/^\s*--.*$/gm, "").split(";")) { try { if (st.trim()) sqlite.exec(st); } catch {} }
const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
  const o = { bind(...a) { args = a.map(x => x === undefined ? null : typeof x === "boolean" ? Number(x) : x); return o; },
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }),
    run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { for (const s of sts) s._run(); } };
const mail = [];
// The live settings (wrangler.toml [vars]) under the ones each screen below needs, so the pages carry what is live.
const VARS = {}; { let inVars = false;
  for (const line of readFileSync(join(CF, "wrangler.toml"), "utf8").split("\n")) {
    if (/^\[/.test(line)) inVars = /^\[vars\]/.test(line);
    const m = inVars && line.match(/^([A-Z0-9_]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/); if (m) VARS[m[1]] = m[2] ?? m[3];
  } }
const env = { ...VARS, DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", ROT_SECRET: "rs", PW_PEPPER: "pp", LIVE_CACHE_MS: "0", PAID_CACHE_MS: "0",
  STUDENT_FEE_FROM: "2026-10-25", STUDENT_FEE: "180", STUDENT_TOTAL: "200", STUDENT_OTHER_TOTAL: "210", STUDENT_VENMO: "1", VENMO_HANDLE: "LOCKqz",
  ZELLE_TO: "(858) 900-4347", PROF_TOTAL: "6500", PROF_ZELLE_TOTAL: "6300", RULES_ON: "1", MAILIN_ON: "1", REQUIRE_GATE: "0",
  PAY_SECRET: "test-pay-secret-0123456789", MAIL_SINK: async m => { mail.push(m); return true; } };
let ipn = 0;
async function api(path, body, headers = {}) {
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.46.0." + (++ipn % 250), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const ADMIN = { "X-LOCKqz-Teacher": "admin-key" }, day = 864e5, iso = ms => new Date(ms).toISOString(), now = Date.now();

// ---- a term's worth of data ----
const AT = (await api("/signup", { email: "athall@usc.edu", password: "adminpass1", name: "Anthony Hall" })).data.token;   // first account: the admin
const PT = (await api("/signup", { email: "prof@usc.edu", password: "profpass12", name: "Pat Prof" })).data.token;
const UT = (await api("/signup", { email: "unpaid@usc.edu", password: "unpaidpass1", name: "Una Paid" })).data.token;
sqlite.prepare("UPDATE teachers SET verified=1, active_until='2099-12-31' WHERE email='prof@usc.edu'").run();
sqlite.prepare("UPDATE teachers SET verified=1 WHERE email='unpaid@usc.edu'").run();
const OU1 = "61001", OU2 = "61002", OU3 = "61003";
const stu = (id, name, email, role = "Student") => ({ id, name, email, role });
const cl1 = [stu("1", "Prof, Pat", "prof@usc.edu", "Instructor"), stu("2", "Hall, Anthony", "athall@usc.edu", "Teaching Assistant"), stu("3", "One, Ann", "ann@usc.edu"),
  stu("4", "Two, Bob", "bob@usc.edu"), stu("5", "de la Cruz, Cy", "cy@usc.edu"), stu("6", "Four, Dee", null), stu("7", "Aide, Tia", "tia@usc.edu", "Teaching Assistant")];
const cl2 = [stu("1", "Prof, Pat", "prof@usc.edu", "Instructor"), stu("8", "Five, Eve", "eve@usc.edu")];
const cl3 = [stu("9", "Paid, Una", "unpaid@usc.edu", "Instructor"), stu("10", "Six, Fay", "fay@usc.edu")];
await api("/sync", { courses: [{ ou: OU1, name: "20263_14792 BUAD-306: Business Finance", code: "20263_14792", role: "Instructor", classlist: cl1, quizzes: [] },
  { ou: OU2, name: "FBE-421: Financial Analysis", code: "20263_15000", role: "Instructor", classlist: cl2, quizzes: [] },
  { ou: OU3, name: "ECON-203: Microeconomics", code: "20263_16000", role: "Instructor", classlist: cl3, quizzes: [] }] }, ADMIN);
const KEY = (await api("/synckey", undefined, { "X-LOCKqz-Teacher": PT })).data.key, SK = { "X-LOCKqz-Sync": KEY };
const Q = (qi, name, s, e, extra = {}) => ({ qi, name, active: true, start: s === null ? null : iso(s), end: e === null ? null : iso(e), due: null, has_password: false, lq_password: false, ...extra });
let r = await api("/sync", { host: "brightspace.usc.edu", whoami: { id: "1", name: "Pat Prof" }, courses: [
  { ou: OU1, name: "20263_14792 BUAD-306: Business Finance", code: "20263_14792", role: "Instructor", classlist: cl1, quizzes: [
    Q("101", "Midterm 2", now + 2 * day, now + 2 * day + 7200e3),
    Q("102", "Quiz 5 (own password)", now + 3 * day, now + 3 * day + 3600e3, { has_password: true }),
    Q("103", "Exam 1", now - 30 * day, now - 30 * day + 7200e3),
    Q("104", "Final Exam", now + 12 * day, now + 12 * day + 10800e3),
    Q("105", "Practice quiz (hidden)", null, null, { active: false }),
    Q("106", "Quiz 6", now - 600e3, now + 3000e3) ] },
  { ou: OU2, name: "FBE-421: Financial Analysis", code: "20263_15000", role: "Instructor", classlist: cl2, quizzes: [Q("201", "Exam A", now + day, now + day + 3600e3)] } ] }, SK);
check("setup: the professor's Sync protects his exams", r.status === 200 && (r.data.protect || []).length >= 4, JSON.stringify(r.data).slice(0, 300));
// What sync.js reports: his own password saved first, then every password in Brightspace
await api("/sync-result", { results: [{ ou: OU1, qi: "102", status: "orig", orig_password: "owl42" }] }, SK);
await api("/sync-result", { results: (r.data.protect || []).filter(x => String(x.qi) !== "104").map(x => ({ ou: x.ou, qi: x.qi, status: "set" })) }, SK);   // 104: Brightspace refuses it
await api("/sync-result", { results: [{ ou: OU1, qi: "104", status: "error", msg: "Brightspace 403: Not Authorized" }] }, SK);
await api("/protect", { ou: OU2, qi: "201", on: false }, { "X-LOCKqz-Teacher": PT });
await api("/class-mail", { ou: OU2, reminders: false }, { "X-LOCKqz-Teacher": PT });
r = await api("/rules", { ou: OU1, qi: "101", rules: { p: "notes" } }, { "X-LOCKqz-Teacher": PT });
check("setup: Midterm 2 is Notes only", r.status === 200 && r.data.label === "Notes only", JSON.stringify(r.data));
// Students' computers: Ann ready, Bob installed (not paid), Cy on Windows, and Ann locked in Quiz 6 right now
const dev = (id, who, plat, seen) => sqlite.prepare("INSERT INTO devices (device_id,student,platform,version,installed_at,last_seen,student_verified,revoked) VALUES (?,?,?,?,?,?,1,0)").run(id, who, plat, "0.6.53", iso(now - 9 * day), iso(seen));
dev("mac-ann", "ann@usc.edu", "mac-15.7.9", now - 60e3); dev("mac-bob", "bob@usc.edu", "mac-26.5.1", now - day); dev("win-cy", "cy@usc.edu", "windows", now - 2 * day);
for (const em of ["ann@usc.edu", "cy@usc.edu"]) await api("/pay/start", { email: em });
for (const c of sqlite.prepare("SELECT email, code FROM pay_codes_students").all())
  if (c.email !== "bob@usc.edu") await api("/pay/notify", { payments: [{ txn: "gmail:" + c.code, amount: 200, note: c.code, via: "zelle", payer: "Some One" }] }, { "X-LOCKqz-Pay": "test-pay-secret-0123456789" });
check("setup: Ann and Cy paid by Zelle, Bob has not", sqlite.prepare("SELECT COUNT(*) n FROM payments WHERE matched IS NULL OR matched NOT IN ('review','void')").get().n >= 2, JSON.stringify(sqlite.prepare("SELECT code,amount,matched FROM payments").all()));
sqlite.prepare("INSERT INTO locks (device_id,quiz_id,last_lock,helper_seen,signed,locked_at,student,platform,sv) VALUES ('mac-ann',?,?,?,1,?,'ann@usc.edu','mac-15.7.9',1)").run(OU1 + "-106", iso(now - 20e3), iso(now - 20e3), iso(now - 500e3));
for (const [ev, ts, det] of [["lock", now - 500e3, null], ["password_released", now - 480e3, null], ["tamper", now - 300e3, JSON.stringify({ detail: "agent_stopped" })]])
  sqlite.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES ('mac-ann','ann@usc.edu',?,?,?,?)").run(OU1 + "-106", ev, det, iso(ts));
sqlite.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES ('win-cy','cy@usc.edu',?,'lock',NULL,?)").run(OU1 + "-103", iso(now - 30 * day + 60e3));
sqlite.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES ('win-cy','cy@usc.edu',?,'unlock',?,?)").run(OU1 + "-103", JSON.stringify({ reason: "submitted" }), iso(now - 30 * day + 3600e3));


const T = { "X-LOCKqz-Teacher": PT };
const sign = (key, path, ts, raw) => createHmac("sha256", key).update(`POST\n${path}\n${ts}\n${createHash("sha256").update(raw).digest("hex")}`).digest("hex");
const devCall = async (path, body, d) => { const raw = JSON.stringify(body), ts = String(Math.floor(Date.now() / 1000));
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.46.1.1", "X-LOCKqz-Device": d.id, "X-LOCKqz-Time": ts, "X-LOCKqz-Sig": sign(d.key, "/api" + path, ts, raw) }, body: raw }), env });
  return { status: res.status, data: await res.json().catch(() => null) }; };
const one = (sql, ...a) => sqlite.prepare(sql).get(...a);
const bsQ = async qi => (await api("/bs", undefined, T)).data.courses.find(c => String(c.ou) === OU1).quizzes.find(q => String(q.qi) === qi);
const quizzes1 = [Q("101", "Midterm 2", now + 2 * day, now + 2 * day + 7200e3), Q("102", "Quiz 5 (own password)", now + 3 * day, now + 3 * day + 3600e3, { has_password: true }),
  Q("103", "Exam 1", now - 30 * day, now - 30 * day + 7200e3), Q("104", "Final Exam", now + 12 * day, now + 12 * day + 10800e3), Q("105", "Practice quiz (hidden)", null, null, { active: false }),
  Q("106", "Quiz 6", now - 600e3, now + 3000e3), Q("107", "Exam 0 + Respondus LockDown Browser", now - 40 * day, now - 40 * day + 7200e3), Q("108", "Quiz 1", now - 50 * day, now - 50 * day + 3600e3)];
const sync1 = () => api("/sync", { host: "brightspace.usc.edu", whoami: { id: "1", name: "Pat Prof" }, courses: [{ ou: OU1, name: "20263_14792 BUAD-306: Business Finance", code: "20263_14792", role: "Instructor", classlist: cl1, quizzes: quizzes1 }] }, SK);

console.log("M1 a past exam LOCKqz never protected can be switched on for a make-up");
r = await sync1();
check("protect-by-default still leaves exams that are over alone", r.status === 200 && !(r.data.protect || []).some(x => ["103", "107", "108"].includes(String(x.qi))) && !one("SELECT 1 AS x FROM quizzes WHERE ou=? AND qi IN ('103','107','108')", OU1), JSON.stringify((r.data.protect || []).map(x => x.qi)));
let q103 = await bsQ("103");
check("/bs lists it: not protected, with its end", q103 && !q103.password && Date.parse(q103.end_date) < Date.now(), JSON.stringify(q103));
r = await api("/protect", { ou: OU1, qi: "103", on: true }, T);
check("the professor switches it on: LOCKqz makes its password", r.status === 200 && r.data.on === true && /^LQ-/.test(r.data.password || ""), JSON.stringify(r.data));
const PW103 = r.data.password;
r = await sync1();
check("the next Sync is handed it to put into Brightspace", (r.data.protect || []).some(x => String(x.qi) === "103" && x.password === PW103), JSON.stringify((r.data.protect || []).map(x => x.qi)));
await api("/sync-result", { results: [{ ou: OU1, qi: "103", status: "set" }] }, SK);
quizzes1[2] = { ...quizzes1[2], has_password: true, lq_password: true };
r = await sync1(); r = await sync1();
q103 = await bsQ("103");
check("later Syncs keep it: protected, LOCKqz's password in Brightspace", q103.password === PW103 && !!q103.bs_password_is_ours && (r.data.protect || []).some(x => String(x.qi) === "103"), JSON.stringify(q103));
r = await api("/protect", { ou: OU1, qi: "107", on: true }, T);
check("a past exam another exam tool runs cannot be switched on", r.status === 409 && /LockDown Browser/.test(r.data?.error || ""), JSON.stringify(r.data));

// Ann's computer (paid): a make-up of Exam 1 today, a month after its end
const ANN = { id: "mac-ann-mk", key: randomBytes(32).toString("hex") };
await api("/register", { device_id: ANN.id, key: ANN.key, student: "ann@usc.edu", platform: "mac", version: "0.6.55" });
sqlite.prepare("UPDATE devices SET student='ann@usc.edu', student_verified=1 WHERE device_id=?").run(ANN.id);
sqlite.prepare("DELETE FROM locks WHERE device_id='mac-ann'").run();   // the setup's lock of her other computer (one quiz at a time per email)
sqlite.prepare("UPDATE devices SET revoked=1 WHERE device_id='mac-ann'").run();
const SUMMARY = `https://brightspace.usc.edu/d2l/lms/quizzing/user/quiz_summary.d2l?qi=103&ou=${OU1}`;
const lock = () => devCall("/report", { device_id: ANN.id, event: "lock", quiz_id: `${OU1}-103` }, ANN);
const ask = (reason, seen) => devCall("/report", { device_id: ANN.id, event: "unlock", quiz_id: `${OU1}-103`, detail: { reason, ask: true, ...(seen === undefined ? {} : { seen }) } }, ANN);
const locked = () => !!one("SELECT 1 AS x FROM locks WHERE device_id=? AND quiz_id=?", ANN.id, `${OU1}-103`);
r = await devCall("/covered", { url: SUMMARY, device_id: ANN.id }, ANN);
check("her computer: the past exam is LOCKqz's to lock", r.data?.covered === true, JSON.stringify(r.data));
await lock();
r = await devCall("/password", { url: SUMMARY, device_id: ANN.id }, ANN);
check("locked: the password is handed to her computer, a month after the exam's end", r.status === 200 && r.data?.password === PW103, JSON.stringify(r.data).slice(0, 200));

console.log("M2 a make-up attempt is held like any attempt");
r = await ask("quiz_left", { sub: false, attempt: true });
check("she leaves the make-up attempt (another tab, a closed tab): AI stays off", r.status === 200 && r.data?.hold === true && locked(), JSON.stringify(r.data));
r = await ask("quiz_submitted", { sub: true, attempt: true });
check("turned in on her computer: AI back", r.status === 200 && !r.data?.hold && !locked(), JSON.stringify(r.data));
await lock();
r = await ask("quiz_left", { sub: false, attempt: false });
check("only a look at the past exam's start page (no attempt): ends when the page is left", r.status === 200 && !r.data?.hold && !locked(), JSON.stringify(r.data));
await lock();
r = await ask("quiz_left", { sub: false, attempt: null });
check("a computer that cannot say what it saw: as before (the exam's end has passed, not held)", r.status === 200 && !r.data?.hold && !locked(), JSON.stringify(r.data));
await lock();
r = await ask("quiz_left");
check("an older app (says nothing about what it saw): as before", r.status === 200 && !r.data?.hold && !locked(), JSON.stringify(r.data));
// an attempt that began BEFORE the end and runs past it: as before
await lock();
sqlite.prepare("UPDATE locks SET locked_at=? WHERE device_id=? AND quiz_id=?").run(iso(now - 30 * day + 600e3), ANN.id, `${OU1}-103`);
r = await ask("quiz_left", { sub: false, attempt: true });
check("an attempt begun before the exam's end, left after it: as before (not held)", r.status === 200 && !r.data?.hold, JSON.stringify(r.data));
sqlite.prepare("DELETE FROM locks WHERE device_id=?").run(ANN.id);

console.log("M3 switched off again");
r = await api("/protect", { ou: OU1, qi: "103", on: false }, T);
check("off: LOCKqz's password waits to come out of Brightspace", r.status === 200 && r.data.on === false && !!one("SELECT 1 AS x FROM pending_clear WHERE ou=? AND qi='103'", OU1), JSON.stringify(r.data));
r = await sync1();
check("the Sync is told to take it out, and does not protect it again", (r.data.clear || []).some(x => String(x.qi) === "103") && !(r.data.protect || []).some(x => String(x.qi) === "103"), JSON.stringify([r.data.protect?.map(x => x.qi), r.data.clear?.map(x => x.qi)]));
await api("/sync-result", { results: [{ ou: OU1, qi: "103", status: "cleared" }] }, SK);
quizzes1[2] = { ...quizzes1[2], has_password: false, lq_password: false };
r = await sync1();
q103 = await bsQ("103");
check("after that Sync: not protected, nothing waiting, not taken back by itself", !q103.password && !q103.bs_password_is_ours && !(r.data.protect || []).some(x => String(x.qi) === "103"), JSON.stringify(q103));

console.log("M4 the class page");
// Quiz 1 (108): protected through its whole time (proof from Brightspace), still LOCKqz's
await api("/protect", { ou: OU1, qi: "108", on: true }, T);
await api("/sync-result", { results: [{ ou: OU1, qi: "108", status: "set" }] }, SK);
sqlite.prepare("UPDATE bs_quizzes SET prot_at=?, unprot_at=NULL, bs_password_is_ours=1, bs_has_password=1 WHERE ou=? AND qi='108'").run(iso(now - 51 * day), OU1);
// ---- the browser ----
const FILES = { "/": null, "/dashboard": "dashboard.html", "/lq.js": "lq.js", "/sync.js": "sync.js", "/account.js": "account.js", "/icon128.png": "icon128.png", "/icon-white.png": "icon-white.png" };
const STUDENT = { "/": "index.html", "/pay": "pay.html", "/support": "support.html", "/privacy": "privacy.html", "/google": "google.html" };
const type = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "application/javascript" : /\.png$/.test(f) ? "image/png" : "application/octet-stream";
const browser = await chromium.launch();
async function ctxFor(token, ua, viewport) {
  const c = await browser.newContext({ userAgent: ua, viewport: viewport || { width: 1280, height: 900 } });
  if (token) await c.addInitScript(t => { if (location.host === "professor.lockqz.com") { localStorage.setItem("lockqz_token", t); localStorage.setItem("lq_welcomed", "1"); } }, token);
  await c.route("**/*", async route => {
    const req = route.request(), u = new URL(req.url());
    try {
      if ((u.host === "lockqz.pages.dev" || u.host === "lockqz.com") && u.pathname.startsWith("/api/")) {
        const h = { ...req.headers() }; delete h["content-length"];
        const res = await onRequest({ request: new Request(req.url().replace("://lockqz.com/", "://lockqz.pages.dev/"), { method: req.method(), headers: h, body: ["GET", "HEAD"].includes(req.method()) ? undefined : req.postDataBuffer() }), env });
        return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
      }
      const map = u.host === "professor.lockqz.com" ? { ...FILES, "/": "dashboard.html" } : u.host === "lockqz.com" ? { ...FILES, ...STUDENT } : null;
      const f = map && map[u.pathname];
      if (f && existsSync(join(PUB, f))) return route.fulfill({ status: 200, contentType: type(f), body: readFileSync(join(PUB, f)) });
      if (u.pathname === "/download/mac.json") return route.fulfill({ status: 200, contentType: "application/json", body: '{"signed": true, "version": "0.6.53"}' });
      if (/accounts\.google\.com/.test(u.host)) return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
    } catch (e) { console.log("route error", u.href, e.message); return route.fulfill({ status: 500, body: String(e) }); }
    return route.fulfill({ status: 204, body: "" });
  });
  return c;
}

const ctx = await ctxFor(PT, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36");
const page = await ctx.newPage(); const errs = [], posts = [];
page.on("pageerror", e => errs.push(String(e))); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
page.on("request", q => { if (q.method() === "POST" && /\/api\/protect$/.test(q.url())) posts.push(q.postData()); });
try {
  await page.goto(`https://professor.lockqz.com/#class/${OU1}`); await page.waitForSelector("details.past", { timeout: 15000 });
  const rows = () => page.evaluate(() => [...document.querySelectorAll("details.past li")].map(li => ({ name: li.querySelector(".t")?.textContent || "", d: li.querySelector(".d")?.textContent || "",
    sw: li.querySelector("button.sw") ? { on: li.querySelector("button.sw").getAttribute("aria-pressed"), words: li.querySelector("button.sw b.st")?.textContent || "", tip: li.querySelector("button.sw b.st")?.getAttribute("title") || "" } : null,
    st: [...li.querySelectorAll(".st")].map(x => x.textContent), pill: !!li.querySelector(".rp"), live: !!li.querySelector('a[href^="#live/"]') })));
  let R = await rows(); const by = n => R.find(x => x.name.startsWith(n));
  check("the past list has all three past exams", (await page.textContent("details.past summary")).trim() === "3 past" && R.length === 3, JSON.stringify(R.map(x => x.name)));
  check("a past exam LOCKqz never protected: an off switch that says Make-up?, with what it is for on hover", by("Exam 1")?.sw?.on === "false" && by("Exam 1").sw.words === "Make-up?" && /make-up/i.test(by("Exam 1").sw.tip) && /^ended /.test(by("Exam 1").d), JSON.stringify(by("Exam 1")));
  check("a past exam protected through its time and still LOCKqz's: its record and an on switch (Protected), its rule and the live view", by("Quiz 1")?.sw?.on === "true" && by("Quiz 1").sw.words === "Protected" && /was protected/.test(by("Quiz 1").d) && by("Quiz 1").pill && by("Quiz 1").live, JSON.stringify(by("Quiz 1")));
  check("a past exam another exam tool ran: no switch, the tool's name", by("Exam 0") && by("Exam 0").sw === null && by("Exam 0").st.some(t => /Uses LockDown Browser/.test(t)), JSON.stringify(by("Exam 0")));
  check("upcoming exams keep their words (Not protected stays for them only)", await page.evaluate(() => ![...document.querySelectorAll("details.past b.st")].some(b => b.textContent === "Not protected")));
  await page.evaluate(() => { document.querySelector("details.past").open = true; });
  await page.click('details.past button.sw[data-qi="103"]');
  await page.waitForFunction(() => { const b = document.querySelector('details.past button.sw[data-qi="103"]'); return b && b.getAttribute("aria-pressed") === "true"; }, null, { timeout: 15000 });
  R = await rows();
  check("one click on the switch: /protect on for that exam", posts.length === 1 && JSON.parse(posts[0]).qi === "103" && JSON.parse(posts[0]).on === true, JSON.stringify(posts));
  check("the row is on at once and says what is left (Saving… or 1 click left, never Make-up? or Not protected)", by("Exam 1").sw.on === "true" && /Saving|1 click left/.test(by("Exam 1").sw.words), JSON.stringify(by("Exam 1")));
  check("the list stays open after the click", await page.evaluate(() => document.querySelector("details.past")?.open === true));
  await api("/sync-result", { results: [{ ou: OU1, qi: "103", status: "set" }] }, SK);
  await page.reload(); await page.waitForSelector("details.past", { timeout: 15000 });
  R = await rows();
  check("once the Sync put the password into Brightspace: Protected", by("Exam 1").sw.on === "true" && by("Exam 1").sw.words === "Protected", JSON.stringify(by("Exam 1")));
  check("the class's own switch and count are about upcoming exams only (a past exam switched on changes neither)", await page.evaluate(() => /LOCKqz on/.test(document.querySelector(".band button.sw b")?.textContent || "")));
  check("no script error", errs.length === 0, errs.join(" | "));
} finally { await browser.close(); }

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
