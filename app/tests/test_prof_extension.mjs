// The LOCKqz professor extension, end to end in a REAL Chromium with the built extension loaded
// (app/extension-prof/dist/lockqz-prof-chromium.zip, unzipped): real dashboard, real sync.js (the
// extension's own copy), the REAL LOCKqz API on an in-memory database, a simulated Brightspace API.
//   E1 the dashboard sees the extension and hands it the Sync key; the extension syncs by itself in a
//      background tab and closes it; the dashboard fills in (no bookmark, no click)
//   E2 the connect page says "Connected automatically" (no bookmark steps)
//   E3 Sync now goes through the extension ("Synced just now.")
//   E4 browsing Brightspace again within 15 min: no extra sync
//   E5 an exam within the hour: the extension opens its own pinned Brightspace tab and the gate starts there
//   E6 a quiet background panel never gates; exam over -> the extension closes its exam tab
//   E7 the packaged sync.js / lq.js are the site's own (no drift)
//   E8 another school's Brightspace: the professor connects its address in the popup; the extension syncs there
//   E9 an exam's switch on the class page goes into Brightspace in seconds through the extension (the Sync's quick
//      first step, before its full read): "Saving…", then the new state; never "Waiting for Brightspace"
//   E10 Brightspace's quiz pages show how to make an exam with LOCKqz (open, then a small button once closed;
//      "This exam is protected" on a protected exam's page; never on other pages); the popup opens the steps
// Original header of the test this one is built from:
// The dashboard's "Sync now" button, end to end in a REAL Chromium: the real dashboard page and the real
// sync.js, served at their real addresses (prof.lockqz.pages.dev, brightspace.usc.edu) by request
// interception, the REAL LOCKqz API on an in-memory database, and a simulated Brightspace API.
//   S1 no Brightspace tab yet -> the button opens Brightspace in a new tab and says to click the bookmark once
//   S2 the bookmark is clicked there -> it syncs and the dashboard fills in by itself
//   S3 the button now syncs through that tab (no bookmark click), and the dashboard says "Synced just now."
//   S4 after the dashboard is reloaded, the button still finds the Brightspace tab and syncs
//   S5 a professor change on the dashboard is sent to Brightspace by the button (quiz password removed)
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("RESULT: 0 passed, 0 failed (skipped: no playwright)"); process.exit(0); }

const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare");
const tmp = mkdtempSync(join(tmpdir(), "lqz-syncnow-"));
writeFileSync(join(tmp, "route.mjs"), readFileSync(join(CF, "functions", "api", "[[route]].js")));
const { onRequest } = await import(pathToFileURL(join(tmp, "route.mjs")).href);
const DASH_HTML = readFileSync(join(CF, "public", "dashboard.html"));
const SYNC_JS = readFileSync(join(CF, "public", "sync.js"));

