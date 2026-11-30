// Sweep 42 (29 Nov 2026), server, dashboard and Sync. Real API on in-memory SQLite (schema.sql + every migration).
//   X1 exams another exam tool runs (Respondus LockDown Browser / Monitor, Proctorio, Honorlock, ProctorU ...): known
//      by what those tools write into the exam's name in Brightspace; ordinary names are not
//   X2 the Sync never takes such an exam: no LOCKqz password on a LockDown Browser exam, none on a Proctorio exam that
//      carries Proctorio's own password (nothing saved, nothing replaced); one the Sync found Honorlock in by its
//      description is not taken either, and cannot be switched on (sweep 44: the dashboard and the Sync panel both list it
//      as "Uses Honorlock")
//   X3 an exam LOCKqz held whose name now says LockDown Browser is let go at the next Sync: its password comes off
//      (pending clear, with the professor's saved setting), it is not protected again, the answer says so
//   X4 /protect refuses to switch such an exam on (and still switches it off); /sync-state never hands one out
//   X5 /bs names the tool; the dashboard lists the exam as "Uses LockDown Browser" with no switch, and the class switch
//      sends nothing for it; sync.js (professor extension 1.0.20) finds the tool in the name or (Honorlock, Proctorio)
//      the description, keeps it out of its switches and of the own-password notice
//   X6 the own-password exam's hover note reads what /bs really sends (orig_password)
import { DatabaseSync } from "node:sqlite";
import { createHmac, createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare");
const tmp = mkdtempSync(join(tmpdir(), "lqz-s42-"));
const ROUTE = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8");
writeFileSync(join(tmp, "route.mjs"), ROUTE);
const { onRequest } = await import(pathToFileURL(join(tmp, "route.mjs")).href);
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${String(i).slice(0, 400)})` : "")); } };

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
for (const m of readdirSync(CF).filter(f => /^migrate_\d+.*\.sql$/.test(f)).sort())
  for (const st of readFileSync(join(CF, m), "utf8").replace(/^\s*--.*$/gm, "").split(";")) { try { if (st.trim()) sqlite.exec(st); } catch {} }
const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
  const o = { bind(...a) { args = a.map(x => x === undefined ? null : typeof x === "boolean" ? Number(x) : x); return o; },
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }), run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { for (const s of sts) s._run(); } };
const env = { DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", LIVE_CACHE_MS: "0", PAID_CACHE_MS: "0" };
let ip = 0;
async function api(path, body, headers = {}) {
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.42.0." + (++ip % 250), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env });
  return { status: res.status, data: await res.json().catch(() => null) };
}

console.log("X1 the exam tools, by what they write into the exam's name");
const tool = new Function(ROUTE.slice(ROUTE.indexOf("const EXAM_TOOLS = "), ROUTE.indexOf("// Exam rules (owner, 27 Nov 2026)")) + "; return examTool;")();
const named = { "Midterm 2 - Requires Respondus LockDown Browser": "Respondus LockDown Browser", "Quiz 4 - Requires Respondus LockDown Browser + Webcam": "Respondus LockDown Browser",
  "Final (Remotely Proctored)": "Proctorio", "Exam 1 (Secure Browser)": "Proctorio", "Honorlock Practice Quiz": "Honorlock", "Unit 3 test - ProctorU": "ProctorU",
  "Examity exam": "Examity", "Safe Exam Browser quiz": "Safe Exam Browser", "Respondus practice quiz": "Respondus LockDown Browser" };
for (const [n, t] of Object.entries(named)) check(`"${n}" -> ${t}`, tool(n) === t, String(tool(n)));
for (const n of ["Midterm 2", "Quiz 5 (own password)", "Proctored in class", "Final exam - remotely proctored on Zoom", "Secure browsing quiz", "Product quiz", "Proctoring practice", "", null])
  check(`"${n}" is an ordinary exam`, tool(n) === null, String(tool(n)));
check("a tool the Sync read in the description counts only when it is one of the known tools", tool("Exam", "Honorlock") === "Honorlock" && tool("Exam", "Evil<script>") === null && tool("Exam", 7) === null);

// ---- a verified, paid professor and his class ----
const OU = "77701";
const cl = [{ id: "1", name: "Prof", email: "prof@usc.edu", role: "Instructor" }, { id: "2", name: "Al", email: "al@usc.edu", role: "Student" }];
await api("/signup", { email: "admin@usc.edu", password: "adminpass1" });
const PROF = (await api("/signup", { email: "prof@usc.edu", password: "profpass12", name: "Prof" })).data.token, PT = { "X-LOCKqz-Teacher": PROF };
sqlite.prepare("UPDATE teachers SET verified=1, active_until='2099-12-31' WHERE email='prof@usc.edu'").run();
await api("/sync", { courses: [{ ou: OU, name: "ECON 203", role: "Instructor", classlist: cl, quizzes: [] }] }, { "X-LOCKqz-Teacher": "admin-key" });
const KEY = (await api("/synckey", undefined, PT)).data.key, SK = { "X-LOCKqz-Sync": KEY };
const Q = (qi, name, extra = {}) => ({ qi, name, active: true, start: "2099-01-01T10:00:00Z", end: "2099-01-01T12:00:00Z", due: null, has_password: false, lq_password: false, ...extra });
const held = qi => !!sqlite.prepare("SELECT 1 FROM quizzes WHERE ou=? AND qi=?").get(OU, qi);
const clearOf = qi => sqlite.prepare("SELECT password FROM pending_clear WHERE ou=? AND qi=?").get(OU, qi);
const sync = qs => api("/sync", { host: "brightspace.usc.edu", whoami: { id: "1", name: "Prof" }, courses: [{ ou: OU, name: "ECON 203", role: "Instructor", classlist: cl, quizzes: qs }] }, SK);

console.log("X2 the Sync never takes an exam another tool runs");
let base = [Q("1", "Midterm 2"), Q("2", "Quiz 3 - Requires Respondus LockDown Browser"), Q("3", "Final (Remotely Proctored)", { has_password: true }),
  Q("4", "Quiz 5 (own password)", { has_password: true }), Q("5", "Unit test", { has_password: true, tool: "Honorlock" }), Q("6", "Exam 4")];
let r = await sync(base);
const prot = (r.data.protect || []).map(x => String(x.qi)).sort();
check("an ordinary exam and the professor's own-password exam are protected", r.status === 200 && prot.includes("1") && prot.includes("4") && prot.includes("6"), JSON.stringify(prot));
check("the LockDown Browser exam is not", !prot.includes("2") && !held("2"));
check("the Proctorio exam with Proctorio's own password is not (nothing saved, nothing to replace)", !prot.includes("3") && !held("3"));
check("the exam the Sync found Honorlock in (description) is not", !prot.includes("5") && !held("5"));
await api("/sync-result", { results: prot.map(qi => ({ ou: OU, qi, status: "set" })) }, SK);
base = base.map(q => prot.includes(q.qi) ? { ...q, has_password: true, lq_password: true } : q);   // what Brightspace shows from now on
r = await api("/protect", { ou: OU, qi: "5", on: true }, PT);
check("... and switching that one on is refused too, naming the tool the Sync read in its description (sweep 44)", r.status === 409 && r.data.tool === "Honorlock" && !held("5"), JSON.stringify(r.data));
r = await sync(base);
check("and the next Sync leaves it alone", !held("5") && !(r.data.protect || []).some(x => String(x.qi) === "5") && !(r.data.clear || []).some(x => String(x.qi) === "5"), JSON.stringify(r.data));

console.log("X3 an exam LOCKqz held whose name now says LockDown Browser is let go");
sqlite.prepare("UPDATE bs_quizzes SET orig=? WHERE ou=? AND qi='6'").run(JSON.stringify({ pw: null }), OU);
const pw6 = sqlite.prepare("SELECT password FROM quizzes WHERE ou=? AND qi='6'").get(OU).password;
base = base.map(q => q.qi === "6" ? { ...q, name: "Exam 4 - Requires Respondus LockDown Browser", has_password: true, lq_password: true } : q);
r = await sync(base);
const c6 = (r.data.clear || []).find(x => String(x.qi) === "6");
check("its LOCKqz password is to come off at this Sync, with the professor's saved setting", c6 && c6.password === pw6 && c6.orig_password_saved === true && c6.orig_password === null, JSON.stringify(c6));
check("LOCKqz no longer holds it (and does not hand it out to protect)", !held("6") && !(r.data.protect || []).some(x => String(x.qi) === "6") && clearOf("6")?.password === pw6);
await api("/sync-result", { results: [{ ou: OU, qi: "6", status: "cleared" }] }, SK);
base = base.map(q => q.qi === "6" ? { ...q, has_password: false, lq_password: false } : q);
r = await sync(base);
check("the next Sync leaves it alone", !held("6") && !(r.data.protect || []).some(x => String(x.qi) === "6") && !clearOf("6"));

console.log("X4 /protect and /sync-state");
r = await api("/protect", { ou: OU, qi: "2", on: true }, PT);
check("switching the LockDown Browser exam on is refused, naming the tool", r.status === 409 && r.data.tool === "Respondus LockDown Browser" && /LOCKqz stays off/.test(r.data.error) && !held("2"), JSON.stringify(r.data));
r = await api("/protect", { ou: OU, qi: "2", on: false }, PT);
check("switching it off still works", r.status === 200 && r.data.on === false);
// An exam held (switched on earlier) whose name changes between two full Syncs: the quick step never sets it.
sqlite.prepare("INSERT INTO quizzes (quiz_id,title,password,created_at,qi,teacher_id,lock_id,ou) VALUES ('q7','Exam 7','LQ-ABCDEFGH','2026-11-29','7',(SELECT id FROM teachers WHERE email='prof@usc.edu'),?,?)").run(OU + "-7", OU);
sqlite.prepare("INSERT INTO bs_quizzes (ou,qi,name,bs_has_password,bs_password_is_ours) VALUES (?,'7','Exam 7 (Remotely Proctored)',1,0)").run(OU);
sqlite.prepare("INSERT INTO bs_quizzes (ou,qi,name,bs_has_password,bs_password_is_ours) VALUES (?,'8','Exam 8',0,0) ON CONFLICT(ou,qi) DO NOTHING").run(OU);
sqlite.prepare("INSERT INTO quizzes (quiz_id,title,password,created_at,qi,teacher_id,lock_id,ou) VALUES ('q8','Exam 8','LQ-BCDEFGHJ','2026-11-29','8',(SELECT id FROM teachers WHERE email='prof@usc.edu'),?,?)").run(OU + "-8", OU);
r = await api("/sync-state", { host: "brightspace.usc.edu" }, SK);
const qs = (r.data.protect || []).map(x => String(x.qi));
check("/sync-state hands out the ordinary exam waiting for its password, never the Proctorio one", r.status === 200 && qs.includes("8") && !qs.includes("7"), JSON.stringify(qs));

console.log("X5 /bs, the dashboard and sync.js");
let bs = (await api("/bs", undefined, PT)).data;
const qOf = qi => bs.courses[0].quizzes.find(q => String(q.qi) === qi);
check("/bs names the tool of each such exam (by its name, or by its description: Honorlock), and no tool for an ordinary one", qOf("2").tool === "Respondus LockDown Browser" && qOf("3").tool === "Proctorio" && qOf("5").tool === "Honorlock" && qOf("1").tool === null, JSON.stringify([qOf("2").tool, qOf("3").tool, qOf("5").tool, qOf("1").tool]));
const DASH = readFileSync(join(CF, "public", "dashboard.html"), "utf8");
const grab = (from, to) => DASH.slice(DASH.indexOf(from), DASH.indexOf(to, DASH.indexOf(from)));
const cur = new Function("ended", grab("const toolOf =", "\nconst pend") + "\n; return [toolOf, current];");
const [toolOf, current] = cur(() => false);
const listed = current(bs.courses[0]).map(q => String(q.qi));
check("the dashboard's exams LOCKqz protects leave the tool exams out (so the class switch sends nothing for them)", !listed.includes("2") && !listed.includes("3") && !listed.includes("5") && listed.includes("1") && toolOf(qOf("2")) === "Respondus LockDown Browser", JSON.stringify(listed));
check("the class page lists them as \"Uses <tool>\" with the reason on hover, and no switch", /const toolRow = q => `<li class="ex">/.test(DASH) && /Uses \$\{esc\(toolOf\(q\)\.replace\(\/\^Respondus \/, ""\)\)\}/.test(DASH) && !/toolRow[^\n]*class="sw"/.test(DASH) && /s\.cur\.map\(row\)\.join\(""\) \+ tools\.map\(toolRow\)/.test(DASH));
const SYNC = readFileSync(join(CF, "public", "sync.js"), "utf8");
const sfn = new Function(SYNC.slice(SYNC.indexOf("    var TOOLS = "), SYNC.indexOf("    var toolOfQuiz")) + SYNC.slice(SYNC.indexOf("    var toolOfQuiz"), SYNC.indexOf("return /honorlock/i.test(d)")) + 'return /honorlock/i.test(d) ? "Honorlock" : /proctorio/i.test(d) ? "Proctorio" : undefined; }; return toolOfQuiz;')();
check("sync.js: the tool from the name", sfn({ Name: "Quiz - Requires Respondus LockDown Browser" }) === "Respondus LockDown Browser");
check("sync.js: Honorlock from the description Honorlock wrote", sfn({ Name: "Unit test", Description: { Text: { Text: "", Html: "<p>This exam is proctored by Honorlock.</p>" } } }) === "Honorlock");
check("sync.js: Proctorio from its hidden description code", sfn({ Name: "Exam", Instructions: { Text: { Html: '<div class="proctorio-settings"></div>' } } }) === "Proctorio");
check("sync.js: an ordinary exam has none", sfn({ Name: "Midterm", Description: { Text: { Text: "Open notes. No AI." } } }) === undefined);
check("sync.js sends it with each exam, keeps such exams out of its switches and the own-password notice, and lists them as Uses <tool>",
  /lq_password: !!x\.Password && LQFMT\.test\(x\.Password\), tool: toolOfQuiz\(x\)/.test(SYNC) && /return !q\.tool && \(!endedQ\(q\)/.test(SYNC) && /q\.lq_password \|\| q\.tool \|\|/.test(SYNC) && /stays off for it\.">Uses ' \+ esc\(String\(q\.tool\)/.test(SYNC));
check("the server and sync.js know the same tools", JSON.stringify(ROUTE.match(/\], "([A-Za-z0-9 ]+)"\]/g)) === JSON.stringify((SYNC.slice(SYNC.indexOf("var TOOLS"), SYNC.indexOf("var rtx")).match(/\], "([A-Za-z0-9 ]+)"\]/g))),
  [ROUTE.match(/\], "([A-Za-z0-9 ]+)"\]/g), SYNC.slice(SYNC.indexOf("var TOOLS"), SYNC.indexOf("var rtx")).match(/\], "([A-Za-z0-9 ]+)"\]/g)].map(x => JSON.stringify(x)).join(" vs "));

