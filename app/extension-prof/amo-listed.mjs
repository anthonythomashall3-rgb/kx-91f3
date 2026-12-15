// Firefox Add-ons (addons.mozilla.org) listing of the professor extension, so a professor's Firefox installs it
// with one click from Mozilla's own site (Firefox lets addons.mozilla.org install without the "Continue to
// Installation" step a download from any other site needs).
// The self-hosted package (cws.yml: unlisted, lockqz.com/download/lockqz-prof-firefox.xpi with its update_url) stays
// as it is. The listed copy is the same code with no update_url (Mozilla updates it) and its own version number
// <manifest version>.1, so the two channels never ask Mozilla for the same version.
//   node amo-listed.mjs status   what Mozilla has (listing status, listed versions)
//   node amo-listed.mjs fetch F  the signed self-hosted package of this version, saved as F
//   node amo-listed.mjs submit   listing text + privacy policy, then the current version for review (once per version)
// Needs AMO_JWT_ISSUER + AMO_JWT_SECRET (addons.mozilla.org/developers/addon/api/key/).
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const GUID = "prof@lockqz.app", AMO = "https://addons.mozilla.org/api/v5";
const ISS = process.env.AMO_JWT_ISSUER, SEC = process.env.AMO_JWT_SECRET;
if (!ISS || !SEC) { console.log("AMO_JWT_ISSUER / AMO_JWT_SECRET not set - Firefox listing skipped"); process.exit(0); }
const b64 = o => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const jwt = () => { const now = Math.floor(Date.now() / 1000), h = b64({ alg: "HS256", typ: "JWT" }), p = b64({ iss: ISS, jti: randomUUID(), iat: now, exp: now + 60 });
  return `${h}.${p}.${createHmac("sha256", SEC).update(`${h}.${p}`).digest("base64url")}`; };