let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${i})` : "")); } };

// ---- LOCKqz API ----
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
  const o = { bind(...a) { args = a.map(x => x === undefined ? null : typeof x === "boolean" ? Number(x) : x); return o; },
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }),
    run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { for (const s of sts) s._run(); } };
const env = { DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", LIVE_CACHE_MS: "0", REQUIRE_GATE: "1" };
const API = "https://lockqz.pages.dev/api";
const lqCalls = [];
async function api(path, body, headers = {}) {
  const res = await onRequest({ request: new Request(API + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env });
  return { status: res.status, data: await res.json().catch(() => null) };
}

// ---- simulated Brightspace ----
const OU = 98765;
const quiz = (qi, name) => ({ QuizId: qi, Name: name, IsActive: true, StartDate: null, EndDate: "2099-01-01T00:00:00.000Z", DueDate: null, Password: null,
  AllowOnlyUsersWithSpecialAccess: false, RestrictIPAddressRange: null, AttemptsAllowed: { IsUnlimited: false, NumberOfAttemptsAllowed: 1 },
  Instructions: { Text: { Text: "", Html: "" }, IsDisplayed: false }, Description: { Text: { Text: "", Html: "" }, IsDisplayed: false },
  Header: { Text: { Text: "", Html: "" }, IsDisplayed: false }, Footer: { Text: { Text: "", Html: "" }, IsDisplayed: false } });
const BS = { quizzes: [quiz(111, "Midterm")] };
const classlist = [
  { Identifier: "4000", DisplayName: "Prof", Email: "prof@usc.edu", ClasslistRoleDisplayName: "Instructor" },
  { Identifier: "4001", DisplayName: "Al", Email: "al@usc.edu", ClasslistRoleDisplayName: "Student" },
];
const J = (o, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(o) });
let brightspace = function (u, method, body) {
  const p = u.pathname;
  if (p === "/d2l/api/versions/") return J([{ ProductCode: "le", LatestVersion: "1.100" }, { ProductCode: "lp", LatestVersion: "1.64" }]);
  if (p.endsWith("/users/whoami")) return J({ Identifier: "4000", FirstName: "Prof", LastName: "" });
  if (p.includes("/enrollments/myenrollments/")) return J({ Items: [{ OrgUnit: { Id: OU, Name: "ECON 203", Code: "ECON-203" }, Access: { IsActive: true, ClasslistRoleName: "Instructor" } }], PagingInfo: { HasMoreItems: false } });
  if (p.endsWith(`/${OU}/classlist/paged/`)) return J({ Objects: classlist, Next: null });
  if (p.endsWith(`/${OU}/quizzes/`)) return J({ Objects: BS.quizzes, Next: null });
  if (p === "/d2l/lp/auth/xsrf-tokens") return J({ referrerToken: "x" });
  const one = p.match(/\/quizzes\/(\d+)$/);
  if (one) {
    const q = BS.quizzes.find(x => String(x.QuizId) === one[1]); if (!q) return J({}, 404);
    if (method === "PUT") { Object.assign(q, JSON.parse(body)); return J({}); }
    return J(q);
  }
  if (/\/specialaccess\/$/.test(p)) return J({ Objects: [], Next: null });
  return J({ error: "no mock for " + p }, 404);
}

// ---- accounts: admin + a verified, paid professor; the course is on a trusted (admin-synced) roster ----
await api("/signup", { email: "admin@usc.edu", password: "adminpass1" });
const PROF = (await api("/signup", { email: "prof@usc.edu", password: "profpass1", name: "Prof" })).data.token;
sqlite.prepare("UPDATE teachers SET verified=1, active_until='2099-12-31' WHERE email='prof@usc.edu'").run();
await api("/sync", { courses: [{ ou: String(OU), name: "ECON 203", role: "Instructor", classlist: classlist.map(c => ({ id: c.Identifier, name: c.DisplayName, email: c.Email, role: c.ClasslistRoleDisplayName })), quizzes: [] }] }, { "X-LOCKqz-Teacher": "admin-key" });


// Special access (the gate admits locked students this way): kept per user, like Brightspace.
const SA = {};
const bs0 = brightspace;
brightspace = (u, method, body) => {
  const m = u.pathname.match(/\/quizzes\/(\d+)\/specialaccess\/(\d+)?$/);
  if (m && m[2]) { if (method === "DELETE") { delete SA[m[2]]; return J({}); } if (method === "PUT" || method === "POST") { SA[m[2]] = JSON.parse(body || "{}"); return J(SA[m[2]]); } return SA[m[2]] ? J(SA[m[2]]) : J({}, 404); }
  if (m) return J({ Objects: Object.entries(SA).map(([UserId, v]) => ({ UserId: Number(UserId), SpecialAccess: v })), Next: null });
  return bs0(u, method, body);
};
// The exam starts in 5 days (an undated protected quiz is gated at any time, so the extension would keep
// its exam tab open from the start: that is E5's case, not E1's).
BS.quizzes[0].StartDate = new Date(Date.now() + 5 * 86400e3).toISOString();
// ---- the extension, unzipped ----
const ZIP = join(HERE, "..", "extension-prof", "dist", "lockqz-prof-chromium.zip");
check("E7 the Chromium package exists", existsSync(ZIP));
const EXTDIR = join(tmp, "ext"); execFileSync("unzip", ["-q", ZIP, "-d", EXTDIR]);
check("E7 packaged sync.js is the site's own", readFileSync(join(EXTDIR, "sync.js")).equals(SYNC_JS));
check("E7 packaged lq.js is the site's own", readFileSync(join(EXTDIR, "lq.js")).equals(readFileSync(join(CF, "public", "lq.js"))));
const man = JSON.parse(readFileSync(join(EXTDIR, "manifest.json"), "utf8"));
check("E8 package asks for other addresses only when the professor connects one", JSON.stringify(man.optional_host_permissions) === '["https://*/*"]' && man.permissions.includes("scripting") && !man.host_permissions.some(h => /\*\/\*$/.test(h.replace("https://", "")) && h.startsWith("https://*")));
// A test browser cannot answer the "allow this address" question, so the second school's address is allowed
// up front here (the popup then gets "yes" without the question, as it does for a professor who said yes).
const SCHOOL = "learn.stateu.edu";
writeFileSync(join(EXTDIR, "manifest.json"), JSON.stringify({ ...man, host_permissions: [...man.host_permissions, `https://${SCHOOL}/*`, "https://www.example.org/*"] }));
check("E7 Chromium manifest: service worker only, no Firefox keys", man.background.service_worker === "background.js" && !man.background.scripts && !man.browser_specific_settings);

