// The professor closes the Brightspace tab before LOCKqz's sync finished (owner, 15 Dec 2026: "make sure that lockqz
// still syncs if someone closes the brightspace browser that opens"). The real background.js, with a stand-in
// browser API and a moved clock:
//   C1 the background tab LOCKqz opened is closed: 2 minutes later LOCKqz syncs again in a new background tab
//   C2 the professor's own Brightspace tab is closed mid-sync: the same
//   C3 closed again and again: at most 3 tries in a row (no tab opening forever); a finished sync starts the count fresh
//   C4 a tab closed after its sync finished: nothing again
//   C5 a tab closed long after its sync began: nothing again
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, "..", "extension-prof", "background.js"), "utf8");
let pass = 0, fail = 0;
const check = (m, c, i = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m + (i ? `  (${i})` : "")); } };

function load() {
  let now = Date.parse("2026-12-15T16:00:00Z"); const store = {}, tabs = new Map(); let nextId = 100; const created = [], removed = [];
  const L = {};
  const ev = n => ({ addListener: f => { L[n] = f; } });
  const api = {
    storage: { local: { get: async k => Object.fromEntries((Array.isArray(k) ? k : [k]).filter(x => x in store).map(x => [x, store[x]])), set: async o => { Object.assign(store, o); } } },
    tabs: { create: async o => { const t = { id: nextId++, url: o.url, windowId: 1 }; tabs.set(t.id, t); created.push(t); return t; },
      get: async id => { if (!tabs.has(id)) throw new Error("no tab"); return tabs.get(id); }, query: async () => [],
      remove: async id => { tabs.delete(id); removed.push(id); }, sendMessage: async () => { throw new Error("no receiver"); }, update: async () => {}, onRemoved: ev("removed") },
    runtime: { onInstalled: ev("installed"), onStartup: ev("startup"), onMessage: ev("message"), id: "x", getURL: p => "chrome-extension://x/" + (p || "") },
    alarms: { create() {}, onAlarm: ev("alarm") }, notifications: { create() {}, onClicked: ev("nclick") }, action: { setBadgeText() {}, setBadgeBackgroundColor() {} },
    management: { getSelf: async () => ({ installType: "normal" }) }, power: { requestKeepAwake() {}, releaseKeepAwake() {} }, permissions: { contains: async () => false }, scripting: null,
  };
  const RealDate = Date;
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const ctx = vm.createContext({ chrome: api, globalThis: undefined, Date: FakeDate, setTimeout: (f) => { Promise.resolve().then(f); return 0; }, clearTimeout() {}, fetch: async () => ({ ok: true, json: async () => ({}) }), console, Promise, JSON, Math, Number, String, Array, Object, Error, Map, Set, isNaN });
  ctx.globalThis = ctx;
  vm.runInContext(SRC, ctx);
  const msg = (m, tab) => new Promise(r => L.message(m, tab == null ? {} : { tab: { id: tab } }, r));
  const tick = async () => { L.alarm({ name: "tick" }); await new Promise(r => setTimeout(r, 20)); };
  const close = async id => { tabs.delete(id); L.removed(id); await new Promise(r => setTimeout(r, 20)); };
  const open = () => { const t = { id: nextId++, url: "https://brightspace.usc.edu/d2l/home" }; tabs.set(t.id, t); return t.id; };
  return { store, created, removed, msg, tick, close, open, adv: ms => { now += ms; }, get now() { return now; } };
}
const KEY = "lqs_" + "a".repeat(40), MIN = 60000;
const synced = (b, tab) => b.msg({ t: "from-sync", m: { lqz: "synced", ok: true } }, tab);