async function amo(path, opt = {}) {
  const r = await fetch(path.startsWith("http") ? path : AMO + path, { ...opt, headers: { Authorization: "JWT " + jwt(), ...(opt.json ? { "Content-Type": "application/json" } : {}), ...(opt.headers || {}) }, body: opt.json ? JSON.stringify(opt.json) : opt.body });
  const t = await r.text(); let d = null; try { d = JSON.parse(t); } catch {}
  return { ok: r.ok, status: r.status, d, t };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const EN = s => ({ "en-US": s });

const ver = JSON.parse(readFileSync(join(HERE, "manifest.json"), "utf8")).version, LVER = ver + ".1";
const mode = process.argv[2] || "status";

const a = await amo(`/addons/addon/${encodeURIComponent(GUID)}/`);
if (!a.ok) { console.log(`::error::Mozilla does not answer for ${GUID}: HTTP ${a.status} ${a.t.slice(0, 300)}`); process.exit(1); }
console.log(`add-on: ${a.d.slug} status=${a.d.status} listed version=${a.d.current_version ? a.d.current_version.version : "none"} url=${a.d.url}`);
const vs = await amo(`/addons/addon/${encodeURIComponent(GUID)}/versions/?filter=all_with_unlisted&page_size=50`);
const all = (vs.d && vs.d.results) || [];
for (const v of all.slice(0, 8)) console.log(`  ${v.version} ${v.channel} ${v.file ? v.file.status : ""}`);
if (mode === "status") process.exit(0);
// fetch <file>: the self-hosted (unlisted) package of this version, once Mozilla has signed it (web-ext's own wait
// can stop on a Mozilla server error after the upload went in).
if (mode === "fetch") {
  for (let i = 0; i < 90; i++) {
    const l = await amo(`/addons/addon/${encodeURIComponent(GUID)}/versions/?filter=all_with_unlisted&page_size=50`);
    const v = ((l.d && l.d.results) || []).find(x => x.version === ver && x.channel === "unlisted");
    if (v && v.file && v.file.status === "public" && v.file.url) {
      const r = await fetch(v.file.url, { headers: { Authorization: "JWT " + jwt() } });
      if (!r.ok) { console.log(`::error::download failed: HTTP ${r.status}`); process.exit(1); }
      writeFileSync(process.argv[3], Buffer.from(await r.arrayBuffer())); console.log(`signed ${ver} saved`); process.exit(0);
    }
    if (!v) { console.log(`::error::Mozilla has no unlisted ${ver}`); process.exit(1); }
    await sleep(10000);
  }
  console.log(`::error::${ver} not signed after 15 minutes`); process.exit(1);
}

if (all.some(v => v.version === LVER)) { console.log(`Firefox listing: ${LVER} is already with Mozilla.`); process.exit(0); }

// 1. The listing page: name, summary, description, category, homepage, support, privacy policy.
const SUMMARY = "Protects your Brightspace exams from AI. Syncs your classes and exams with LOCKqz by itself.";
const DESC = `LOCKqz blocks AI on your students' computers while your Brightspace exams are open. Notes, files and the rest of the web stay open, and AI comes back when they submit.

This add-on is the professor side of LOCKqz. Add it once, then:
1. Open Brightspace in Firefox and sign in. Your classes appear on your LOCKqz dashboard (professor.lockqz.com) by themselves.
2. Make each exam in Brightspace as usual and click Save. LOCKqz protects it within a minute.

You never set or share an exam password. Students install the LOCKqz app once from lockqz.com.

LOCKqz reads your own courses, class lists and quizzes from Brightspace with your own sign-in, so it can protect them. It never sees quiz content, answers or grades, and never records your screen, camera or keystrokes.`;
const meta = { name: EN("LOCKqz for Professors"), summary: EN(SUMMARY), description: EN(DESC), homepage: EN("https://professor.lockqz.com"), support_email: EN("support@lockqz.com"), support_url: EN("https://lockqz.com/support"), slug: "lockqz-for-professors", requires_payment: true };
let p = await amo(`/addons/addon/${encodeURIComponent(GUID)}/`, { method: "PATCH", json: { ...meta, categories: { firefox: ["other"] } } });
if (!p.ok) p = await amo(`/addons/addon/${encodeURIComponent(GUID)}/`, { method: "PATCH", json: { ...meta, categories: ["other"] } });
if (!p.ok) { const { support_url, ...m2 } = meta; p = await amo(`/addons/addon/${encodeURIComponent(GUID)}/`, { method: "PATCH", json: { ...m2, categories: ["other"] } }); }
console.log(`listing text: HTTP ${p.status}${p.ok ? "" : " " + p.t.slice(0, 400)}`);
const pp = await amo(`/addons/addon/${encodeURIComponent(GUID)}/eula_policy/`, { method: "PATCH", json: { privacy_policy: EN("LOCKqz's privacy policy: https://lockqz.com/privacy\n\nThe add-on sends LOCKqz the professor's own Brightspace class names, class lists (student names and school emails) and exam names and dates, so LOCKqz can protect those exams. It never reads quiz content, answers or grades, and LOCKqz never sells or shares this data.") } });
console.log(`privacy policy: HTTP ${pp.status}${pp.ok ? "" : " " + pp.t.slice(0, 300)}`);

// 2. The package: the tested Firefox build, version LVER, no update_url (Mozilla updates the listed copy).
const dir = mkdtempSync(join(tmpdir(), "amo-")), src = join(dir, "src"), xpi = join(dir, "listed.zip");
execFileSync("unzip", ["-q", join(HERE, "dist", "lockqz-prof-firefox.zip"), "-d", src]);
const m = JSON.parse(readFileSync(join(src, "manifest.json"), "utf8"));
m.version = LVER; delete m.browser_specific_settings.gecko.update_url;
writeFileSync(join(src, "manifest.json"), JSON.stringify(m, null, 2));
execFileSync("zip", ["-qX", "-r", xpi, "."], { cwd: src });

// 3. Upload (listed), wait for Mozilla's checks, then make the version.
const fd = new FormData(); fd.append("upload", new Blob([readFileSync(xpi)]), "lockqz-prof-firefox.zip"); fd.append("channel", "listed");
const up = await amo("/addons/upload/", { method: "POST", body: fd });
if (!up.ok) { console.log(`::error::upload refused: HTTP ${up.status} ${up.t.slice(0, 500)}`); process.exit(1); }
let u = up.d;
for (let i = 0; i < 60 && !u.processed; i++) { await sleep(5000); u = (await amo(`/addons/upload/${u.uuid}/`)).d || u; }
if (!u.processed || !u.valid) { console.log("::error::Mozilla's checks did not pass: " + JSON.stringify(u.validation && u.validation.messages ? u.validation.messages.filter(x => x.type === "error") : u).slice(0, 2000)); process.exit(1); }
const warn = (u.validation && u.validation.messages || []).filter(x => x.type !== "notice").map(x => `${x.type}: ${x.message}`);
if (warn.length) console.log("Mozilla's notes:\n  " + warn.join("\n  "));
let v = await amo(`/addons/addon/${encodeURIComponent(GUID)}/versions/`, { method: "POST", json: { upload: u.uuid, license: "all-rights-reserved" } });
if (!v.ok) v = await amo(`/addons/addon/${encodeURIComponent(GUID)}/versions/`, { method: "POST", json: { upload: u.uuid, custom_license: { name: EN("All rights reserved"), text: EN(readFileSync(join(HERE, "..", "..", "LICENSE"), "utf8")) } } });
if (!v.ok) { console.log(`::error::version refused: HTTP ${v.status} ${v.t.slice(0, 800)}`); process.exit(1); }
console.log(`Firefox listing: ${LVER} sent to Mozilla (file ${v.d.file ? v.d.file.status : "?"}). Mozilla reviews it; the dashboard links to addons.mozilla.org by itself once it is public.`);