// ---- the browser ----
// The extension opens its own Brightspace tabs, which request interception can miss, so the real
// addresses are served by a local HTTPS server instead (Chromium resolves both hosts to it).
const { createServer } = await import("node:https");
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=lqz", "-days", "1", "-keyout", join(tmp, "k.pem"), "-out", join(tmp, "c.pem")], { stdio: "ignore" });
const LQ_JS = readFileSync(join(CF, "public", "lq.js"));
const server = createServer({ key: readFileSync(join(tmp, "k.pem")), cert: readFileSync(join(tmp, "c.pem")) }, async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks), host = String(req.headers.host || "").split(":")[0], u = new URL("https://" + host + req.url);
  const send = (status, type, b, headers = {}) => { res.writeHead(status, { "Content-Type": type, ...headers }); res.end(b); };
  try {
    if ((host === "lockqz.pages.dev" || host === "lockqz.com") && u.pathname.startsWith("/api/")) {
      if (req.method !== "OPTIONS") lqCalls.push(u.pathname.slice(4));   // a CORS preflight is not a call (newer Chromium repeats it)
      const h = { ...req.headers }; delete h["content-length"]; delete h.host;
      const r = await onRequest({ request: new Request(u.href.replace("://lockqz.com/", "://lockqz.pages.dev/"), { method: req.method, headers: h, body: ["GET", "HEAD", "OPTIONS"].includes(req.method) ? undefined : body }), env });
      const hs = Object.fromEntries(r.headers); return send(r.status, hs["content-type"] || "application/json", Buffer.from(await r.arrayBuffer()), hs);
    }
    if ((host === "prof.lockqz.pages.dev" || host === "professor.lockqz.com") && (u.pathname === "/dashboard" || u.pathname === "/")) return send(200, "text/html", DASH_HTML);
    if ((host === "prof.lockqz.pages.dev" || host === "professor.lockqz.com") && u.pathname === "/lq.js") return send(200, "application/javascript", LQ_JS);
    if ((host === "brightspace.usc.edu" || host === SCHOOL) && (u.pathname.startsWith("/d2l/api/") || u.pathname === "/d2l/lp/auth/xsrf-tokens")) {
      if (host === SCHOOL) schoolCalls.push(u.pathname);
      if (BS.slow && /\/(classlist\/paged|quizzes)\/$/.test(u.pathname)) await new Promise(r => setTimeout(r, BS.slow));   // a slow full read
      const r = brightspace(u, req.method, body.toString()); return send(r.status, r.contentType, r.body, host === SCHOOL ? { "Access-Control-Allow-Origin": "*" } : {});
    }
    if (host === "brightspace.usc.edu" || host === SCHOOL) return send(200, "text/html", "<!doctype html><title>Homepage - Brightspace</title><h1>Brightspace</h1>");
    if (host === "www.example.org") return send(200, "text/html", "<!doctype html><title>Not a Brightspace</title>");
    return send(204, "text/plain", "");
  } catch (e) { console.log("server error", u.href, e.message); return send(500, "text/plain", String(e)); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const PORT = server.address().port, schoolCalls = [];
const context = await chromium.launchPersistentContext(join(tmp, "profile"), { channel: "chromium", headless: true, ignoreHTTPSErrors: true,
  args: [`--disable-extensions-except=${EXTDIR}`, `--load-extension=${EXTDIR}`, "--ignore-certificate-errors", "--no-proxy-server",
    `--host-resolver-rules=MAP brightspace.usc.edu 127.0.0.1:${PORT}, MAP prof.lockqz.pages.dev 127.0.0.1:${PORT}, MAP lockqz.pages.dev 127.0.0.1:${PORT}, MAP professor.lockqz.com 127.0.0.1:${PORT}, MAP lockqz.com 127.0.0.1:${PORT}, MAP ${SCHOOL} 127.0.0.1:${PORT}, MAP www.example.org 127.0.0.1:${PORT}, MAP * ~NOTFOUND`] });
await context.addInitScript(t => { if (location.host === "prof.lockqz.pages.dev" || location.host === "professor.lockqz.com") { localStorage.setItem("lockqz_token", t); localStorage.setItem("lockqz_tour_prof@usc.edu", "1"); localStorage.setItem("lockqz_welcome_prof@usc.edu", "1"); } }, PROF);
let sw = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker", { timeout: 15000 });
const syncs = () => lqCalls.filter(c => c === "/sync").length;
const waitFor = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 250)); } return false; };
const bsTabs = () => context.pages().filter(p => { try { return new URL(p.url()).host === "brightspace.usc.edu"; } catch { return false; } });
const store = k => sw.evaluate(k => chrome.storage.local.get(k), k);
// The first install opens the dashboard by itself (that is how the key gets handed over). It opened before
// this test's sign-in was set up, so it shows the sign-in page: close it and open the dashboard signed in.
check("first install opened the LOCKqz dashboard (professor.lockqz.com)", await waitFor(() => context.pages().some(p => p.url().startsWith("https://professor.lockqz.com/")), 15000));
for (const p of context.pages()) if (p.url().startsWith("https://professor.lockqz.com/")) await p.close();
const dash = await context.newPage();
await dash.goto("https://professor.lockqz.com/dashboard");
const errors = []; dash.on("pageerror", e => errors.push(e.message));
const status = () => dash.evaluate(() => [...document.querySelectorAll(".syncst")].map(e => e.textContent).join(" | "));