console.log("C1 the background tab LOCKqz opened is closed before it synced");
{
  const b = load(); Object.assign(b.store, { key: KEY, base: "https://professor.lockqz.com", lastSync: b.now - 7 * 60 * MIN });
  await b.tick();
  const t1 = b.store.tmpTab;
  check("the 6-hour sync opens a background Brightspace tab", t1 != null && b.created.length === 1, JSON.stringify(b.store));
  await b.close(t1);
  check("closed: LOCKqz plans the sync again in 2 minutes", b.store.tmpTab == null && b.store.retryAt === b.now + 2 * MIN && b.store.retryN === 1, JSON.stringify(b.store));
  b.adv(1 * MIN); await b.tick();
  check("not before the 2 minutes", b.created.length === 1);
  b.adv(1 * MIN + 1000); await b.tick();
  check("after 2 minutes: a new background tab syncs", b.created.length === 2 && b.store.tmpTab === b.created[1].id && !b.store.retryAt, JSON.stringify(b.store));
  await b.msg({ t: "loaded" }, b.store.tmpTab).then(r => check("that tab runs the sync", r && r.run === true && r.role === "tmp", JSON.stringify(r)));
  await synced(b, b.created[1].id);
  check("synced: the tab is closed by LOCKqz, no retry left, count fresh", b.store.tmpTab == null && !b.store.retryAt && b.store.retryN === 0, JSON.stringify(b.store));
  await new Promise(r => setTimeout(r, 20));
}

console.log("C2 the professor's own Brightspace tab is closed mid-sync");
{
  const b = load(); Object.assign(b.store, { key: KEY, base: "https://professor.lockqz.com", lastSync: b.now - 10 * MIN, lastRun: 0 });
  const mine = b.open();
  const r = await b.msg({ t: "loaded", quiz: true }, mine);
  check("their quiz page runs the sync", r && r.run === true && r.role === "browse" && b.store.runTab === mine, JSON.stringify(r));
  await b.close(mine);
  check("closed before it finished: again in 2 minutes", b.store.retryAt === b.now + 2 * MIN && b.store.runTab == null, JSON.stringify(b.store));
  b.adv(2 * MIN + 1000); await b.tick();
  check("a background tab syncs it", b.created.length === 1 && b.store.tmpTab === b.created[0].id);
}

console.log("C3 closed again and again: 3 tries at most; a finished sync starts the count fresh");
{
  const b = load(); Object.assign(b.store, { key: KEY, base: "https://professor.lockqz.com", lastSync: b.now - 7 * 60 * MIN });
  await b.tick();
  for (let i = 0; i < 4; i++) { const t = b.store.tmpTab; if (t != null) await b.close(t); b.adv(2 * MIN + 1000); await b.tick(); }
  check("4 closes: 1 + 3 tabs opened, then it stops (the 6-hour sync and the next visit take over)", b.created.length === 4 && !b.store.retryAt, b.created.length + " " + JSON.stringify(b.store));
  await synced(b, null);
  check("a sync that finishes anywhere starts the count fresh", b.store.retryN === 0);
}

console.log("C4 a tab closed after its sync finished");
{
  const b = load(); Object.assign(b.store, { key: KEY, base: "https://professor.lockqz.com", lastSync: b.now - 10 * MIN, lastRun: 0 });
  const mine = b.open();
  await b.msg({ t: "loaded", quiz: true }, mine); await synced(b, mine);
  await b.close(mine); b.adv(3 * MIN); await b.tick();
  check("nothing again, no tab opened", !b.store.retryAt && b.created.length === 0, JSON.stringify(b.store));
}

console.log("C5 the professor's tab closed long after its last sync began");
{
  const b = load(); Object.assign(b.store, { key: KEY, base: "https://professor.lockqz.com", lastSync: b.now - 10 * MIN, lastRun: 0 });
  const mine = b.open();
  await b.msg({ t: "loaded" }, mine); b.adv(5 * MIN); await b.close(mine); b.adv(3 * MIN); await b.tick();
  check("nothing again (that sync was long over)", !b.store.retryAt && b.created.length === 0, JSON.stringify(b.store));
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
