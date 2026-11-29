// While LOCKqz syncs with Brightspace, a note says the professor must be signed in to Brightspace for it to sync
// (owner, 29 Nov 2026). LOCKqz reads Brightspace through the professor's own sign-in in that browser.
//   G1 dashboard: the Sync status (Home, the connection page) shows the note with the loader, named for the browser;
//      other statuses do not; the class page's sync line shows only while a sync runs; the first sync (no classes yet)
//   G2 extension popup (popup.js run on a stand-in page): the note shows while Sync now runs and goes when it ends;
//      not twice when the status line already says "Sign in to Brightspace to sync"
//   G3 extension, in Brightspace: the first visit's "Syncing your classes" card carries the note
//   G4 the built store packages carry it (version bumped, files the same as the source)
// (In real Chromium: test_dashboard_sync_now N.)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
const HERE = dirname(fileURLToPath(import.meta.url)), APP = join(HERE, ".."), EXT = join(APP, "extension-prof");
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${String(i).slice(0, 300)})` : "")); } };
const NOTE = b => `You need to be signed in to Brightspace in ${b} for LOCKqz to sync.`;

console.log("G1 dashboard");
const DASH = readFileSync(join(APP, "cloudflare", "public", "dashboard.html"), "utf8");
const a = DASH.indexOf("const SIGNNOTE = "), b = DASH.indexOf("\n", DASH.indexOf("const SYNCNOTE = "));
check("the note, the Sync status and the class page's sync line are defined", a > 0 && b > a);
const mk = (browser, sy) => new Function("BROWSER_NAME", "lqL", "esc", "syncing", DASH.slice(a, b) + "; return { syncHtml, SYNCNOTE };")(
  browser, (m, e) => `<div class="lqload"><p class="lqmsg">${m}. ${e}</p></div>`, t => String(t).replace(/</g, "&lt;"), () => sy);
for (const br of ["Chrome", "Edge", "Firefox"]) {
  const h = mk(br, true).syncHtml("Syncing…");
  check(`${br}: while it syncs, "Syncing with Brightspace" and the note naming ${br}`, /Syncing with Brightspace/.test(h) && h.includes(NOTE(br)), h);
}
const done = mk("Chrome", false);
check("other statuses carry no note (Synced just now, Brightspace didn't answer)", !/signed in/.test(done.syncHtml("Synced just now.")) && !/signed in/.test(done.syncHtml("Brightspace didn't answer.")));
check("the class page's sync line: shown while a sync runs, with the note", !/hide/.test(mk("Chrome", true).SYNCNOTE()) && mk("Chrome", true).SYNCNOTE().includes(NOTE("Chrome")));
check("... hidden when no sync runs", /class="syncnote muted hide"/.test(done.SYNCNOTE()));
check("the class page has it beside 'One more click', and the switches' redraw shows and hides it", /PENDNOTE\(true, ou\) : ""\}\$\{SYNCNOTE\(\)\}/.test(DASH) && /querySelectorAll\("\.syncnote"\)\.forEach\(n => n\.classList\.toggle\("hide", !syncing\(\)\)\)/.test(DASH));
check("the first sync (no classes yet, extension here) says it too", DASH.includes("LOCKqz is syncing your classes from Brightspace. They appear here by themselves. You need to be signed in to Brightspace in ${BROWSER_NAME} for LOCKqz to sync."));
check("the note's style is there", /\.signnote\{[^}]*text-align:center/.test(DASH));

console.log("G2 extension popup");
const html = readFileSync(join(EXT, "popup.html"), "utf8");
check("popup.html: the note, hidden until a sync runs", /<div class="mu" id="signnote" role="status" hidden>You need to be signed in to Brightspace in this browser for LOCKqz to sync\.<\/div>/.test(html));
const els = {}, el = id => els[id] || (els[id] = { id, hidden: false, textContent: "", className: "", disabled: false, value: "", title: "", onclick: null });
el("signnote").hidden = true; el("next").hidden = true;
const store = { key: "k1", base: "https://professor.lockqz.com", lastSync: 1, signin: false, status: { name: "Ann Lee" }, statusAt: Date.now() };
const listeners = [];
const fake = {
  storage: { local: { get: async keys => Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(k => k in store).map(k => [k, store[k]])),
    set: async o => { Object.assign(store, o); const ch = {}; for (const k in o) ch[k] = { newValue: o[k] }; listeners.forEach(f => f(ch)); } },
    onChanged: { addListener: f => listeners.push(f) } },
  runtime: { sendMessage: async () => ({ ok: true }) }, tabs: { create() {} }, permissions: {} };
new Function("chrome", "document", "window", "fetch", readFileSync(join(EXT, "popup.js"), "utf8"))(fake, { getElementById: el }, { close() {} }, async () => { throw new Error("offline"); });
const tick = ms => new Promise(r => setTimeout(r, ms));
await tick(50);
check("opened: connected, no note", el("status").textContent.startsWith("Connected") && el("signnote").hidden, el("status").textContent);
el("sync").onclick();
check("Sync now: \"Syncing…\" and the note", el("sync").textContent === "Syncing…" && !el("signnote").hidden);
await tick(300); await fake.storage.local.set({ lastSync: Date.now() + 1 }); await tick(1300);
check("synced: the note goes", el("signnote").hidden && el("sync").textContent === "Synced", el("sync").textContent);
await tick(2700);
el("sync").onclick();
check("again: the note while it runs", !el("signnote").hidden);
await tick(300); await fake.storage.local.set({ signin: true }); await tick(1300);
check("Brightspace wants a sign-in: the status line says so, the note goes (said once)", el("signnote").hidden && el("status").textContent === "Sign in to Brightspace to sync" && el("sync").textContent === "Sync now", el("status").textContent);
el("sync").onclick();
check("the retry while the status says sign in: no second note", el("signnote").hidden && el("sync").textContent === "Syncing…");

console.log("G3 extension, in Brightspace");
const cb = readFileSync(join(EXT, "content-bs.js"), "utf8");
check("first visit's card: \"Syncing your classes…\" with the note", /showCard\("Syncing your classes\\u2026 They'll be on your LOCKqz dashboard in about a minute\. You need to be signed in to Brightspace for LOCKqz to sync\.", 180000\)/.test(cb));

console.log("G4 the built packages");
const ver = JSON.parse(readFileSync(join(EXT, "manifest.json"), "utf8")).version;
const [x, y, z] = ver.split(".").map(Number);
check("extension version 1.0.18 or later (the stores take the change)", x > 1 || (x === 1 && (y > 0 || z >= 18)), ver);
const unzip = (zip, f) => execFileSync("python3", ["-c", "import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))", zip, f]).toString("utf8");
for (const k of ["chromium", "firefox"]) {
  const zip = join(EXT, "dist", `lockqz-prof-${k}.zip`);
  let ok = true, why = "";
  try {
    if (JSON.parse(unzip(zip, "manifest.json")).version !== ver) { ok = false; why = "version"; }
    for (const f of ["popup.html", "popup.js", "content-bs.js"]) if (unzip(zip, f) !== readFileSync(join(EXT, f), "utf8")) { ok = false; why += " " + f; }
  } catch (e) { ok = false; why = e.message; }
  check(`${k} package: version ${ver}, popup and Brightspace script as in the source`, ok, why);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