console.log("X6 the own-password exam's hover note reads what /bs sends");
await api("/sync-result", { results: [{ ou: OU, qi: "4", status: "orig", orig_password: "owl42" }] }, SK);
bs = (await api("/bs", undefined, PT)).data;
const pend = q => q.password ? !q.bs_password_is_ours : !!q.bs_password_is_ours;
const rowSt = new Function("pend", "syncing", "refusedWhy", grab("function rowSt(", "\nconst stHtml") + "\n; return rowSt;")(pend, () => false, m => m);
const w4 = rowSt(qOf("4") && bs.courses[0].quizzes.find(q => String(q.qi) === "4"));
check("/bs sends the saved password as orig_password (no orig)", bs.courses[0].quizzes.find(q => String(q.qi) === "4").orig_password === "owl42" && !("orig" in bs.courses[0].quizzes.find(q => String(q.qi) === "4")));
check("its row: Protected, with the note that students type nothing and his password comes back", w4[1] === "Protected" && /never type a password/.test(w4[2] || ""), JSON.stringify(w4));
check("an exam LOCKqz protected from the start: no note", !rowSt(bs.courses[0].quizzes.find(q => String(q.qi) === "1"))[2]);

console.log("X7 a class turned off: its exams stay open to LOCKqz until the Sync takes LOCKqz's password out");
const sign = (key, path, ts, body) => createHmac("sha256", key).update(`POST\n${path}\n${ts}\n${createHash("sha256").update(body).digest("hex")}`).digest("hex");
async function dcall(path, body, dev, key) {
  const raw = JSON.stringify(body), ts = String(Math.floor(Date.now() / 1000));
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.42.1." + (++ip % 250), "X-LOCKqz-Device": dev, "X-LOCKqz-Time": ts, "X-LOCKqz-Sig": sign(key, "/api" + path, ts, raw) }, body: raw }), env });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const DK = randomBytes(32).toString("hex"), DEV = "mac-s42";
await api("/register", { device_id: DEV, key: DK, student: "al@usc.edu", platform: "mac-15" });
sqlite.prepare("UPDATE devices SET student_verified=1 WHERE device_id=?").run(DEV);
const QURL = qi => `https://brightspace.usc.edu/d2l/lms/quizzing/user/quiz_summary.d2l?qi=${qi}&ou=${OU}`;
const pw1 = sqlite.prepare("SELECT password FROM quizzes WHERE ou=? AND qi='1'").get(OU).password;
r = await api("/class", { ou: OU, on: false }, PT);   // the dashboard's class switch: the class, then each of its exams
const r2 = await api("/protect", { ou: OU, qi: "1", on: false }, PT);
check("the class is turned off; LOCKqz's password on its exam waits for the Sync to take it out", r.status === 200 && r2.status === 200 && clearOf("1")?.password === pw1 && !held("1"), JSON.stringify([r.status, r.data, r2.data, clearOf("1")]));
r = await dcall("/covered", { url: QURL("1") }, DEV, DK);
check("the exam is still LOCKqz's for a computer about to lock", r.status === 200 && r.data.covered === true, JSON.stringify(r.data));
await dcall("/report", { event: "lock", quiz_id: OU + "-1" }, DEV, DK);
r = await dcall("/password", { url: QURL("1") }, DEV, DK);
check("a locked computer gets the password Brightspace still holds", r.status === 200 && r.data.password === pw1, JSON.stringify(r.data));
await api("/sync-result", { results: [{ ou: OU, qi: "1", status: "cleared" }] }, SK);
r = await dcall("/covered", { url: QURL("1") }, DEV, DK);
check("once the Sync took it out: not LOCKqz's (AI stays on, nothing locked)", r.status === 200 && r.data.covered === false && r.data.reason === "not_protected", JSON.stringify(r.data));

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
