// The REAL Chrome policy LOCKqz writes, loaded by a REAL Chromium (Playwright's, Linux machine policy).
// Checks Chromium accepts every policy (no unknown/invalid ones except features newer than this
// Chromium), that AI sites and Google AI search are refused, normal Google Web search and notes sites
// are not, and that installed (incl. unpacked) extensions are disabled. Skips if no Chromium/xvfb/root.
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { writeFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), APP = join(HERE, "..");
let pass = 0, fail = 0; const ok = m => { pass++; console.log("  ok: " + m); }, bad = m => { fail++; console.log("  FAIL: " + m); };
import { createRequire } from "node:module";
let chromium; try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("RESULT: 0 passed, 0 failed (skipped: no playwright)"); process.exit(0); }
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const hasX = !!process.env.DISPLAY;
if (!isRoot || !hasX || process.platform !== "linux") { console.log("RESULT: 0 passed, 0 failed (skipped: needs Linux root + a display, e.g. xvfb-run)"); process.exit(0); }
const pol = JSON.parse(execFileSync("python3", ["-c", `
import importlib.util,json,sys
spec=importlib.util.spec_from_file_location('bp','${APP}/mac/browser-policy.py'); m=importlib.util.module_from_spec(spec); sys.argv=['x']; spec.loader.exec_module(m)
p=m.chromium_policy('com.google.Chrome'); p.pop(m.MARK,None)
p['URLBlocklist']=m._union(p['URLBlocklist'], m.path_entries()+m.host_entries())
print(json.dumps(p))`], { env: { ...process.env, LOCKQZ_BLOCKLIST: join(APP, "mac/blocklist.txt") } }).toString());
// DeveloperToolsAvailability 2 (no developer tools during the quiz) also closes the debugging connection this test
// drives Chromium through, so it is checked in the written policy and left out of the browser run.
const devTools = pol.DeveloperToolsAvailability; delete pol.DeveloperToolsAvailability;
const DIRS = ["/etc/chromium/policies/managed", "/etc/opt/chrome/policies/managed", "/etc/opt/chrome_for_testing/policies/managed", "/etc/opt/chromium/policies/managed"];
const put = j => DIRS.forEach(d => { mkdirSync(d, { recursive: true }); writeFileSync(join(d, "lockqz-test.json"), JSON.stringify(j)); });
const ext = mkdtempSync(join(tmpdir(), "lqzext-"));
writeFileSync(join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "AI helper test", version: "1", background: { service_worker: "bg.js" } }));
writeFileSync(join(ext, "bg.js"), "");
console.log(`T1 Chromium loads LOCKqz's policy (${Object.keys(pol).length} policies, ${pol.URLBlocklist.length} blocked URL entries)`);
devTools === 2 ? ok("developer tools off during the quiz (DeveloperToolsAvailability 2, in the written policy)") : bad("DeveloperToolsAvailability is " + devTools);
pol.URLBlocklist.includes("javascript://*") && pol.URLBlocklist.includes("view-source:*") ? ok("javascript: addresses (bookmarklets) and page-source view refused (URLBlocklist)") : bad("javascript:/view-source: not in URLBlocklist");
put({});
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "lqzprof-")), { headless: false, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
try {
  await new Promise(r => setTimeout(r, 1500));
  put(pol);
  const p = await ctx.newPage(); await p.goto("chrome://policy");
  const reload = p.getByText("Reload policies"); if (await reload.count()) await reload.first().click();
  await p.waitForTimeout(3500);
  const rows = await p.evaluate(() => { const out = []; const walk = n => { if (!n) return; if (n.shadowRoot) walk(n.shadowRoot); for (const c of n.children || []) walk(c); if (n.tagName && n.tagName.toLowerCase() === "policy-row") out.push((n.shadowRoot || n).textContent.replace(/\s+/g, " ").trim()); }; walk(document.body); return out; });
  const set = rows.filter(r => !/Not set\./.test(r));
  const name = r => r.split(" ")[0];
  // newer than this test Chromium, deprecated-and-overridden Lens ones, and the cloud-only default
  const tolerated = /^(GenAiDefaultSettings|AutofillGenAiSettings|TabOrganizerSettings|TryOnYouSettings|LensOverlaySettings|LensRegionSearchEnabled|LensDesktopNTPSearchEnabled|GeminiSparkSettings|GeminiChromeFileUploadSettings|ChromeSuggestionsSettings|SmartTabSharingSettings|ThirdPartyAiChatSettings|AutofillPredictionSettings|AIModeSettings|SearchContentSharingSettings|GeminiActOnWebSettings|ExtensionDeveloperModeSettings|FindAndFillWithGeminiSettings|Indigo)$/;
  const errs = set.filter(r => /Error Error/.test(r) && !tolerated.test(name(r)));
  errs.length === 0 ? ok(`every policy accepted (${set.length} set)`) : bad("rejected: " + errs.map(r => r.slice(0, 120)).join(" | "));
  const must = ["GeminiSettings", "HelpMeWriteSettings", "HistorySearchSettings", "DevToolsGenAiSettings", "CreateThemesSettings", "TabCompareSettings", "BuiltInAIAPIsEnabled", "VoiceTypingSettings", "ExtensionInstallBlocklist", "URLBlocklist", "URLAllowlist", "BlockExternalExtensions"];
  const okRow = n => set.some(r => name(r) === n && /Status (OK|Restart required)/.test(r));
  // Two features Chrome renamed the switch of: Find and Fill with Gemini (FindAndFillWithGeminiSettings, then AutofillGenAiSettings
  // from Chrome 156) and Try on You (Indigo, then TryOnYouSettings from Chrome 155). LOCKqz writes both names; this Chromium
  // must take one of each.
  for (const [what, names] of [["Find and Fill with Gemini", ["AutofillGenAiSettings", "FindAndFillWithGeminiSettings"]], ["Try on You", ["TryOnYouSettings", "Indigo"]]])
    names.every(n => n in pol) && names.some(okRow) ? ok(`${what} is off under the name this Chromium knows (${names.filter(okRow).join(", ")})`) : bad(`${what}: none of ${names.join(", ")} applied`);
  const missing = must.filter(n => !okRow(n)); missing.length === 0 ? ok("core AI-off policies applied with status OK") : bad("not OK: " + missing.map(n => (set.find(r => name(r) === n) || n + " (not set)").slice(0, 200)).join(" | "));
  // Chrome ignores GenAiDefaultSettings written on the computer (cloud source only): the per-feature policies above carry the quiz.
  const gd = set.find(r => name(r) === "GenAiDefaultSettings");
  !gd || /Status OK/.test(gd) || /cloud source/.test(gd) ? ok("GenAiDefaultSettings is either applied or cloud-only (the per-feature switches do the work)") : bad("GenAiDefaultSettings: " + gd.slice(0, 200));
  console.log("T2 what a student can and cannot open (blocked = refused by the browser itself, before any network)");
  const blocked = async u => { const q = await ctx.newPage(); const r = await q.goto(u, { timeout: 8000 }).then(() => false).catch(e => /ERR_BLOCKED_BY_ADMINISTRATOR/.test(e.message)); await q.close(); return r; };
  for (const u of ["https://chatgpt.com/", "https://gemini.google.com/app", "https://claude.ai/", "https://www.google.com/search?q=derivative+of+x2", "https://www.google.com/search?udm=50&q=x", "https://www.google.com/search?q=x&udm=50", "https://www.bing.com/chat", "https://copilot.microsoft.com/", "https://www.perplexity.ai/", "https://www.gauthmath.com/", "https://x.com/i/grok", "https://www.google.com/ai",
    // every Google country site (AI Overviews / AI Mode there too), and two AI Mode params in one URL
    "https://www.google.com.qa/search?q=x&udm=50", "https://www.google.sk/search?q=x", "https://www.google.co.uk/", "https://www.google.com.gh/search?q=x&udm=50", "https://www.google.com/search?udm=14&udm=50&q=x"])
    (await blocked(u)) ? ok("blocked: " + u) : bad("NOT blocked: " + u);
  for (const u of ["https://www.google.com/search?udm=14&q=derivative", "https://www.google.com/search?q=derivative&udm=14", "https://docs.google.com/document/u/0/", "https://drive.google.com/", "https://www.onenote.com/", "https://brightspace.usc.edu/d2l/home", "https://en.wikipedia.org/wiki/Derivative", "https://www.desmos.com/calculator", "https://accounts.google.com/", "https://www.google.com/search?q=derivative&udm=14&start=10"])
    (await blocked(u)) ? bad("over-blocked: " + u) : ok("allowed: " + u);
  // A vertical Google turns back into plain search (tbm=nws&udm=50 -> 302 /search?q=, which carries an AI Overview)
  // must be refused at the redirect.
  await ctx.route("https://www.google.com/search?tbm=nws&udm=50&q=x", r => r.fulfill({ status: 302, headers: { location: "https://www.google.com/search?q=x" } }));
  (await blocked("https://www.google.com/search?tbm=nws&udm=50&q=x")) ? ok("redirect from an allowed vertical to plain (AI Overview) search is refused") : bad("redirect to plain search NOT blocked");
  console.log("T3 extensions");
  const em = await ctx.newPage(); await em.goto("chrome://extensions"); await em.waitForTimeout(1200);
  const list = await em.evaluate(() => new Promise(r => chrome.management.getAll(l => r(l.map(e => ({ n: e.name, en: e.enabled }))))));
  const t = list.find(e => e.n === "AI helper test");
  t && t.en === false ? ok("an installed unpacked AI extension is disabled during the quiz") : bad("extension state: " + JSON.stringify(list));
  console.log("T4 exam rules: 'Notes only' (all other websites blocked) loaded by the real Chromium");
  const ed = mkdtempSync(join(tmpdir(), "lqzexam-"));
  writeFileSync(join(ed, "rules.json"), JSON.stringify({ quiz_id: "1-2", quiz_host: "usc.brightspace.com", rules: { label: "Notes only",
    b: ["solvers", "text", "chat", "email", "calls", "youtube", "social", "homework", "writing", "translate", "search", "wiki", "web"], allow: ["investopedia.com"], block: [] } }));
  execFileSync("python3", [join(APP, "mac/rules.py"), "build", join(ed, "rules.json"), join(APP, "mac/blocklist.txt"), ed, "linux"]);
  const xp = JSON.parse(execFileSync("python3", ["-c", `
import importlib.util,json,sys
spec=importlib.util.spec_from_file_location('bp','${APP}/mac/browser-policy.py'); m=importlib.util.module_from_spec(spec); sys.argv=['x']; spec.loader.exec_module(m)
p=m.chromium_policy('com.google.Chrome'); p.pop(m.MARK,None)
p['URLBlocklist']=m._union(p['URLBlocklist'], m.path_entries()+m.host_entries()); m.exam_chromium(p, m.exam())
print(json.dumps(p))`], { env: { ...process.env, LOCKQZ_BLOCKLIST: join(ed, "exam-blocklist.txt"), LOCKQZ_EXAM: join(ed, "exam.json") } }).toString());
  delete xp.DeveloperToolsAvailability;
  writeFileSync(join(ed, "notes.txt"), "my notes");
  put(xp);
  const pp = await ctx.newPage(); await pp.goto("chrome://policy"); const rl = pp.getByText("Reload policies"); if (await rl.count()) await rl.first().click(); await pp.waitForTimeout(3500); await pp.close();
  for (const u of ["https://www.nytimes.com/", "https://en.wikipedia.org/wiki/Bond_duration", "https://www.google.com/search?udm=14&q=bond", "https://m365.cloud.microsoft/chat",
    "https://chatgpt.com/", "https://www.youtube.com/watch?v=x", "https://www.bing.com/search?q=x", "https://www.chegg.com/"])
    (await blocked(u)) ? ok("exam blocks: " + u) : bad("exam does NOT block: " + u);
  for (const u of ["https://usc.brightspace.com/d2l/home", "https://docs.google.com/document/d/1/edit", "https://www.investopedia.com/terms/b/bond.asp", "https://m365.cloud.microsoft/",
    "https://www.youtube.com/embed/x", "https://accounts.google.com/", "https://www.desmos.com/calculator", "file://" + join(ed, "notes.txt")])
    (await blocked(u)) ? bad("exam over-blocks: " + u) : ok("exam opens: " + u);
  // Python and Jupyter open (it is not among the blocked rows): a notebook served on this computer opens, on any port.
  const nb = createServer((q, s) => { s.writeHead(200, { "Content-Type": "text/html" }); s.end("<title>Jupyter</title>notebook"); });
  await new Promise(r => nb.listen(0, "127.0.0.1", r));
  const port = nb.address().port;
  for (const u of [`http://localhost:${port}/tree?token=x`, `http://127.0.0.1:${port}/lab`]) {
    const q = await ctx.newPage(); const t = await q.goto(u, { timeout: 8000 }).then(() => q.title()).catch(e => e.message); await q.close();
    t === "Jupyter" ? ok("exam opens a notebook on this computer: " + u) : bad("notebook on this computer not opened: " + u + " (" + String(t).slice(0, 80) + ")");
  }
  nb.close();
} finally { put({}); await ctx.close(); }
console.log(""); console.log(`RESULT: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
