// How a professor uses LOCKqz, written where they look (owner, 29 Nov 2026: "we must ensure that professors know
// EXACTLY how to use lockqz", with the steps at hand while they make a quiz). In a REAL Chromium: the real dashboard
// and the REAL LOCKqz API on an in-memory database, with the live site's settings from wrangler.toml.
//   H1 a new professor's first page (no class synced yet): Once / Each exam / Exam day, true for the live settings
//   H2 "How LOCKqz works" in the menu, and the address #welcome (the extension's "All steps" link)
//   H3 other settings say other things: the gate on (exam day: keep the browser open), exam rules off; Edge
//   H4 every step is what the code does, so the steps cannot drift from LOCKqz
//   H5 the same steps on Brightspace's quiz pages (the extension's card) and in its popup, in both store packages
// (The card itself runs in a real browser with the built extension in test_prof_extension.mjs E10.)
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare"), EXT = join(HERE, "..", "extension-prof");
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${i})` : "")); } };
const DASH = readFileSync(join(CF, "public", "dashboard.html"), "utf8");
const ROUTE = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8");
const TOML = readFileSync(join(CF, "wrangler.toml"), "utf8");
const CBS = readFileSync(join(EXT, "content-bs.js"), "utf8"), BG = readFileSync(join(EXT, "background.js"), "utf8");
const POPH = readFileSync(join(EXT, "popup.html"), "utf8"), POPJ = readFileSync(join(EXT, "popup.js"), "utf8");
const live = k => ((TOML.match(new RegExp("^" + k + '\\s*=\\s*"([^"]*)"', "m")) || [])[1] ?? "");

// ---- H4 / H5 first: plain source checks (no browser needed) ----
console.log("H4 each step is what LOCKqz does");
check("'Click Save': on a quiz page a Save is synced seconds later, twice", /setTimeout\(\(\) => ask\(true\), 4000\); setTimeout\(\(\) => ask\(true\), 15000\)/.test(CBS) && /\^\\s\*save\\b/.test(CBS));
check("... and opening a quiz page syncs right then (5 s rule, not 15 minutes)", /QUIZ_MS = 5000/.test(BG) && /msg\.quiz === true \? QUIZ_MS : QUIET_MS/.test(BG));
check("'LOCKqz protects it': every quiz that has not ended gets LOCKqz's password by itself (paid classes, LOCKqz on)",
  /Protect-by-default: quizzes that have not ended get a LOCKqz password automatically/.test(ROUTE) && /for \(const ou of autoOus\.filter\(o => !offSet\.has\(o\)\)\)/.test(ROUTE));
check("'No password needed': a password the professor set is saved and LOCKqz's goes on (students never type one)", /A quiz with the professor's OWN Brightspace password too: the Sync saves that password first/.test(ROUTE));
check("'The class page says Protected': the exam row's words", /\["ok", "Protected", own \?/.test(DASH));
check("'choose what students can use': the pill under each protected exam opens it", /What can students use\?/.test(DASH) && /const rulePill = \(c, q\) => !BS\.rules_on \|\| !q\.password \? ""/.test(DASH));
check("'switch an exam off to allow AI': each exam has its own switch", /aria-label="Protect this exam"/.test(DASH));
check("'check they say Ready': the student's label", /const stuLabel = x => isReady\(x\) \? "Ready"/.test(DASH));
check("'Students without LOCKqz can't open the exam': the same rule the home page states", /Students without LOCKqz cannot open a protected exam\./.test(DASH));
check("'Email your students': the set-up card's button", /onclick="emailAll\(this\)">Email students<\/button>/.test(DASH));
check("exam day under the gate: the same rule as the connection page", /Keep \$\{B\} open and signed in to Brightspace until the exam ends\./.test(DASH));
check("a new professor's /bs answer (no classes) carries the settings the steps depend on",
  /if \(!cs\.length\) return json\(\{ mail_on: mailOn\(env\), auto_gate: gateRequired\(\), remind_3h: remind3h\(env\), rules_on: rulesOn\(env\), courses: \[\] \}\);/.test(ROUTE));

console.log("H5 the same steps on Brightspace's quiz pages and in the popup");
check("card: each exam's two steps", CBS.includes("<li>Make the quiz as usual. Click <b>Save</b>.</li><li>LOCKqz protects it within a minute. No password needed.</li>"));
check("card: the options are on the dashboard", CBS.includes("Optional, on your dashboard: choose what students can use, or switch an exam off to allow AI."));
check("card: exam day, both settings", CBS.includes('"keep this browser open on Brightspace until the exam ends."') && CBS.includes('"nothing to do. Students click Start Quiz."'));
check("card: Open dashboard and All steps (the dashboard's How LOCKqz works)", /href="\$\{dash\}"[^>]*>Open dashboard<\/a><a href="\$\{dash\}#welcome"[^>]*>All steps<\/a>/.test(CBS));
check("card: on the quiz list, new quiz and editor, never the grading pages", /const HELPQ = QUIZ && !\/\\\/d2l\\\/lms\\\/quizzing\\\/admin\\\/mark\\\/\/i\.test\(location\.pathname\)/.test(CBS));
check("card: only for the professor's own tabs (never LOCKqz's exam or sync tabs), and after the first-visit card", /if \(!HELPQ \|\| !me \|\| me\.role !== "browse" \|\| card\) return;/.test(CBS) && /if \(was\) drawHelp\(\);/.test(CBS));
check("card: closed once, it stays a small button (remembered)", /api\.storage\.local\.set\(\{ howto: "min" \}\)/.test(CBS) && /LOCKqz: how it works<\/button>/.test(CBS));
check("card: says when this page's exam is protected", /&#10003; This exam is protected\./.test(CBS));
check("popup: How LOCKqz works opens the dashboard's steps", /id="howto"[^>]*>How LOCKqz works<\/a>/.test(POPH) && /\$\("howto"\)\.onclick = e => \{ e\.preventDefault\(\); api\.tabs\.create\(\{ url: base\(\) \+ "\/#welcome" \}\)/.test(POPJ));
const ver = JSON.parse(readFileSync(join(EXT, "manifest.json"), "utf8")).version, [x, y, z] = ver.split(".").map(Number);
check("extension version 1.0.19 or later (the stores take the change)", x > 1 || (x === 1 && (y > 0 || z >= 19)), ver);
for (const pkg of ["lockqz-prof-chromium.zip", "lockqz-prof-firefox.zip"]) {
  const un = f => { try { return execFileSync("unzip", ["-p", join(EXT, "dist", pkg), f]).toString(); } catch { return ""; } };
  check(`${pkg}: carries the card, the popup link and this version`, un("content-bs.js") === CBS && un("popup.html") === POPH && un("popup.js") === POPJ && JSON.parse(un("manifest.json") || "{}").version === ver);
}

console.log("H6 the new version reaches the Chrome Web Store even while the last one waits for review");
{
  const { generateKeyPairSync } = await import("node:crypto");
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
  const dir = mkdtempSync(join(tmpdir(), "lqz-cws-")), mock = join(dir, "mock.mjs"), log = join(dir, "calls.txt");
  writeFileSync(mock, `import { appendFileSync } from "node:fs";
