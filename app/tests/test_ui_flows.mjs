// What people type and press, in real Chromium against the real API on an in-memory database (sweep 43, 29 Nov 2026):
//   G1 a professor creates an account with the emailed code, signs out, signs back in
//   G2 forgot password: the emailed code and a new password sign him in; the old password no longer does
//   G3 change password from the account menu: the new one signs in
//   G4 the support form sends the message to LOCKqz (Reply-To the sender) and says so
//   G5 the student pay page: the amounts the server charges, the student's own memo code, the Zelle number, the ways' order
// Every step: no script error, and nothing on screen reads undefined / NaN / null / [object Object] / Invalid Date.
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("RESULT: 0 passed, 0 failed (skipped: no playwright)"); process.exit(0); }
const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare"), PUB = join(CF, "public");
const tmp = mkdtempSync(join(tmpdir(), "lqz-flows-"));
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
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }), run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { for (const s of sts) s._run(); } };
const mail = [];
// The live settings (wrangler.toml [vars]), so the pages show what students and professors really see.
const VARS = {}; { let inVars = false;
  for (const line of readFileSync(join(CF, "wrangler.toml"), "utf8").split("\n")) {
    if (/^\[/.test(line)) inVars = /^\[vars\]/.test(line);
    const m = inVars && line.match(/^([A-Z0-9_]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/); if (m) VARS[m[1]] = m[2] ?? m[3];
  } }
// The student fee is off on the live site (21 Dec 2026); G5 checks the pay page as it reads with the fee on.
const env = { ...VARS, STUDENT_FEE_FROM: "2026-10-25", DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", ROT_SECRET: "rs", PW_PEPPER: "pp", LIVE_CACHE_MS: "0", PAID_CACHE_MS: "0",
  MAIL_SINK: async m => { mail.push(m); return true; } };
let ipn = 0;
async function api(path, body, headers = {}) {
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.9.0." + (++ipn % 250), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env });
  return { status: res.status, data: await res.json().catch(() => null) };
}
await api("/signup", { email: "athall@usc.edu", password: "adminpass1", name: "Admin" });   // the first account is the admin

const FILES = { "/lq.js": "lq.js", "/sync.js": "sync.js", "/account.js": "account.js", "/icon128.png": "icon128.png", "/icon-white.png": "icon-white.png" };
const STUDENT = { "/": "index.html", "/pay": "pay.html", "/support": "support.html", "/privacy": "privacy.html" };
const type = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "application/javascript" : /\.png$/.test(f) ? "image/png" : "application/octet-stream";
const browser = await chromium.launch();
const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" });
await ctx.addInitScript(() => { if (location.host === "professor.lockqz.com") localStorage.setItem("lq_welcomed", "1"); });
await ctx.route("**/*", async route => {
  const req = route.request(), u = new URL(req.url());
  try {
    if ((u.host === "lockqz.pages.dev" || u.host === "lockqz.com") && u.pathname.startsWith("/api/")) {
      const h = { ...req.headers() }; delete h["content-length"]; h["cf-connecting-ip"] = "10.9.1." + (++ipn % 250);
      const res = await onRequest({ request: new Request(req.url().replace("://lockqz.com/", "://lockqz.pages.dev/"), { method: req.method(), headers: h, body: ["GET", "HEAD"].includes(req.method()) ? undefined : req.postDataBuffer() }), env });
      return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
    }
    const map = u.host === "professor.lockqz.com" ? { ...FILES, "/": "dashboard.html" } : u.host === "lockqz.com" ? { ...FILES, ...STUDENT } : null;
    const f = map && map[u.pathname];
    if (f && existsSync(join(PUB, f))) return route.fulfill({ status: 200, contentType: type(f), body: readFileSync(join(PUB, f)) });
    if (/accounts\.google\.com/.test(u.host)) return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
  } catch (e) { console.log("route error", u.href, e.message); return route.fulfill({ status: 500, body: String(e) }); }
  return route.fulfill({ status: 204, body: "" });
});
const pg = await ctx.newPage(), errs = [], dialogs = [];
// A refused sign-in or password change is a 401 / 403 the browser logs as a failed load: expected there, not an error.
pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => { if (m.type() === "error" && !/Failed to load resource: the server responded with a status of 40[13]/.test(m.text())) errs.push("console: " + m.text()); });
let answers = [];
pg.on("dialog", async d => { dialogs.push(d.message()); if (d.type() === "prompt") await d.accept(answers.shift() ?? ""); else await d.accept(); });
const BAD = /\bundefined\b|\bNaN\b|\bnull\b|\[object Object\]|Invalid Date/;
async function clean(label, settle = 600) {
  await pg.waitForTimeout(settle);
  const got = await pg.evaluate(bad => { const re = new RegExp(bad); return (document.body ? document.body.innerText : "").split("\n").filter(l => re.test(l)); }, BAD.source);
  check(`${label}: nothing reads undefined / NaN / null`, !got.length, JSON.stringify(got));
}
const lastCode = to => { for (let i = mail.length - 1; i >= 0; i--) if (mail[i].to === to) { const m = String(mail[i].code || "") || ((mail[i].text || "").match(/\b(\d{6})\b/) || [])[1]; if (m) return m; } return null; };
const visible = sel => pg.$eval(sel, e => !e.classList.contains("hide") && getComputedStyle(e).display !== "none").catch(() => false);

console.log("G1 sign up with the emailed code, sign out, sign in");
await pg.goto("https://professor.lockqz.com/");
await pg.waitForSelector("#login");
await pg.click("#lswitch");
await pg.fill("#name", "Pat Prof"); await pg.fill("#email", "pat@usc.edu"); await pg.fill("#pw", "firstpass1");
await pg.click("#lbtn");
await pg.waitForSelector("#sucode:not(.hide)", { timeout: 10000 }).catch(() => {});
const c1 = lastCode("pat@usc.edu");
check("Create account emails a 6-digit code and asks for it", await visible("#sucode") && /^\d{6}$/.test(c1 || ""), JSON.stringify(mail.slice(-1)));
await clean("the code step");
await pg.fill("#sucode", c1); await pg.click("#lbtn");
await pg.waitForSelector("#app:not(.hide)", { timeout: 10000 }).catch(() => {});
check("the code creates the account and opens the dashboard", await visible("#app") && !!(await pg.evaluate(() => localStorage.getItem("lockqz_token"))));
await clean("the first screen", 1800);
await pg.evaluate(() => logout());
await pg.waitForSelector("#login:not(.hide)", { timeout: 10000 }).catch(() => {});
check("Sign out returns to the sign-in card", await visible("#login") && !(await pg.evaluate(() => localStorage.getItem("lockqz_token"))));
await pg.fill("#email", "pat@usc.edu"); await pg.fill("#pw", "wrongpass9"); await pg.click("#lbtn");
await pg.waitForTimeout(900);
check("a wrong password says so", /Incorrect password/.test(await pg.textContent("#lerr")), await pg.textContent("#lerr"));
await pg.fill("#pw", "firstpass1"); await pg.click("#lbtn");
await pg.waitForSelector("#app:not(.hide)", { timeout: 10000 }).catch(() => {});
check("the right password signs in", await visible("#app"));

console.log("G2 forgot password");
await pg.evaluate(() => logout());
await pg.waitForSelector("#login:not(.hide)", { timeout: 10000 }).catch(() => {});
await pg.click("#forgotrow a"); await pg.fill("#femail", "pat@usc.edu");
await pg.click("#forgot button:has-text('Email me a code')");
await pg.waitForSelector("#fcode:not(.hide)", { timeout: 10000 }).catch(() => {});
const c2 = lastCode("pat@usc.edu");
check("Email me a code: a new code, and the code and new-password boxes", c2 && c2 !== c1 && await visible("#fcode") && await visible("#fpw"), c2);
await clean("the reset step");
await pg.fill("#fcode", c2); await pg.fill("#fpw", "secondpass2"); await pg.click("#fset");
await pg.waitForSelector("#app:not(.hide)", { timeout: 15000 }).catch(() => {});
check("the code and the new password sign him in", await visible("#app"));
let r = await api("/login", { email: "pat@usc.edu", password: "firstpass1" });
check("the old password no longer works", r.status === 401, JSON.stringify(r));
r = await api("/login", { email: "pat@usc.edu", password: "secondpass2" });
check("the new one does", r.status === 200 && !!r.data.token);

console.log("G3 change password from the account menu");
answers = ["secondpass2", "thirdpass33"];
await pg.evaluate(() => changePw());
await pg.waitForTimeout(1500);
check("the account menu's change password says it is done", dialogs.includes("Password changed."), JSON.stringify(dialogs));
r = await api("/login", { email: "pat@usc.edu", password: "thirdpass33" });
check("the new password signs in", r.status === 200);
answers = ["nottheone1", "fourthpass4"];
await pg.evaluate(() => changePw());
await pg.waitForTimeout(1200);
check("a wrong current password is refused, with words a person reads", dialogs.some(d => /current password is wrong/i.test(d)), JSON.stringify(dialogs));
check("no script error in the professor's flows", !errs.length, errs.join(" | "));

console.log("G4 the support form");
const before = mail.length;
await pg.goto("https://lockqz.com/support");
await pg.fill("#em", "student1@usc.edu"); if (await pg.$("#nm")) await pg.fill("#nm", "Stu Dent");
await pg.fill("#ms", "LOCKqz did not open my quiz in Chrome. What do I do?");
await pg.click("#go");
await pg.waitForTimeout(1500);
const sm = mail.slice(before).find(m => /support|help|message/i.test(m.subject || "") || /did not open my quiz/.test(m.text || ""));
check("the message reaches LOCKqz, Reply-To the sender", sm && /did not open my quiz/.test(sm.text || "") && (sm.replyTo === "student1@usc.edu" || /student1@usc\.edu/.test(sm.text || "")), JSON.stringify(mail.slice(before)).slice(0, 300));
check("the page says it was sent", /sent|thank|got it|reply/i.test(await pg.textContent("#out")), await pg.textContent("#out"));
await clean("the support page after sending");

console.log("G5 the student pay page");
await pg.goto("https://lockqz.com/pay?email=ann%40usc.edu");
await pg.waitForTimeout(2500);
const code = sqlite.prepare("SELECT code FROM pay_codes_students WHERE email='ann@usc.edu'").get()?.code;
const shown = await pg.evaluate(() => ({ code: document.getElementById("code")?.textContent || "", z: document.getElementById("zamt")?.textContent || "", v: document.getElementById("vamt")?.textContent || "",
  zto: document.getElementById("zto")?.textContent || "", body: document.body.innerText }));
check("the page shows the student's own memo code", code && shown.code === code, JSON.stringify([code, shown.code]));
check("Zelle $200 and Venmo $210, what the server charges", /\$200\b/.test(shown.z) && /\$210\b/.test(shown.v), JSON.stringify([shown.z, shown.v]));
check("the Zelle number is LOCKqz's", /858.*900.*4347/.test(shown.zto || shown.body), shown.zto);
check("the ways in the order set on 2 Nov (Card when it is on, then Venmo, then Zelle), each with its own price", (() => { const b = shown.body, z = b.indexOf("Zelle\n$200"), v = b.indexOf("Venmo\n$210"); return z > 0 && v > 0 && v < z; })(), shown.body.slice(0, 300));
await clean("the pay page");
check("no script error on the student pages", !errs.length, errs.join(" | "));
await browser.close();
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
