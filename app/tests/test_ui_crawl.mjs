// Every screen, in real Chromium, against the real API on an in-memory database full of the cases a real term has
// (sweep 42, 29 Nov 2026): the professor dashboard (home, each class, the exam rules panel, Email students, the live
// view, activity, connection, welcome, the payment screen of an account that has not paid, the admin page) and the
// student pages (download page on a Mac, Windows, Linux and a phone; pay page; support; privacy).
//   U1 no script error on any screen
//   U2 nothing on screen (text or tooltip) reads "undefined", "NaN", "null", "[object Object]" or "Invalid Date"
//   U3 an exam carrying the professor's own Brightspace password, taken over by LOCKqz: "Protected" with the note
//      that his password is saved and comes back (what /bs really sends, not a hand-made row)
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("RESULT: 0 passed, 0 failed (skipped: no playwright)"); process.exit(0); }
const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare"), PUB = join(CF, "public");
const tmp = mkdtempSync(join(tmpdir(), "lqz-crawl-"));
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
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.8.0." + (++ipn % 250), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env });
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

// ---- what /bs really sends for the own-password exam (U3 uses it below) ----
const bs = (await api("/bs", undefined, { "X-LOCKqz-Teacher": PT })).data;
const own = bs.courses.find(c => String(c.ou) === OU1).quizzes.find(q => String(q.qi) === "102");
check("/bs: the own-password exam is LOCKqz's now, with his password saved", own && /^LQ-/.test(own.password || "") && own.orig_password === "owl42" && own.orig_password_saved === true, JSON.stringify(own));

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
const BAD = /\bundefined\b|\bNaN\b|\bnull\b|\[object Object\]|Invalid Date/;
async function look(page, label, settle = 1800) {
  await page.waitForTimeout(settle);
  const got = await page.evaluate(bad => {
    const re = new RegExp(bad);
    const txt = document.body ? document.body.innerText : "";
    const titles = [...document.querySelectorAll("[title]")].map(e => e.getAttribute("title")).filter(t => re.test(t));
    const lines = txt.split("\n").filter(l => re.test(l));
    return { lines, titles, len: txt.length };
  }, BAD.source);
  check(`${label}: nothing on screen reads undefined / NaN / null / [object Object] / Invalid Date`, !got.lines.length && !got.titles.length, JSON.stringify(got.lines.concat(got.titles)).slice(0, 400));
  return got;
}
const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const WIN_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const LNX_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const PHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function crawl(label, token, hashes, extra) {
  const c = await ctxFor(token, MAC_UA);
  const pg = await c.newPage(), errs = [];
  pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
  await pg.goto("https://professor.lockqz.com/");
  await pg.waitForSelector("#app", { timeout: 15000 });
  for (const h of hashes) {
    await pg.evaluate(x => { location.hash = x; }, h);
    await look(pg, `${label} #${h || "home"}`);
  }
  if (extra) await extra(pg);
  check(`${label}: no script error on any screen`, !errs.length, errs.join(" | "));
  await c.close();
}

console.log("U1-U3 the professor (paid, verified, three kinds of class)");
await crawl("professor", PT, ["", "class/" + OU1, "class/" + OU2, "live/" + OU1 + "-106", "live/" + OU1 + "-103", "activity", "connect", "welcome", ""], async pg => {
  await pg.evaluate(x => { location.hash = x; }, "class/" + OU1);
  await pg.waitForTimeout(1500);
  const st = await pg.evaluate(() => [...document.querySelectorAll("b.st")].map(b => ({ k: b.dataset.st, t: b.textContent, why: b.getAttribute("title") || "" })));
  const o = st.find(s => s.k === OU1 + "|102"), p = st.find(s => s.k === OU1 + "|101");
  check("U3 the own-password exam reads Protected, with the note that his password is saved and comes back", o && o.t === "Protected" && /never type a password/.test(o.why) && /comes back if you switch LOCKqz off/.test(o.why), JSON.stringify(o));
  check("U3 an exam LOCKqz protected from the start has no such note", p && p.t === "Protected" && !p.why, JSON.stringify(p));
  const r4 = st.find(s => s.k === OU1 + "|104");
  check("the exam Brightspace refused says so, with why", r4 && /refused/i.test(r4.t) && /did not let your account change/.test(r4.why), JSON.stringify(r4));
  // the exam rules panel and the Email students chooser open without an error or a stray value
  const pill = await pg.$("[onclick*='openRules']");
  if (pill) { await pill.click(); await look(pg, "professor: the exam rules panel", 800); await pg.keyboard.press("Escape"); }
  check("the exam rules panel can be opened from the class page", !!pill);
  const mailBtn = await pg.$("button:has-text('Email students')");
  if (mailBtn) { await mailBtn.click(); await look(pg, "professor: Email students", 800); await pg.keyboard.press("Escape"); }
  check("Email students can be opened from the class page", !!mailBtn);
});

console.log("U1-U2 a professor who has not paid: the payment screen");
await crawl("unpaid professor", UT, [""]);

console.log("U1-U2 the admin");
await crawl("admin", AT, ["admin", "", "class/" + OU1, "class/" + OU3, "activity"]);

console.log("U1-U2 the student pages");
for (const [k, ua, vp] of [["Mac", MAC_UA], ["Windows", WIN_UA], ["Linux", LNX_UA], ["phone", PHONE_UA, { width: 390, height: 844 }]]) {
  const c = await ctxFor(null, ua, vp), pg = await c.newPage(), errs = [];
  pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
  for (const path of ["/", "/pay?email=ann%40usc.edu", "/pay?email=bob%40usc.edu", "/pay", "/support", "/privacy"]) {
    await pg.goto("https://lockqz.com" + path);
    await look(pg, `${k} ${path}`, 1500);
  }
  check(`${k}: no script error on the student pages`, !errs.length, errs.join(" | "));
  await c.close();
}
await browser.close();
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