const status = JSON.parse(process.env.MOCK_STATUS || "{}");
globalThis.fetch = async (url, opt = {}) => {
  const u = String(url); appendFileSync(process.env.MOCK_LOG, (opt.method || "GET") + " " + u.replace(/^https:\\/\\/[^/]+/, "") + "\\n");
  const J = o => new Response(JSON.stringify(o), { status: 200, headers: { "Content-Type": "application/json" } });
  if (u.startsWith("https://oauth2.googleapis.com/token")) return J({ access_token: "t" });
  if (u.endsWith(":fetchStatus")) return J(status);
  if (u.endsWith(":cancelSubmission")) return J({});
  if (u.includes(":upload")) return J({ uploadState: "SUCCEEDED" });
  if (u.endsWith(":publish")) return J({ state: "PENDING_REVIEW" });
  return new Response("{}", { status: 404 });
};`);
  const run = status => { writeFileSync(log, ""); let out = "";
    try { out = execFileSync(process.execPath, ["--import", pathToFileURL(mock).href, join(EXT, "cws-publish.mjs")], { env: { ...process.env, CWS_SA_KEY: JSON.stringify({ client_email: "ci@example.iam.gserviceaccount.com", private_key: privateKey }), CWS_PUBLISHER: "pub", CWS_ITEM: "item", MOCK_STATUS: JSON.stringify(status), MOCK_LOG: log } }).toString(); } catch (e) { out = "EXIT " + e.status + " " + String(e.stdout || "") + String(e.stderr || ""); }
    return { out, calls: readFileSync(log, "utf8").trim().split("\n").map(l => l.replace(/^(\w+) .*?([:/][A-Za-z]+)$/, "$1 $2")) }; };
  const ch = v => ({ distributionChannels: [{ deployPercentage: 100, crxVersion: v }] });
  let r = run({ publishedItemRevisionStatus: { state: "PUBLISHED", ...ch("1.0.17") }, submittedItemRevisionStatus: { state: "PENDING_REVIEW", ...ch("1.0.18") } });
  check("an older version in review: its review is cancelled, then this version is uploaded and sent for review", r.calls.join(",") === "POST /token,GET :fetchStatus,POST :cancelSubmission,POST :upload,POST :publish" && /1\.0\.18 was waiting for review; review cancelled so 1\.0\.\d+ replaces it/.test(r.out) && /submitted for review/.test(r.out), r.calls.join(",") + " | " + r.out);
  r = run({ publishedItemRevisionStatus: { state: "PUBLISHED", ...ch("1.0.17") }, submittedItemRevisionStatus: { state: "PENDING_REVIEW", ...ch(ver) } });
  check("this version already in review: nothing cancelled, nothing sent", r.calls.join(",") === "POST /token,GET :fetchStatus" && /already in the store/.test(r.out), r.calls.join(",") + " | " + r.out);
  r = run({ publishedItemRevisionStatus: { state: "PUBLISHED", ...ch("1.0.18") } });
  check("nothing in review: uploaded and sent, nothing cancelled", r.calls.join(",") === "POST /token,GET :fetchStatus,POST :upload,POST :publish", r.calls.join(",") + " | " + r.out);
}

// ---- H1-H3: the real page ----
let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log(`\nRESULT: ${pass} passed, ${fail} failed (browser part skipped: no playwright)`); process.exit(fail ? 1 : 0); }
const tmp = mkdtempSync(join(tmpdir(), "lqz-howto-"));
writeFileSync(join(tmp, "route.mjs"), ROUTE);
const { onRequest } = await import(pathToFileURL(join(tmp, "route.mjs")).href);
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
  const o = { bind(...a) { args = a.map(v => v === undefined ? null : typeof v === "boolean" ? Number(v) : v); return o; },
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }),
    run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { for (const s of sts) s._run(); } };
check("the live site: one password per exam (REQUIRE_GATE 0) and exam rules on (RULES_ON 1)", live("REQUIRE_GATE") === "0" && live("RULES_ON") === "1", live("REQUIRE_GATE") + " " + live("RULES_ON"));
const env = { DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", LIVE_CACHE_MS: "0", REQUIRE_GATE: live("REQUIRE_GATE"), RULES_ON: live("RULES_ON") };
const API = "https://lockqz.pages.dev/api";
const api = async (path, body, headers = {}) => { const r = await onRequest({ request: new Request(API + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env }); return { status: r.status, data: await r.json().catch(() => null) }; };
await api("/signup", { email: "admin@usc.edu", password: "adminpass1" });
const PROF = (await api("/signup", { email: "newprof@usc.edu", password: "profpass1", name: "New Prof" })).data.token;
sqlite.prepare("UPDATE teachers SET verified=1, active_until='2099-12-31' WHERE email='newprof@usc.edu'").run();
const bs0 = (await api("/bs", undefined, { "X-LOCKqz-Teacher": PROF })).data || {};
check("/bs for a professor with no classes: gate off, rules on, no classes", bs0.auto_gate === false && bs0.rules_on === true && Array.isArray(bs0.courses) && bs0.courses.length === 0, JSON.stringify(bs0));

const LQ_JS = readFileSync(join(CF, "public", "lq.js"));
const browser = await chromium.launch();
async function open(ua, hash = "", welcomed = false) {
  const ctx = await browser.newContext(ua ? { userAgent: ua } : {});
  await ctx.addInitScript(([t, w]) => { if (location.host === "professor.lockqz.com") { localStorage.setItem("lockqz_token", t); localStorage.setItem("lockqz_tour_newprof@usc.edu", "1"); if (w) localStorage.setItem("lockqz_welcome_newprof@usc.edu", "1"); } }, [PROF, welcomed]);
  await ctx.route("**/*", async route => {
    const req = route.request(), u = new URL(req.url());
    if ((u.host === "lockqz.pages.dev" || u.host === "lockqz.com") && u.pathname.startsWith("/api/")) {
      const h = { ...req.headers() }; delete h["content-length"];
      const r = await onRequest({ request: new Request(req.url().replace("://lockqz.com/", "://lockqz.pages.dev/"), { method: req.method(), headers: h, body: ["GET", "HEAD", "OPTIONS"].includes(req.method()) ? undefined : req.postDataBuffer() }), env });
      return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    }
    if (u.host === "professor.lockqz.com" && (u.pathname === "/" || u.pathname === "/dashboard")) return route.fulfill({ status: 200, contentType: "text/html", body: DASH });
    if (u.host === "professor.lockqz.com" && u.pathname === "/lq.js") return route.fulfill({ status: 200, contentType: "application/javascript", body: LQ_JS });
    return route.fulfill({ status: 204, body: "" });
  });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
  await pg.goto("https://professor.lockqz.com/" + hash);
  await pg.waitForSelector(".wel h1", { timeout: 15000 });
  return { ctx, pg, errs, txt: () => pg.innerText(".wel") };
}
const at = (t, a, b) => t.indexOf(a) >= 0 && t.indexOf(a) < t.indexOf(b);

console.log("H1 a new professor's first page, with the live settings");
{
  const { ctx, pg, errs, txt } = await open();
  const t = await txt();
  check("titled Welcome to LOCKqz, with what LOCKqz does", /^Welcome to LOCKqz\s+Blocks AI on students' computers during your Brightspace exams\./.test(t), t.slice(0, 120));
  check("three parts in order: Once, Each exam, Exam day", at(t, "ONCE", "EACH EXAM") && at(t, "EACH EXAM", "EXAM DAY"), t);
  check("once: add LOCKqz to Chrome, open Brightspace and sign in, email students",
    /1\.?\s*Add LOCKqz to Chrome\.\s+2\.?\s*Open Brightspace in Chrome and sign in\. Your classes appear here\.\s+3\.?\s*Email your students\. They install LOCKqz once\./.test(t) ||
    (/Add LOCKqz to Chrome\./.test(t) && /Open Brightspace in Chrome and sign in\. Your classes appear here\./.test(t) && /Email your students\. They install LOCKqz once\./.test(t) && at(t, "Add LOCKqz", "Open Brightspace") && at(t, "Open Brightspace", "Email your students")), t);
  check("each exam: make the quiz in Chrome, click Save; that's it", /Make the quiz in Brightspace, in Chrome\. Click Save\./.test(t) && /That's it\. LOCKqz protects it within a minute\. The class page says Protected\./.test(t), t);
  check("each exam: no password, and none for students", /No password needed\. Don't give students one: LOCKqz enters its own\./.test(t), t);
  check("each exam: the two choices, on the class page", /Optional, on the class page: choose what students can use, or switch an exam off to allow AI\./.test(t), t);
  check("exam day: nothing to do (one password per exam on the live site)", /EXAM DAY\s+Nothing to do\. Students click Start Quiz\. AI stays off until they submit\./.test(t) && !/Keep Chrome open/.test(t), t);
  check("exam day: students without LOCKqz are kept out; check Ready first", /Students without LOCKqz can't open the exam\. Before it, check they say Ready on the class page\./.test(t), t);
  check("instructions only: no link, one button (Got it)", await pg.evaluate(() => !document.querySelector(".wel a") && [...document.querySelectorAll(".wel button")].map(b => b.textContent.trim()).join("|") === "Got it"));
  check("short", t.length < 1200, t.length);
  check("the words professors see say professor, never teacher", !/teacher/i.test(t));
  await pg.click("button:has-text('Got it')");
  check("Got it: the home page", await pg.waitForSelector("text=Set up", { timeout: 15000 }).then(() => true, () => false) && !(await pg.$(".wel")));
  console.log("H2 How LOCKqz works in the menu");
  await pg.click("#menu summary"); await pg.click("#menu button:has-text('How LOCKqz works')");
  await pg.waitForSelector(".wel h1", { timeout: 15000 });
  const t2 = await txt();
  check("titled How LOCKqz works, the same steps", /^How LOCKqz works/.test(t2) && t2.replace(/^How LOCKqz works/, "") === t.replace(/^Welcome to LOCKqz/, ""), t2.slice(0, 80));
  check("its address is #welcome", new URL(pg.url()).hash === "#welcome", pg.url());
  check("no page errors", errs.length === 0, errs.join(" | "));
  await ctx.close();
  const o2 = await open(undefined, "#welcome", true);
  check("the address #welcome (the extension's All steps) opens it, after the first visit too", /^How LOCKqz works/.test(await o2.txt()));
  await o2.ctx.close();
}

console.log("H3 other settings, other words");
{
  env.REQUIRE_GATE = "1"; env.RULES_ON = "0";
  const { ctx, txt } = await open(undefined, "#welcome", true);
  const t = await txt();
  check("gate on: exam day says keep Chrome open and signed in", /EXAM DAY\s+Keep Chrome open and signed in to Brightspace until the exam ends\./.test(t) && !/Nothing to do/.test(t), t);
  check("exam rules off: only the switch is offered", /Optional, on the class page: switch an exam off to allow AI\./.test(t) && !/choose what students can use/.test(t), t);
  await ctx.close();
  env.REQUIRE_GATE = live("REQUIRE_GATE"); env.RULES_ON = live("RULES_ON");
  const edge = await open("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0", "#welcome", true);
  const e = await edge.txt();
  check("Edge: the steps name Edge", /Add LOCKqz to Edge\./.test(e) && /Open Brightspace in Edge and sign in\./.test(e) && /Make the quiz in Brightspace, in Edge\. Click Save\./.test(e) && !/Chrome/.test(e), e);
  await edge.ctx.close();
}
await browser.close();
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