console.log("E1 the extension takes the key and syncs by itself");
check("the dashboard knows the extension is installed", await waitFor(() => dash.evaluate(() => !!document.documentElement.dataset.lqzExt)));
check("the extension stored the professor's Sync key", await waitFor(async () => /^lqs_[0-9a-f]{40}$/.test((await store("key")).key || "")));
check("a sync ran with no bookmark and no click", await waitFor(() => syncs() >= 1), lqCalls.join(","));
check("the quiz got its LOCKqz password in Brightspace", await waitFor(() => /^LQ-/.test(BS.quizzes[0].Password || "")), BS.quizzes[0].Password);
check("the background Brightspace tab closed itself", await waitFor(() => bsTabs().length === 0), bsTabs().length);
check("the dashboard filled in by itself", await waitFor(async () => /ECON 203/.test(await dash.textContent("body"))));

console.log("E2 connect page");
await dash.evaluate(() => { location.hash = "connect"; });
check("'Connected.', the exam-day rule, no bookmark steps", await waitFor(async () => { const t = await dash.innerText("body"); return /Connected\./.test(t) && /On exam day, keep Chrome open and signed in to Brightspace until the exam ends\./.test(t) && !/bookmark/i.test(t); }));

console.log("E3 Sync now through the extension");
const b3 = syncs();
await dash.click("button:has-text('Sync now')");
check("a sync ran", await waitFor(() => syncs() === b3 + 1), lqCalls.join(","));
check("'Synced just now.'", await waitFor(async () => /Synced just now\./.test(await status())), await status());
check("no Brightspace tab left open", await waitFor(() => bsTabs().length === 0), bsTabs().length);

console.log("E4 browsing Brightspace within 15 min");
const bsPage = await context.newPage(); await bsPage.goto("https://brightspace.usc.edu/d2l/home");
await bsPage.waitForTimeout(3000);
check("no extra sync (15-min rule)", syncs() === b3 + 1, lqCalls.join(","));
await sw.evaluate(() => chrome.storage.local.set({ lastRun: 0 }));
const b4 = syncs(); await bsPage.reload(); await bsPage.waitForTimeout(3000);
check("after 15 min: a quiet re-check with an unchanged Brightspace sends LOCKqz nothing", syncs() === b4, lqCalls.join(","));
check("its panel is hidden", await bsPage.evaluate(() => { const b = document.getElementById("lqz-sync"); return !b || b.style.display === "none"; }));
await bsPage.close();

