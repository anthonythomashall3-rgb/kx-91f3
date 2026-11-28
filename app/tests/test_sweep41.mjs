// Sweep 41b (28 Nov 2026): an exam works with or without the professor's own Brightspace password.
//   O1 the server protects a quiz that carries the professor's own password like any other (no skip left);
//   O2 the dashboard says "Protected" for it, and on hover that students type nothing and the professor's
//      password is saved and comes back when LOCKqz is switched off; a plain protected exam has no hover note.
// (The Sync's save-first and restore are proven in real Chromium: test_round2_frontend C3/F6,
//  test_prof_extension E4c; the API in test_round2_api R9/R-fix3.)
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
const HERE = dirname(fileURLToPath(import.meta.url)), CF = join(HERE, "..", "cloudflare");
let pass = 0, fail = 0;
const check = (m, c, info = "") => { if (c) { pass++; console.log("  ok:", m); } else { fail++; console.log("  FAIL:", m, info ? "(" + String(info).slice(0, 300) + ")" : ""); } };

console.log("O1 the server: no quiz is skipped for carrying the professor's own password");
const api = readFileSync(join(CF, "functions", "api", "[[route]].js"), "utf8");
check("auto-protect has no own-password skip any more", !/ownPw/.test(api) && !/continue;\s*\/\/[^\n]*own password/i.test(api));
const auto = api.slice(api.indexOf("// Protect-by-default:"), api.indexOf("// Retention (H15)"));
check("... it still skips only what it must: already held, switched off by the professor, ended", /seen\.has\(`\$\{ou\}-\$\{qi\}`\)/.test(auto) && /lockqz_off/.test(auto) && /skip ended quizzes/.test(auto) && /offSet\.has\(o\)/.test(auto));

console.log("O2 the dashboard");
const dash = readFileSync(join(CF, "public", "dashboard.html"), "utf8");
const row = dash.slice(dash.indexOf("function rowSt(q){"), dash.indexOf("const stHtml"));   // self-contained (other tests take it alone)
const rowSt = new Function("pend", "syncing", "refusedWhy", row + "; return rowSt;")(() => false, () => false, m => m);
const mine = rowSt({ password: "LQ-ABCDEFGH", orig: JSON.stringify({ pw: "owl42" }) }), plain = rowSt({ password: "LQ-ABCDEFGH", orig: null });
check("an exam with the professor's own password: \"Protected\", the hover says students type nothing and his password comes back when switched off",
  mine[0] === "ok" && mine[1] === "Protected" && /never type a password/.test(mine[2]) && /comes back if you switch LOCKqz off/.test(mine[2]), JSON.stringify(mine));
check("an exam LOCKqz protected from the start: \"Protected\", no hover note", plain[1] === "Protected" && !plain[2], JSON.stringify(plain));
check("a bad saved value never breaks the row", rowSt({ password: "LQ-ABCDEFGH", orig: "{oops" })[1] === "Protected");
check("switched off: \"Not protected\"", rowSt({ password: null, orig: JSON.stringify({ pw: "owl42" }) })[1] === "Not protected");

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
