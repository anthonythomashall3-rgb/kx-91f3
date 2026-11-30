// Sweep 44 (30 Nov 2026), server and dashboard. Real API on in-memory SQLite (schema.sql + every migration).
//   H1 an exam LOCKqz protected before Honorlock was set up on it (Honorlock writes into the exam's description and puts
//      its own password on it): the next Sync lets go of it, LOCKqz's password is never put back over Honorlock's
//   H2 the dashboard and the Sync panel list the same exams with the same switches: an exam the Sync read a tool in
//      (name or description) is "Uses <tool>" on both, out of the class switch on both; /bs names that tool
//   H3 /sync-state never hands one out; /protect refuses to switch one on
//   H4 a description that no longer names the tool: the exam is an ordinary one again (auto-protect takes it)
//   H5 a course with no such exam keeps its quiz-list fingerprint (bsq_hash) exactly as before this change
//   N1 the dashboard's class lists are sorted as people read them, with one collator made once
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare");
const tmp = mkdtempSync(join(tmpdir(), "lqz-s44-"));
const ROUTE = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8");
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${String(i).slice(0, 400)})` : "")); } };

let worldN = 0;
async function world(src = ROUTE) {
  const f = join(tmp, `route${++worldN}.mjs`); writeFileSync(f, src);
  const { onRequest } = await import(pathToFileURL(f).href);
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
  for (const m of readdirSync(CF).filter(x => /^migrate_\d+.*\.sql$/.test(x)).sort())
    for (const st of readFileSync(join(CF, m), "utf8").replace(/^\s*--.*$/gm, "").split(";")) { try { if (st.trim()) sqlite.exec(st); } catch {} }
  const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
    const o = { bind(...a) { args = a.map(x => x === undefined ? null : typeof x === "boolean" ? Number(x) : x); return o; },
      first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }), run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
    async batch(sts) { sqlite.exec("BEGIN"); try { for (const s of sts) s._run(); sqlite.exec("COMMIT"); } catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
  const env = { DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", LIVE_CACHE_MS: "0", PAID_CACHE_MS: "0" };
  let ip = 0;
  const api = async (path, body, headers = {}) => {
    const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.44." + worldN + "." + (++ip % 250), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { sqlite, api };
}

// ---- a verified, paid professor and his class (as in test_sweep42) ----
const OU = "88801";
const cl = [{ id: "1", name: "Prof", email: "prof@usc.edu", role: "Instructor" }, { id: "2", name: "Al", email: "al@usc.edu", role: "Student" }];
async function setUp(src) {
  const W = await world(src);
  await W.api("/signup", { email: "admin@usc.edu", password: "adminpass1" });
  const PROF = (await W.api("/signup", { email: "prof@usc.edu", password: "profpass12", name: "Prof" })).data.token;
  W.PT = { "X-LOCKqz-Teacher": PROF };
  W.sqlite.prepare("UPDATE teachers SET verified=1, active_until='2099-12-31' WHERE email='prof@usc.edu'").run();
  await W.api("/sync", { courses: [{ ou: OU, name: "FBE 441", role: "Instructor", classlist: cl, quizzes: [] }] }, { "X-LOCKqz-Teacher": "admin-key" });
  W.SK = { "X-LOCKqz-Sync": (await W.api("/synckey", undefined, W.PT)).data.key };
  W.held = qi => !!W.sqlite.prepare("SELECT 1 FROM quizzes WHERE ou=? AND qi=?").get(OU, qi);
  W.clearOf = qi => W.sqlite.prepare("SELECT password FROM pending_clear WHERE ou=? AND qi=?").get(OU, qi);
  W.sync = (qs, ou = OU) => W.api("/sync", { host: "brightspace.usc.edu", whoami: { id: "1", name: "Prof" }, courses: [{ ou, name: "FBE 441", role: "Instructor", classlist: cl, quizzes: qs }] }, W.SK);
  return W;
}
const Q = (qi, name, extra = {}) => ({ qi, name, active: true, start: "2099-01-01T10:00:00Z", end: "2099-01-01T12:00:00Z", due: null, has_password: false, lq_password: false, ...extra });
const W = await setUp();

console.log("H1 Honorlock set up on an exam LOCKqz already protects");
let base = [Q("1", "Midterm"), Q("2", "Final")];
let r = await W.sync(base);
const prot = (r.data.protect || []).map(x => String(x.qi)).sort();
check("both exams are protected by themselves", r.status === 200 && JSON.stringify(prot) === '["1","2"]', JSON.stringify(prot));
const pw2 = (r.data.protect || []).find(x => String(x.qi) === "2").password;
await W.api("/sync-result", { results: prot.map(qi => ({ ou: OU, qi, status: "set" })) }, W.SK);
base = base.map(q => ({ ...q, has_password: true, lq_password: true }));
r = await W.sync(base);
check("a Sync with nothing new keeps both", W.held("1") && W.held("2") && !(r.data.clear || []).length, JSON.stringify(r.data.clear));
// The professor links the exam in Honorlock: Honorlock puts its own password on it and writes into its description;
// the Sync (sync.js: toolOfQuiz) reads Honorlock there and sends tool: "Honorlock".
base = base.map(q => q.qi === "2" ? { ...q, has_password: true, lq_password: false, tool: "Honorlock" } : q);
r = await W.sync(base);
const c2 = (r.data.clear || []).find(x => String(x.qi) === "2");
check("the next Sync lets go of it: not handed out to protect (LOCKqz's password is never written over Honorlock's)", !(r.data.protect || []).some(x => String(x.qi) === "2") && !W.held("2"), JSON.stringify(r.data.protect));
check("LOCKqz's own password is what the Sync is to take off (only that one: Honorlock's stays)", c2 && c2.password === pw2 && W.clearOf("2")?.password === pw2, JSON.stringify(c2));
const SYNC = readFileSync(join(CF, "public", "sync.js"), "utf8");
check("sync.js takes a password off only when it is LOCKqz's (release: cur.Password is the one LOCKqz set, or LOCKqz's own kind)",
  /var mine = !!cur\.Password && \(cur\.Password === oldPw \|\| ours\(cur\.Password, qi\)\);/.test(SYNC) && /if \(mine\) \{/.test(SYNC));
await W.api("/sync-result", { results: [{ ou: OU, qi: "2", status: "cleared" }] }, W.SK);
r = await W.sync(base);
check("the Syncs after it leave it alone (not protected again, nothing to take off)", !W.held("2") && !(r.data.protect || []).some(x => String(x.qi) === "2") && !W.clearOf("2"));
check("the other exam is untouched", W.held("1") && (r.data.protect || []).some(x => String(x.qi) === "1"));
check("the exam's tool is kept with it (bs_quizzes.tool)", W.sqlite.prepare("SELECT tool FROM bs_quizzes WHERE ou=? AND qi='2'").get(OU)?.tool === "Honorlock");

console.log("H2 the dashboard and the Sync panel list the same exams");
base = [...base, Q("3", "Quiz 3 - Requires Respondus LockDown Browser"), Q("4", "Quiz 4 (own password)", { has_password: true }), Q("5", "Quiz 5")];
r = await W.sync(base);
await W.api("/sync-result", { results: (r.data.protect || []).map(x => ({ ou: OU, qi: String(x.qi), status: "set" })) }, W.SK);
base = base.map(q => (r.data.protect || []).some(x => String(x.qi) === q.qi) ? { ...q, has_password: true, lq_password: true } : q);
const bs = (await W.api("/bs", undefined, W.PT)).data, c = bs.courses.find(x => String(x.ou) === OU);
const qOf = qi => c.quizzes.find(q => String(q.qi) === qi);
check("/bs names the tool from the description as it does from the name", qOf("2").tool === "Honorlock" && qOf("3").tool === "Respondus LockDown Browser" && qOf("1").tool === null && qOf("4").tool === null,
  JSON.stringify(c.quizzes.map(q => [q.qi, q.tool])));
check("... and never calls a tool's password the professor's own", qOf("2").has_own_password === false);
const DASH = readFileSync(join(CF, "public", "dashboard.html"), "utf8");
const grab = (src, from, to) => src.slice(src.indexOf(from), src.indexOf(to, src.indexOf(from)));
const [toolOf, current] = new Function("ended", grab(DASH, "const toolOf =", "\nconst pend") + "\n; return [toolOf, current];")(() => false);
const dashList = current(c).map(q => String(q.qi)).sort();
// The Sync panel's own lines (sync.js): its tool for each exam as Brightspace shows it, then its list of switches.
const toolOfQuiz = new Function(grab(SYNC, "    var TOOLS = ", "    var for") .replace(/\n    for \(var n = 0[\s\S]*$/, "") + "; return toolOfQuiz;")();
const bsQuiz = q => ({ QuizId: q.qi, Name: q.name, Description: { Text: { Text: "", Html: q.qi === "2" ? "<p>This exam is proctored by Honorlock. Install the Honorlock Chrome extension.</p>" : "<p>Open notes.</p>" } } });
const panelQ = base.map(q => ({ qi: q.qi, end: q.end, due: q.due, tool: toolOfQuiz(bsQuiz(q)) }));
const openQ = new Function("GATED", "dt", "endedQ", grab(SYNC, "    var openQ = ", "\n") + "; return openQ;")({}, s => (s ? Date.parse(s) : null), () => false);
const panelList = openQ({ quizzes: panelQ }).map(q => String(q.qi)).sort();
check("the same exams with switches on both screens (the tool exams on neither)", JSON.stringify(dashList) === JSON.stringify(panelList) && !dashList.includes("2") && !dashList.includes("3"), `${JSON.stringify(dashList)} vs ${JSON.stringify(panelList)}`);
const cls = new Function("current", "now", "live", grab(DASH, "const isReady =", "\n// ---- router") + "; return classStats;")(current, () => Date.now(), () => false);
check("the class shows ON on the dashboard as on the Sync panel (every exam LOCKqz protects is protected)", cls(c).on === true, JSON.stringify(cls(c).cur.map(q => [q.qi, !!q.password])));

console.log("H3 /sync-state and /protect");
// LOCKqz still holds an exam whose description the last Sync read Honorlock in (it was switched on before): never handed out.
W.sqlite.prepare("INSERT INTO quizzes (quiz_id,title,password,created_at,qi,teacher_id,lock_id,ou) VALUES ('q6','Exam 6','LQ-CDEFGHJK','2026-11-30','6',(SELECT id FROM teachers WHERE email='prof@usc.edu'),?,?)").run(OU + "-6", OU);
W.sqlite.prepare("INSERT INTO bs_quizzes (ou,qi,name,bs_has_password,bs_password_is_ours,tool) VALUES (?,'6','Exam 6',1,0,'Honorlock')").run(OU);
W.sqlite.prepare("INSERT INTO quizzes (quiz_id,title,password,created_at,qi,teacher_id,lock_id,ou) VALUES ('q7','Exam 7','LQ-DEFGHJKL','2026-11-30','7',(SELECT id FROM teachers WHERE email='prof@usc.edu'),?,?)").run(OU + "-7", OU);
W.sqlite.prepare("INSERT INTO bs_quizzes (ou,qi,name,bs_has_password,bs_password_is_ours) VALUES (?,'7','Exam 7',0,0)").run(OU);
r = await W.api("/sync-state", { host: "brightspace.usc.edu" }, W.SK);
const qs = (r.data.protect || []).map(x => String(x.qi));
check("/sync-state hands out the ordinary exam waiting for its password, never the Honorlock one", r.status === 200 && qs.includes("7") && !qs.includes("6"), JSON.stringify(qs));
r = await W.api("/protect", { ou: OU, qi: "2", on: true }, W.PT);
check("switching the Honorlock exam on is refused, naming the tool", r.status === 409 && r.data.tool === "Honorlock" && /LOCKqz stays off/.test(r.data.error) && !W.held("2"), JSON.stringify(r.data));
r = await W.api("/protect", { ou: OU, qi: "2", on: false }, W.PT);
check("switching it off still works", r.status === 200 && r.data.on === false);

console.log("H4 the tool is gone from the exam");
base = base.map(q => q.qi === "2" ? { ...q, has_password: false, lq_password: false, tool: undefined } : q);
r = await W.sync(base);
check("its tool is forgotten", W.sqlite.prepare("SELECT tool FROM bs_quizzes WHERE ou=? AND qi='2'").get(OU)?.tool == null);
check("and it is an ordinary exam again: the professor's switch decides (he switched it off above)", !W.held("2") && (await W.api("/protect", { ou: OU, qi: "2", on: true }, W.PT)).status === 200 && W.held("2"));

console.log("H5 a course with no tool exam keeps its quiz-list fingerprint");
// The fingerprint as it was before sweep 44: the same API with the exam's tool left out of the quiz list it hashes.
const OLD = ROUTE.replace(", overMinOf(q, ACCOM), ...(qt ? [qt] : [])]);", ", overMinOf(q, ACCOM)]);");
check("(the fingerprint line is where this test expects it)", OLD !== ROUTE);
const W0 = await setUp(OLD), W1 = await setUp();
const plain = [Q("11", "Midterm"), Q("12", "Final", { has_password: true }), Q("13", "Quiz", { has_password: true, lq_password: true })];
await W0.sync(plain); await W1.sync(plain);
const hashOf = X => X.sqlite.prepare("SELECT hash FROM bsq_hash WHERE ou=?").get(OU)?.hash;
check("the same fingerprint as before this change (no course is read and rewritten in full once)", !!hashOf(W0) && hashOf(W0) === hashOf(W1), `${hashOf(W0)} vs ${hashOf(W1)}`);
await W1.sync([...plain, Q("14", "Unit test", { has_password: true, tool: "Honorlock" })]);
await W0.sync([...plain, Q("14", "Unit test", { has_password: true, tool: "Honorlock" })]);
check("a course with one has its own (so a tool written into a description alone is never missed)", hashOf(W0) !== hashOf(W1));

console.log("N1 class lists sorted as people read them, with one collator made once");
check("no comparison builds its own collator (localeCompare with a locale or options) anywhere in the API", !/localeCompare\([^)]*,\s*["'`]/.test(ROUTE) && /new Intl\.Collator\("en", \{ numeric: true, sensitivity: "base" \}\)/.test(ROUTE));
const nameCmp = new Function(grab(ROUTE, "let nameColl = null;", "\n// Rate-limit") + "; return nameCmp;")();
const names = ["Zhang, Wei", "de la Cruz, Ana", "Student 10", "Student 2", "Davis, Al", "Émile Zola", "emile adams", "O'Brien, Pat", "", null, "Øster, Ida", "álvarez, Ana", "Student 1", "student 1"];
const ref = names.slice().sort((a, b) => String(a || "").localeCompare(String(b || ""), "en", { numeric: true, sensitivity: "base" }));
const got = names.slice().sort(nameCmp);
check("the same order as before, accents, capitals and numbers included", JSON.stringify(ref) === JSON.stringify(got), `${JSON.stringify(got)} vs ${JSON.stringify(ref)}`);
const big = Array.from({ length: 1500 }, (_, i) => ["Nguyen", "de la Cruz", "Zhang", "Émile", "O'Brien", "Smith-Jones"][i % 6] + ", Student " + ((i * 7919) % 1500));
const t0 = process.cpuUsage(); big.slice().sort(nameCmp); const ms = (process.cpuUsage(t0).user) / 1000;
check("1,500 students sort in well under the free plan's per-request script time", ms < 40, ms.toFixed(1) + " ms");

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