console.log("E4b quiz pages do not wait 15 minutes");
{
  const later = new Date(Date.now() + 5 * 86400e3).toISOString();
  const prot = qi => !!sqlite.prepare("SELECT 1 AS x FROM quizzes WHERE ou=? AND qi=?").get(String(OU), String(qi));
  const pwIn = qi => { const q = BS.quizzes.find(x => x.QuizId === qi); return !!(q && /^LQ-/.test(String(q.Password || ""))); };
  await new Promise(r => setTimeout(r, 5500));
  // The professor makes an exam and lands on the quiz list: seconds after the last sync.
  BS.quizzes.push(Object.assign(quiz(778, "New Exam"), { StartDate: later }));
  const q0 = syncs(), qPage = await context.newPage();
  await qPage.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/quizzes_manage.d2l?ou=" + OU);
  check("opening the quiz list: the exam made a moment ago is synced at once", await waitFor(() => syncs() > q0 && prot(778), 20000), lqCalls.slice(-6).join(","));
  check("and LOCKqz's password is on it in Brightspace", await waitFor(() => pwIn(778), 15000));
  check("nothing is shown on the page", await qPage.evaluate(() => { const b = document.getElementById("lqz-sync"); return !b || b.style.display === "none"; }));
  // Still on a quiz page: another exam is saved there (Save pressed, the page stays).
  await qPage.waitForTimeout(6000);
  BS.quizzes.push(Object.assign(quiz(779, "Second Exam"), { StartDate: later }));
  const q1 = syncs();
  await qPage.evaluate(() => { const b = document.createElement("button"); b.textContent = "Save and Close"; b.addEventListener("click", e => e.preventDefault()); document.body.appendChild(b); b.click(); });
  check("Save pressed on a quiz page: synced within seconds, password set", await waitFor(() => syncs() > q1 && prot(779) && pwIn(779), 25000), lqCalls.slice(-6).join(","));
  check("still nothing shown on the page", await qPage.evaluate(() => { const b = document.getElementById("lqz-sync"); return !b || b.style.display === "none"; }));
  const q2 = syncs(); await qPage.waitForTimeout(17000);
  check("the second look after a Save sends LOCKqz nothing when Brightspace is unchanged", syncs() === q2, lqCalls.slice(-6).join(","));
  // An ordinary Brightspace page keeps the 15-minute rule.
  const q3 = syncs(); BS.quizzes.push(Object.assign(quiz(780, "Third Exam"), { StartDate: later }));
  await qPage.goto("https://brightspace.usc.edu/d2l/home"); await qPage.waitForTimeout(4000);
  check("an ordinary page still waits (15-min rule)", syncs() === q3 && !prot(780));
  BS.quizzes.pop();
  await qPage.close();
}

console.log("E4c exams with the professor's own password: protected by themselves, their password saved first; one switched off is offered back on the quiz page");
{
  const later = new Date(Date.now() + 5 * 86400e3).toISOString();
  const prot = qi => !!sqlite.prepare("SELECT 1 AS x FROM quizzes WHERE ou=? AND qi=?").get(String(OU), String(qi));
  const pwOf = qi => String((BS.quizzes.find(x => x.QuizId === qi) || {}).Password || "");
  const origOf = qi => JSON.stringify(sqlite.prepare("SELECT orig FROM bs_quizzes WHERE ou=? AND qi=?").get(String(OU), String(qi)) || {});
  BS.quizzes.push(Object.assign(quiz(781, "Own Password Exam"), { StartDate: later, Password: "prof-own-1" }));
  BS.quizzes.push(Object.assign(quiz(782, "Kept As Is"), { StartDate: later, Password: "prof-own-2" }));
  await new Promise(r => setTimeout(r, 5500));
  const oPage = await context.newPage();
  await oPage.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/quizzes_manage.d2l?ou=" + OU);
  const box = () => oPage.evaluate(() => { const b = document.getElementById("lqz-own"); return b ? b.textContent : ""; });
  check("both are protected by themselves: LOCKqz's password is in Brightspace", await waitFor(() => prot(781) && prot(782) && /^LQ-/.test(pwOf(781)) && /^LQ-/.test(pwOf(782)), 30000), pwOf(781) + " " + pwOf(782) + " " + lqCalls.slice(-6).join(","));
  check("... each professor's password saved first (it comes back when LOCKqz is switched off)", origOf(781).includes("prof-own-1") && origOf(782).includes("prof-own-2"), origOf(781) + origOf(782));
  check("... and no notice: nothing is left for the professor to do", (await box()) === "", await box());
  // The professor switches one exam off: his password comes back, and the quiz page offers LOCKqz again.
  const offR = await api("/protect", { ou: String(OU), qi: "782", on: false }, { "X-LOCKqz-Teacher": PROF });
  check("the professor switches one exam off", offR.status === 200 && offR.data && offR.data.on === false, JSON.stringify(offR));
  // What the dashboard's own switch does: a Sync takes the change to Brightspace (asked again if one was already running).
  let back = false;
  for (let i = 0; i < 6 && !back; i++) {
    await dash.click("button:has-text('Sync now')").catch(() => {});
    back = await waitFor(() => pwOf(782) === "prof-own-2" && !prot(782), 8000);
  }
  check("switched off: the professor's own password is back in Brightspace", back, pwOf(782));
  await oPage.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/modify/quizzes_manage_edit.d2l?ou=" + OU + "&qi=782");
  check("on that exam's own page the notice offers LOCKqz again, one button", await waitFor(async () => /Kept As Is has its own password/.test(await box()), 20000) && await oPage.evaluate(() => !!document.getElementById("lqz-own-yes") && !!document.getElementById("lqz-own-no")), await box());
  check("the next Sync does not quietly put LOCKqz back on an exam the professor switched off", !prot(782) && pwOf(782) === "prof-own-2");
  const s0 = syncs();
  await oPage.click("#lqz-own-yes");
  check("Protect with LOCKqz: LOCKqz takes it on again and its password is in Brightspace", await waitFor(() => prot(782) && /^LQ-/.test(pwOf(782)), 25000), pwOf(782) + " " + lqCalls.slice(-6).join(","));
  check("the page says Protected", await waitFor(async () => /Protected\./.test(await box()), 15000), await box());
  check("the professor's password is still the one saved", origOf(782).includes("prof-own-2"), origOf(782));
  check("one sync did it", syncs() === s0 + 1, lqCalls.slice(-8).join(","));
  await oPage.close();
}

