// Sweep 46 (16 Dec 2026): signing in, signing up and email codes, for professors and students.
//   A  a slip in the typed address is corrected wherever an email is typed: professor sign-up (the code goes to the
//      right inbox, the account is made under it), the student account menu, sign-in and Forgot password; a space
//      inside the address, a dot or comma left at its end, a comma for a dot after the @, ".ed" / ".du".
//   G  Google sign-in is answered whatever was typed at /login from the same address.
//   C  five codes an hour to one address; past that, the answer says to use the newest code.
//   P  the sign-in card (real Chromium): one click = one request (a double click never sends two codes), an email
//      that already has an account turns the form to Sign in, an email with no account offers Create an account,
//      Enter works in Forgot password, a code pasted with a space is taken, Show password, Send a new code.
//   S  the student pages: account menu and pay page correct the address; a code pasted with a space signs in.
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare"), PUB = join(CF, "public");
const tmp = mkdtempSync(join(tmpdir(), "lqz-s46-"));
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
const env = { DB: db, TEACHER_KEY: "admin-key", REQUIRE_SIGNED: "1", ROT_SECRET: "rs", PW_PEPPER: "pp", GOOGLE_CLIENT_ID: "cid.apps.googleusercontent.com", GOOGLE_HD: "usc.edu",
  MAIL_SINK: async m => { mail.push(m); return true; } };
