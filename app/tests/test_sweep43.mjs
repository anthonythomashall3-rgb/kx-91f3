import { payT } from "./pay_t.mjs";
// Bug sweep 43 (29 Nov 2026), real API on in-memory SQLite (production prices), clock moved where a section needs it:
//   T1 USC's term table: every listed term starts on its weekday (Fall/Spring Monday, Summer Wednesday) and ends on
//      its weekday (Fall/Spring the last Wednesday of finals, Summer Tuesday), the terms follow one another without
//      overlapping, and 2027-28 and 2028-29 are listed (usc.edu/academic-calendar).
//   T2 the pay page across those years: "access until" is each term's own last day, between terms a payment counts for
//      the next one, and a leap day is an ordinary day.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CF = join(HERE, "..", "cloudflare");
const SRC = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8");
const tmp = mkdtempSync(join(tmpdir(), "lqz-sweep43-"));
writeFileSync(join(tmp, "route.mjs"), SRC);
const { onRequest } = await import(pathToFileURL(join(tmp, "route.mjs")).href);

let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${i})` : "")); } };
const RealDate = Date; let fakeNow = null;
class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(fakeNow ?? RealDate.now()); } static now() { return fakeNow ?? RealDate.now(); } }
globalThis.Date = FakeDate;
const at = iso => { fakeNow = iso == null ? null : RealDate.parse(iso); };

console.log("T1 USC's term table");
const tbl = /const TERMS = (\{[\s\S]*?\});/.exec(SRC);
let TERMS = {};
try { TERMS = JSON.parse(tbl[1]); } catch (e) { check("the term table reads as JSON", false, String(e)); }
const codes = Object.keys(TERMS).sort();
const wd = d => new RealDate(d + "T12:00:00Z").getUTCDay();   // 0 Sunday .. 6 Saturday
const next = c => { const y = +c.slice(0, 4), t = +c.slice(4); return t < 3 ? `${y}${t + 1}` : `${y + 1}1`; };
check("2027-28 and 2028-29 are listed", ["20273", "20281", "20282", "20283", "20291", "20292"].every(c => TERMS[c]), codes.join(","));
for (const c of codes) {
  const [s, e] = TERMS[c], summer = c.endsWith("2");
  check(`${c}: ${s} to ${e} on the term's weekdays`, s < e && wd(s) === (summer ? 3 : 1) && wd(e) === (summer ? 2 : 3), `${wd(s)} ${wd(e)}`);
}
for (let i = 1; i < codes.length; i++)
  check(`${codes[i]} follows ${codes[i - 1]} without overlapping`, codes[i] === next(codes[i - 1]) && TERMS[codes[i - 1]][1] < TERMS[codes[i]][0], `${TERMS[codes[i - 1]][1]} ${TERMS[codes[i]][0]}`);

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(join(CF, "schema.sql"), "utf8"));
for (const m of readdirSync(CF).filter(f => /^migrate_\d+.*\.sql$/.test(f)).sort())
  for (const st of readFileSync(join(CF, m), "utf8").replace(/^\s*--.*$/gm, "").split(";")) { try { if (st.trim()) sqlite.exec(st); } catch {} }
const db = { prepare(sql) { const st = sqlite.prepare(sql); let args = [];
  const o = { bind(...a) { args = a.map(x => x === undefined ? null : typeof x === "boolean" ? Number(x) : x); return o; },
    first: async () => st.get(...args) ?? null, all: async () => ({ results: st.all(...args) }),
    run: async () => ({ meta: { changes: Number(st.run(...args).changes) } }), _run() { st.run(...args); } }; return o; },
  async batch(sts) { sqlite.exec("BEGIN"); try { for (const s of sts) s._run(); sqlite.exec("COMMIT"); } catch (e) { sqlite.exec("ROLLBACK"); throw e; } return []; } };
const SECRET = "pay-secret-s43-0123456789";
const env = { DB: db, TEACHER_KEY: "admin-key-s43", REQUIRE_SIGNED: "1", ADMIN_EMAIL: "admin@usc.edu", ROT_SECRET: "rot-s43", LIVE_CACHE_MS: "0", PAID_CACHE_MS: "0",
  PAY_SECRET: SECRET, MAIL_SINK: async () => true,
  STUDENT_FEE: "180", STUDENT_FEE_FROM: "2000-01-01", STUDENT_TOTAL: "200", STUDENT_OTHER_TOTAL: "210", STUDENT_OTHER_PRICE: "210", STUDENT_CARD_PRICE: "210",
  STUDENT_OTHER_TOTAL_PREV: "200", STUDENT_OTHER_FROM: "2026-11-08T20:00:00Z", TAX_RATE: "0.25", TAX_FROM: "2026-10-26T13:00:00Z",
  ZELLE_TO: "(858) 900-4347", VENMO_HANDLE: "LOCKqz", STUDENT_VENMO: "1", REQUIRE_GATE: "1" };
let ipN = 0;
async function call(path, body, { pay = false } = {}) {
  const h = { "Content-Type": "application/json", "CF-Connecting-IP": "10.43." + ((++ipN >> 8) & 255) + "." + (ipN & 255) };
  if (pay) h["X-LOCKqz-Pay"] = SECRET;
  const res = await onRequest({ request: new Request("https://lockqz.test/api" + path, { method: "POST", headers: h, body: JSON.stringify(body ?? {}) }), env, waitUntil: () => {} });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const payStart = em => call("/pay/start", { email: em, t: payT(env, em) });
const zelle = async em => { const code = (await payStart(em)).data?.code;
  return (await call("/pay/notify", { payments: [{ txn: "s43-" + em, amount: 200, payer: "P", note: code, via: "zelle" }] }, { pay: true })).data?.results?.[0]; };

try {
  console.log("T2 the pay page across 2027-2029");
  for (const [d, counted, until] of [
    ["2027-09-15", "20273", "2027-12-15"],
    ["2027-12-16", "20281", "2028-05-10"],     // finals are over: a payment is for Spring 2028
    ["2028-02-29", "20281", "2028-05-10"],     // a leap day
    ["2028-05-11", "20282", "2028-08-08"],
    ["2028-06-01", "20282", "2028-08-08"],
    ["2028-10-02", "20283", "2028-12-13"],
    ["2029-03-01", "20291", "2029-05-09"],
    ["2029-07-01", "20292", "2029-08-07"],
    ["2029-10-01", "20293", "2029-12-18"]]) {   // past the table: USC's usual dates until it is updated
    at(d + "T20:00:00Z");
    const em = "s43-" + d + "@usc.edu", before = (await payStart(em)).data, r = await zelle(em), s = (await payStart(em)).data;
    check(`${d}: before paying, access would last until ${until}`, before?.paid === false && before.until === until, `${before?.paid} ${before?.until}`);
    check(`${d}: a $200 Zelle counts for ${counted}; paid, access until ${until}`, r?.paid === true && r.term === counted && s?.paid === true && s.until === until, `${r?.term} ${s?.paid} ${s?.until}`);
  }
} finally { at(null); }

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