console.log("E5 an exam within the hour");
BS.quizzes[0].StartDate = new Date(Date.now() + 30 * 60000).toISOString();
BS.quizzes[0].EndDate = new Date(Date.now() + 90 * 60000).toISOString();
const b5 = syncs();
await dash.click("button:has-text('Sync now')");
check("synced the new dates", await waitFor(() => syncs() >= b5 + 1));
if (syncs() < b5 + 1) console.log("DBG5", syncs(), b5, lqCalls.slice(-8).join(","), await status(), JSON.stringify(await store(null)), context.pages().map(p => p.url()));
check("the extension knows the exam's time", await waitFor(async () => ((await store("schedule")).schedule || []).some(q => q.qi === "111" && q.start)));
await sw.evaluate(() => serial(tick));
check("its own pinned Brightspace tab opened", await waitFor(async () => { const g = (await store("gateTab")).gateTab; return g != null && bsTabs().length === 1; }));
const gatedRow = () => sqlite.prepare("SELECT gated FROM quizzes WHERE qi='111'").get();
check("the gate started in that tab", await waitFor(() => Number(gatedRow()?.gated) === 1, 30000), JSON.stringify(gatedRow()));
if (Number(gatedRow()?.gated) !== 1) for (const p of bsTabs()) console.log("GATETAB", p.url(), await p.evaluate(() => { const b = document.getElementById("lqz-sync"); return b ? [b.style.display, [...b.querySelectorAll("[data-gst],[data-gate]")].map(x => x.outerHTML).join(" ")] : "no panel"; }), JSON.stringify(await store(["schedule","autoGate","gateTab"])));
check("the exam tab reports its gate", await waitFor(async () => Number((await store("gates")).gates) > 0, 40000));

console.log("E6 exam over: the extension closes its exam tab once the gate has stopped");
await sw.evaluate(() => chrome.storage.local.set({ schedule: [], gates: 0, gateSeen: 0 }));
await sw.evaluate(() => serial(tick));
check("exam tab closed", await waitFor(() => bsTabs().length === 0), bsTabs().length);
check("no page errors on the dashboard", errors.length === 0, errors.join(" | "));