const calls = [];
async function api(path, body, headers = {}, ip = "10.46.0.1") {
  const res = await onRequest({ request: new Request("https://lockqz.pages.dev/api" + path, { method: body === undefined ? "GET" : "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), env, waitUntil: () => {} });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const codeTo = em => mail.filter(m => m.to === em && m.code).pop()?.code;
const row = em => sqlite.prepare("SELECT id, email, vouched FROM teachers WHERE email=?").get(em);
await api("/signup", { email: "athall@usc.edu", password: "adminpass1", name: "Admin" });   // the first account is the admin

console.log("A a slip in the address is corrected wherever an email is typed");
let r = await api("/signup/code", { email: "newprof@usc.sdu" }, {}, "10.46.1.1");
check("professor sign-up with usc.sdu: the code goes to usc.edu", r.status === 200 && r.data?.email === "newprof@usc.edu" && /^\d{6}$/.test(codeTo("newprof@usc.edu") || "") && !mail.some(m => m.to === "newprof@usc.sdu"), JSON.stringify(r.data));
r = await api("/signup", { email: "newprof@usc.sdu", password: "newprof-pass1", code: codeTo("newprof@usc.edu") }, {}, "10.46.1.1");
check("the account is made under usc.edu", r.status === 200 && r.data?.email === "newprof@usc.edu" && row("newprof@usc.edu")?.vouched === 1 && !row("newprof@usc.sdu"), JSON.stringify(r.data));
for (const [typed, want] of [["newprof@usc.edu.", "newprof@usc.edu"], ["newprof@usc,edu", "newprof@usc.edu"], ["newprof @usc.edu", "newprof@usc.edu"], ["newprof@usc.ed", "newprof@usc.edu"], ["newprof@usc.du", "newprof@usc.edu"], [" NewProf@USC.EDU, ", "newprof@usc.edu"]]) {
  r = await api("/login", { email: typed, password: "newprof-pass1" }, {}, "10.46.1.2");
  check(`sign-in typed as '${typed}' signs in as ${want}`, r.status === 200 && r.data?.email === want, JSON.stringify(r.data)); }
r = await api("/login", { email: "ann@lse.ac.uk", password: "x" }, {}, "10.46.1.2");
check("an address with another real ending is left as typed", r.status === 401 && r.data?.error === "no_account");
r = await api("/login", { email: "first,last@usc.edu", password: "x" }, {}, "10.46.1.2");
check("a comma before the @ is not turned into a dot", r.data?.error === "no_account");
r = await api("/signup/code", { email: "newprof@usc.edu" }, {}, "10.46.1.3");
check("sign-up for an email that has an account -> 409 (the page turns to Sign in)", r.status === 409 && /already has an account/.test(r.data?.error || ""), JSON.stringify(r.data));
{ const acct = !!(await api("/account", { op: "send", email: "stu1@usc.esdu" }, {}, "10.46.1.4")).data;
  r = await api("/account", { op: "send", email: "stu2@usc.sdu" }, {}, "10.46.1.5");
  if (r.status === 503) check("student account menu is off in this test environment (skipped)", acct);
  else { check("student account sign-in with usc.sdu: the code goes to usc.edu, and the answer says so", r.data?.sent === true && r.data?.email === "stu2@usc.edu" && !!codeTo("stu2@usc.edu"), JSON.stringify(r.data));
    r = await api("/account", { op: "code", email: "stu2@usc.sdu", code: codeTo("stu2@usc.edu").slice(0, 3) + " " + codeTo("stu2@usc.edu").slice(3) }, {}, "10.46.1.5");
    check("the code typed with a space signs the student in as usc.edu", r.status === 200 && r.data?.email === "stu2@usc.edu" && !!r.data?.token, JSON.stringify(r.data)); } }

console.log("G Google sign-in is answered whatever was typed at /login from the same address");
for (let i = 0; i < 35; i++) await api("/login", { email: "newprof@usc.edu", password: "wrong-" + i }, {}, "10.46.2.1");
r = await api("/auth/google", { credential: "not-a-token" }, {}, "10.46.2.1");
check("35 wrong passwords from one campus address: Google sign-in there is still answered (never 'wait 15 minutes')", r.status === 401 && !/wait|too many/i.test(r.data?.error || ""), r.status + " " + JSON.stringify(r.data));
for (let i = 0; i < 40; i++) r = await api("/auth/google", { credential: "bad-" + i }, {}, "10.46.2.2");
check("a failed Google sign-in is always answered; at most 30 are logged per address per 15 minutes", r.status === 401 && sqlite.prepare("SELECT COUNT(*) AS n FROM events WHERE event='login_fail' AND device_id='ip:10.46.2.2'").get().n === 30, String(r.status));
r = await api("/login", { email: "newprof@usc.edu", password: "newprof-pass1" }, {}, "10.46.2.1");
check("and the right password still signs in at once", r.status === 200);

console.log("C codes: five an hour to one address, then told to use the newest");
for (let i = 0; i < 4; i++) r = await api("/forgot", { email: "newprof@usc.edu" }, {}, "10.46.3.1");   // the sign-up code above was the first
check("the fifth code in an hour to one address is sent", r.status === 200 && r.data?.ok === true, JSON.stringify(r.data));
const newest = codeTo("newprof@usc.edu");
r = await api("/forgot", { email: "newprof@usc.edu" }, {}, "10.46.3.1");
check("the sixth: 'use the newest one'", r.status === 429 && r.data?.error === "too_many_codes" && /newest one/.test(r.data?.message || ""), JSON.stringify(r.data));
r = await api("/forgot/reset", { email: "newprof@usc.edu", code: newest, password: "second-pass-1" }, {}, "10.46.3.1");
check("and the newest code still sets the new password", r.status === 200 && !!r.data?.token, JSON.stringify(r.data));

// ---- the pages, in real Chromium ----
let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { chromium = null; }
if (!chromium) console.log("  (pages skipped: no playwright)");
else {
  const FILES = { "/lq.js": "lq.js", "/sync.js": "sync.js", "/account.js": "account.js", "/icon128.png": "icon128.png", "/icon-white.png": "icon-white.png" };
  const STUDENT = { "/": "index.html", "/pay": "pay.html" };
  const type = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "application/javascript" : /\.png$/.test(f) ? "image/png" : "application/octet-stream";
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" });
  let slow = 0, ipn = 0;
  await ctx.route("**/*", async route => {
    const req = route.request(), u = new URL(req.url());
    try {
      if ((u.host === "lockqz.pages.dev" || u.host === "lockqz.com") && u.pathname.startsWith("/api/")) {
        calls.push(u.pathname.slice(4) + (req.method() === "POST" ? " " + (req.postData() || "") : ""));
        if (slow) await new Promise(ok => setTimeout(ok, slow));
        const h = { ...req.headers() }; delete h["content-length"]; h["cf-connecting-ip"] = "10.46.9." + (++ipn % 250);
        const res = await onRequest({ request: new Request(req.url().replace("://lockqz.com/", "://lockqz.pages.dev/"), { method: req.method(), headers: h, body: ["GET", "HEAD"].includes(req.method()) ? undefined : req.postDataBuffer() }), env, waitUntil: () => {} });
        return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
      }
      const map = u.host === "professor.lockqz.com" ? { ...FILES, "/": "dashboard.html" } : u.host === "lockqz.com" ? { ...FILES, ...STUDENT } : null;
      const f = map && map[u.pathname];
      if (f && existsSync(join(PUB, f))) return route.fulfill({ status: 200, contentType: type(f), body: readFileSync(join(PUB, f)) });
      if (/accounts\.google\.com/.test(u.host)) return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
    } catch (e) { console.log("route error", u.href, e.message); return route.fulfill({ status: 500, body: String(e) }); }
    return route.fulfill({ status: 204, body: "" });
  });
  const pg = await ctx.newPage(), errs = [];
  pg.on("pageerror", e => errs.push(e.message));
  const n = re => calls.filter(c => re.test(c)).length;
  const open = async () => { await pg.goto("https://professor.lockqz.com/"); await pg.evaluate(() => localStorage.clear()); await pg.goto("https://professor.lockqz.com/"); await pg.waitForSelector("#email"); calls.length = 0; };
  const txt = id => pg.evaluate(i => document.getElementById(i).textContent, id);

  console.log("P the professor sign-in card");
  await open();
  await pg.fill("#email", "nobody-yet@usc.edu"); await pg.fill("#pw", "whatever-1"); await pg.click("#lbtn"); await pg.waitForFunction(() => /No LOCKqz account/.test(document.getElementById("lerr").textContent));
  check("sign-in with an email that has no account: says so and offers Create an account", /Check the spelling\. New to LOCKqz\? Create an account/.test(await txt("lerr")), await txt("lerr"));
  await pg.click("#lerr a");
  check("that link opens Create account with the email kept", (await txt("lbtn")) === "Create account" && (await pg.inputValue("#email")) === "nobody-yet@usc.edu" && (await pg.getAttribute("#pw", "autocomplete")) === "new-password");
  // a double click on Create account: one code
  slow = 250; const m0 = mail.length; calls.length = 0;
  await pg.fill("#email", "dbl@usc.sdu"); await pg.fill("#pw", "double-click-1");
  await pg.evaluate(() => { go(); go(); document.getElementById("lbtn").click(); });
  await pg.waitForFunction(() => !document.getElementById("sucode").classList.contains("hide"));
  check("a double click on Create account sends one code, not two", n(/^\/signup\/code/) === 1 && mail.length - m0 === 1, `${n(/^\/signup\/code/)} requests, ${mail.length - m0} emails`);
  check("the email box shows the corrected address and the code went there", (await pg.inputValue("#email")) === "dbl@usc.edu" && !!codeTo("dbl@usc.edu") && /dbl@usc\.edu/.test(await txt("lmsg")), await pg.inputValue("#email"));
  const first = codeTo("dbl@usc.edu");
  await pg.click("#lmsg a"); await pg.waitForFunction(k => k, mail.length - m0 === 2).catch(() => {}); await pg.waitForTimeout(700);
  check("'Send a new code' emails a fresh code", mail.length - m0 === 2 && /Send a new code/.test(await txt("lmsg")), `${mail.length - m0} emails`);
  const c = codeTo("dbl@usc.edu");
  await pg.fill("#sucode", c.slice(0, 3) + " " + c.slice(3)); await pg.click("#lbtn");
  await pg.waitForFunction(() => !document.getElementById("app").classList.contains("hide"), null, { timeout: 15000 }).catch(() => {});
  check("the code pasted with a space in it creates the account", !!row("dbl@usc.edu") && first !== undefined, await txt("lerr"));
  slow = 0;
  // sign-up with an email that already has an account
  await open(); await pg.click("#lswitch");
  await pg.fill("#email", "dbl@usc.edu"); await pg.fill("#pw", "double-click-1"); await pg.click("#lbtn");
  await pg.waitForFunction(() => /already have an account/.test(document.getElementById("lerr").textContent));
  check("Create account with an email that has an account: the form turns to Sign in, the email kept", (await txt("lbtn")) === "Sign in" && (await pg.inputValue("#email")) === "dbl@usc.edu" && /Forgot password/.test(await txt("lerr")), await txt("lerr"));
  await pg.fill("#pw", "not-the-password"); await pg.press("#pw", "Enter");
  await pg.waitForFunction(() => /Incorrect password/.test(document.getElementById("lerr").textContent));
  check("a wrong password points to Forgot password", /Forgot password below/.test(await txt("lerr")), await txt("lerr"));
  await pg.check("#showpw");
  check("Show password shows what was typed", (await pg.getAttribute("#pw", "type")) === "text");
  await pg.uncheck("#showpw");
  // Forgot password with the keyboard only; a double Enter sends one code
  await pg.click("#forgotrow a");
  check("Forgot password carries the email over; its box is the account's user name for the browser", (await pg.inputValue("#femail")) === "dbl@usc.edu" && (await pg.getAttribute("#femail", "autocomplete")) === "username");
  slow = 250; const m1 = mail.length; calls.length = 0;
  await pg.focus("#femail"); await pg.keyboard.press("Enter"); await pg.keyboard.press("Enter");
  await pg.waitForFunction(() => !document.getElementById("fcode").classList.contains("hide"));
  check("Enter in the email box asks for the code; pressed twice, still one code", n(/^\/forgot /) === 1 && mail.length - m1 === 1, `${n(/^\/forgot /)} requests, ${mail.length - m1} emails`);
  slow = 0;
  const rc = codeTo("dbl@usc.edu");
  await pg.fill("#fpw", "brand-new-pass1"); await pg.press("#fpw", "Enter"); await pg.waitForTimeout(300);
  check("Set new password with no code typed asks for the code (nothing sent)", /6-digit code/.test(await txt("fmsg")) && n(/^\/forgot\/reset/) === 0, await txt("fmsg"));
  await pg.fill("#fcode", rc.slice(0, 3) + " " + rc.slice(3)); await pg.press("#fpw", "Enter");
  await pg.waitForFunction(() => !document.getElementById("app").classList.contains("hide"), null, { timeout: 15000 }).catch(() => {});
  check("the code with a space + Enter sets the password and signs in", (await api("/login", { email: "dbl@usc.edu", password: "brand-new-pass1" }, {}, "10.46.5.1")).status === 200, await txt("fmsg").catch(() => ""));
  check("no page errors on the sign-in card", errs.length === 0, errs.join(" | "));

  console.log("S the student pages");
  const sp = await ctx.newPage(), serr = []; sp.on("pageerror", e => serr.push(e.message));
  await sp.goto("https://lockqz.com/"); await sp.waitForSelector("#lqgearbtn", { state: "attached" });
  const acctOn = (await api("/account", { op: "send", email: "probe@usc.edu" }, {}, "10.46.6.1")).status !== 503;
  if (acctOn) {
    await sp.click("#lqgearbtn"); await sp.click("#lqm-acc button"); await sp.fill("#lqm-em", "Stu9@usc.sdu "); const m2 = mail.length;
    await sp.press("#lqm-em", "Enter"); await sp.waitForSelector("#lqm-code");
    check("account menu: usc.sdu is corrected, the code goes to usc.edu", mail.length - m2 === 1 && !!codeTo("stu9@usc.edu") && /stu9@usc\.edu/.test(await sp.textContent("#lqm-acc")), await sp.textContent("#lqm-acc"));
    const sc = codeTo("stu9@usc.edu");
    await sp.fill("#lqm-code", sc.slice(0, 3) + " " + sc.slice(3)); await sp.press("#lqm-code", "Enter");
    await sp.waitForFunction(() => /Sign out/.test(document.getElementById("lqm-acc").textContent), null, { timeout: 15000 }).catch(() => {});
    check("account menu: a code pasted with a space signs in", /Sign out/.test(await sp.textContent("#lqm-acc")), await sp.textContent("#lqm-acc"));
  } else check("account menu is off in this test environment (skipped)", true);
  calls.length = 0;
  await sp.goto("https://lockqz.com/pay"); await sp.waitForSelector("#em"); await sp.fill("#em", "payer@usc.sdu"); await sp.press("#em", "Enter"); await sp.waitForTimeout(800);
  check("pay page: a typed usc.sdu is corrected before anything is asked or paid", (await sp.inputValue("#em")) === "payer@usc.edu" && calls.some(c => /^\/pay\/start /.test(c) && c.includes('"payer@usc.edu"')) && !calls.some(c => c.includes("usc.sdu")), calls.join(" ; "));
  check("no page errors on the student pages", serr.length === 0, serr.join(" | "));
  await browser.close();
}
{ const srv = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8"), dash = readFileSync(join(PUB, "dashboard.html"), "utf8");
  const body = s => (s.match(/const eduFix = raw => \{[\s\S]*?return near \? m\[1\] \+ "edu" : email; \};/) || [""])[0];
  check("the page and the server correct an address the same way", body(srv).length > 100 && body(srv) === body(dash)); }
console.log(`RESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