console.log("E9 an exam's switch goes into Brightspace in seconds through the extension");
{
  // No exam near (E5's exam moved out): no exam tab.
  BS.quizzes[0].StartDate = new Date(Date.now() + 5 * 86400e3).toISOString(); BS.quizzes[0].EndDate = new Date(Date.now() + 6 * 86400e3).toISOString();
  const q2 = quiz(222, "Final"); q2.StartDate = new Date(Date.now() + 5 * 86400e3).toISOString(); q2.EndDate = new Date(Date.now() + 6 * 86400e3).toISOString(); BS.quizzes.push(q2);
  const b9 = syncs();
  await dash.evaluate(() => { location.hash = ""; }); await dash.click("button:has-text('Sync now')");
  check("a new exam is protected by itself at the Sync", await waitFor(() => syncs() >= b9 + 1 && /^LQ-/.test(q2.Password || ""), 30000), q2.Password);
  await sw.evaluate(() => serial(tick));
  check("its Sync tab closed (no exam tab either)", await waitFor(() => bsTabs().length === 0), bsTabs().length);
  await dash.evaluate(() => { location.hash = "class/98765"; });
  const lab = () => dash.evaluate(() => { const b = document.querySelector('b.st[data-st="98765|222"]'); return b ? b.textContent : ""; });
  check("its switch says Protected", await waitFor(async () => (await lab()) === "Protected", 15000), await lab());
  await dash.evaluate(() => { window.__seen = 0; new MutationObserver(() => { if (/Waiting for Brightspace/.test(document.body.innerText)) window.__seen++; }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
  for (const [on, want] of [[false, "Not protected"], [true, "Protected"]]) {
    await waitFor(() => bsTabs().length === 0);
    BS.slow = 5000; const s0 = syncs(), c0 = lqCalls.length;
    await dash.click('button.sw[data-qi="222"]');
    check(`switched ${on ? "on" : "off"}: Saving… at once`, await waitFor(async () => (await lab()) === "Saving…", 3000), await lab());
    check(`then '${want}' within seconds, before the full Sync's upload`, await waitFor(async () => (await lab()) === want, 15000) && syncs() === s0, `${await lab()} full syncs: ${syncs() - s0}`);
    check("Brightspace matches", on ? /^LQ-/.test(q2.Password || "") : !q2.Password, q2.Password);
    check("the quick step asked LOCKqz only for what Brightspace does not have", lqCalls.slice(c0).includes("/sync-state"), lqCalls.slice(c0).join(","));
    check("the full Sync follows and its tab closes", await waitFor(() => syncs() === s0 + 1, 40000) && await waitFor(() => bsTabs().length === 0, 15000), `${syncs() - s0} ${bsTabs().length}`);
    BS.slow = 0;
    check(`still '${want}' after it`, (await lab()) === want, await lab());
  }
  check("never 'Waiting for Brightspace'", (await dash.evaluate(() => window.__seen)) === 0);
  BS.quizzes.splice(BS.quizzes.indexOf(q2), 1);
  await dash.evaluate(() => { location.hash = ""; });
}
check("no page errors on the dashboard", errors.length === 0, errors.join(" | "));

console.log("E8 another school's Brightspace");
env.BS_HOSTS = "brightspace.usc.edu,usc.brightspace.com," + SCHOOL;
BS.quizzes[0].StartDate = new Date(Date.now() + 5 * 86400e3).toISOString(); BS.quizzes[0].EndDate = new Date(Date.now() + 6 * 86400e3).toISOString();   // no exam near: no exam tab
const extId = new URL(sw.url()).host;
const pop = await context.newPage(); await pop.goto(`chrome-extension://${extId}/popup.html`);
check("the popup shows USC's Brightspace to start with", await waitFor(async () => (await pop.textContent("#schname")) === "USC"));
await pop.evaluate(() => { document.getElementById("sch").open = true; });
await pop.fill("#schin", "www.example.org"); await pop.click("#schgo");
check("an address that is not a Brightspace is refused", await waitFor(async () => /not a Brightspace/.test(await pop.textContent("#schmsg"))), await pop.textContent("#schmsg"));
check("and nothing changed", (await store("school")).school == null && (await pop.textContent("#schname")) === "USC");
const b8 = syncs(), sc8 = schoolCalls.length;
await pop.fill("#schin", `https://${SCHOOL}/d2l/home`); await pop.click("#schgo");
check("the school's address connects", await waitFor(async () => /^Connected\./.test(await pop.textContent("#schmsg"))), await pop.textContent("#schmsg"));
check("the popup names the school", (await pop.textContent("#schname")) === SCHOOL);
check("the extension remembers it", (await store("school")).school === "https://" + SCHOOL);
check("its pages get the LOCKqz script", await sw.evaluate(async () => { const r = await chrome.scripting.getRegisteredContentScripts({ ids: ["lqz-school"] }); return r.length === 1 && r[0].matches[0]; }) === `https://${SCHOOL}/d2l/*`);
check("a sync ran at the school's Brightspace by itself", await waitFor(() => syncs() >= b8 + 1 && schoolCalls.length > sc8 + 1), lqCalls.slice(-5).join(",") + " " + schoolCalls.length);
const schoolTabs = () => context.pages().filter(p => { try { return new URL(p.url()).host === SCHOOL; } catch { return false; } });
check("its background tab closed itself", await waitFor(() => schoolTabs().length === 0), schoolTabs().length);
check("no USC tab was opened for it", bsTabs().length === 0, bsTabs().length);
await sw.evaluate(() => schoolScript());
check("asking again keeps one script (browser start, update)", await sw.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).length) === 1);
await pop.fill("#schin", "brightspace.usc.edu"); await pop.click("#schgo");
check("back to USC", await waitFor(async () => (await pop.textContent("#schname")) === "USC" && (await store("school")).school == null));
check("the school's script is gone", await waitFor(async () => await sw.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).length) === 0));
check("a web page cannot set the school", await dash.evaluate(() => new Promise(r => { try { chrome.runtime.sendMessage({ t: "school", school: "https://evil.example" }, () => r(true)); } catch { r(true); } setTimeout(() => r(true), 500); })) && (await store("school")).school == null);
await pop.close();

console.log("E10 Brightspace's quiz pages show how to make an exam with LOCKqz; the popup opens the dashboard's steps");
{
  await sw.evaluate(() => chrome.storage.local.remove("howto"));
  if (!((await store("schedule")).schedule || []).some(q => String(q.qi) === "111")) { await dash.click("button:has-text('Sync now')").catch(() => {}); await waitFor(async () => ((await store("schedule")).schedule || []).some(q => String(q.qi) === "111"), 40000); }
  const hp = await context.newPage();
  const helpTxt = () => hp.evaluate(() => { const h = document.getElementById("lqz-help"); return h ? h.innerText.replace(/\s+/g, " ").trim() : ""; });
  await hp.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/quizzes_manage.d2l?ou=" + OU);
  check("the quiz list shows the steps, open", await waitFor(async () => /Each exam/.test(await helpTxt()), 15000), await helpTxt());
  let t = await helpTxt();
  check("... make the quiz as usual, click Save; LOCKqz protects it within a minute; no password", /Make the quiz as usual\. Click Save\. LOCKqz protects it within a minute\. No password needed\./.test(t), t);
  check("... what students can use and switching an exam off are on the dashboard", /Optional, on your dashboard: choose what students can use, or switch an exam off to allow AI\./.test(t), t);
  check("... exam day under the gate (this test runs with it on): keep this browser open", /Exam day: keep this browser open on Brightspace until the exam ends\./.test(t), t);
  check("... no exam named on the list page", !/This exam is protected/.test(t), t);
  const links = await hp.evaluate(() => [...document.querySelectorAll("#lqz-help a")].map(a => a.href + " " + a.textContent));
  check("... Open dashboard, and All steps (the dashboard's How LOCKqz works)", links.join("|") === "https://professor.lockqz.com/ Open dashboard|https://professor.lockqz.com/#welcome All steps", links.join("|"));
  check("... at the bottom right, above Brightspace's page", await hp.evaluate(() => { const r = document.getElementById("lqz-help").getBoundingClientRect(); return r.right > innerWidth - 40 && r.bottom > innerHeight - 40 && r.width <= 340; }));
  await sw.evaluate(() => chrome.storage.local.set({ autoGate: false }));
  check("one password per exam (no gate): exam day is nothing to do, at once", await waitFor(async () => /Exam day: nothing to do\. Students click Start Quiz\./.test(await helpTxt()), 5000), await helpTxt());
  await hp.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/modify/quiz_newedit_properties.d2l?ou=" + OU + "&qi=111");
  check("the page of an exam LOCKqz protects says so", await waitFor(async () => /This exam is protected\./.test(await helpTxt()), 15000), await helpTxt());
  await hp.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/modify/quiz_newedit_properties.d2l?ou=" + OU + "&qi=4242");
  check("a quiz LOCKqz does not hold: the steps, no such line", await waitFor(async () => /Each exam/.test(await helpTxt()), 15000) && !/This exam is protected/.test(await helpTxt()), await helpTxt());
  await hp.click("#lqz-help-x");
  check("closed: a small 'LOCKqz: how it works' button stays", await waitFor(async () => (await helpTxt()) === "LOCKqz: how it works", 3000), await helpTxt());
  check("... remembered", (await store("howto")).howto === "min");
  await hp.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/quizzes_manage.d2l?ou=" + OU);
  check("the next quiz page starts with the small button", await waitFor(async () => (await helpTxt()) === "LOCKqz: how it works", 15000), await helpTxt());
  await hp.click("#lqz-help-open");
  check("the button opens the steps again", await waitFor(async () => /Each exam/.test(await helpTxt()), 3000), await helpTxt());
  await hp.goto("https://brightspace.usc.edu/d2l/home"); await hp.waitForTimeout(2500);
  check("not on an ordinary Brightspace page", !(await hp.$("#lqz-help")));
  await hp.goto("https://brightspace.usc.edu/d2l/lms/quizzing/admin/mark/quiz_mark_users.d2l?ou=" + OU + "&qi=111"); await hp.waitForTimeout(2500);
  check("not on the grading pages", !(await hp.$("#lqz-help")));
  await hp.close();
  const pop2 = await context.newPage(); await pop2.goto(`chrome-extension://${extId}/popup.html`);
  const opened = context.waitForEvent("page", { timeout: 10000 }).catch(() => null);
  await pop2.click("#howto");
  const np = await opened;
  if (np) await np.waitForLoadState().catch(() => {});
  check("the popup's How LOCKqz works opens the dashboard at #welcome", !!np && np.url() === "https://professor.lockqz.com/#welcome", np && np.url());
  check("... which shows How LOCKqz works", !!np && await waitFor(async () => /How LOCKqz works/.test(await np.innerText("body").catch(() => "")), 15000));
  if (np) await np.close();
  await pop2.close().catch(() => {});
}

await context.close(); server.close();
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
