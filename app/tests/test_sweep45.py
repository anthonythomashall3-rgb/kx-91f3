#!/usr/bin/env python3
"""Bug sweep 45 (1 Dec 2026), the Mac and Linux apps: teaching assistants.
  P  a teaching assistant (or any other staff role) opens an exam through Brightspace's Preview, hidden exams too, with
     no password: the page locks like a student's, in every shape of Preview address.
  A  in the attempt with no password from LOCKqz, the agent has the helper ask with the attempt page itself, so what the
     professor chose for the exam (apps and websites) applies on this computer too; once answered, never again for that
     lock; a student who was given the password is never asked for again.
  H  the helper applies the exam's rules from whatever LOCKqz answers (not paid, email not confirmed ...), never drops
     rules it holds, and answers the agent 200 when rules came with no password.
"""
import importlib.util, json, os, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); MAC = os.path.join(HERE, "..", "mac")
PASS = FAIL = 0
def check(m, c, extra=""):
    global PASS, FAIL
    if c: PASS += 1; print("  ok:", m)
    else: FAIL += 1; print("  FAIL:", m, str(extra)[:400])
def load(name, as_name, env=None):
    old = dict(os.environ)
    if env: os.environ.update(env)
    try:
        spec = importlib.util.spec_from_file_location(as_name, os.path.join(MAC, name))
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    finally:
        os.environ.clear(); os.environ.update(old)
    return m

os.environ["HOME"] = tempfile.mkdtemp()
A = load("lockqz-agent.py", "lockqz_agent_s45")
MSGS = []
A.dialog = lambda text, *a, **k: MSGS.append(text); A.clipboard = lambda *a, **k: None
A.set_tab_url = lambda *a, **k: False; A.osa = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("no osascript here"))
A.ps_procs = lambda: []

B = "https://brightspace.usc.edu"
SUMM = B + "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=456&ou=123"
ATT = B + "/d2l/lms/quizzing/user/attempt/quiz_start_frame_auto.d2l?ou=123&isprv=&drc=0&qi=456&cfql=0&dnb=0"
PRV = B + "/d2l/lms/quizzing/user/quiz_summary.d2l?ou=123&qi=456&isprv=1&bp=1"
PRV_ATT = B + "/d2l/lms/quizzing/user/attempt/quiz_start_frame_auto.d2l?ou=123&isprv=1&drc=0&qi=456&cfql=0&dnb=0&fromQB=0"
PRV_ATT2 = B + "/d2l/lms/quizzing/user/attempt/quiz_attempt_page_auto.d2l?ou=123&isprv=1&qi=456&pg=2"
PRV_SUB = B + "/d2l/lms/quizzing/user/quiz_submissions_attempt.d2l?isprv=1&qi=456&ai=9&ou=123"
ADMIN_PRV = B + "/d2l/lms/quizzing/admin/preview/quiz_preview.d2l?qi=456&ou=123"
EDIT = B + "/d2l/lms/quizzing/admin/modify/quiz_newedit_properties.d2l?qi=456&ou=123"
MANAGE = B + "/d2l/lms/quizzing/admin/quizzes_manage.d2l?ou=123"
GRADE = B + "/d2l/lms/quizzing/admin/mark/quiz_mark_users.d2l?qi=456&ou=123"
CONTENT_PRV = B + "/d2l/le/content/123/fullscreen/77/ViewLocation?location=" + "%2Fd2l%2Flms%2Fquizzing%2Fuser%2Fquiz_summary.d2l%3Fqi%3D456%26ou%3D123%26isprv%3D1"
GC = "Google Chrome"

print("P every shape of Preview is an exam page; pages where staff write or grade an exam are not")
for what, u in [("a Preview's first page", PRV), ("a Preview's attempt page", PRV_ATT), ("a later page of the attempt", PRV_ATT2), ("the older Preview page", ADMIN_PRV),
                ("a Preview opened from Content", A.inner_url(CONTENT_PRV))]:
    check("locks: " + what, A.is_quiz(u) and A.lock_id(u) == "123-456", u)
check("a turned-in Preview is a 'turned in' page (AI comes back)", A.is_leaving(PRV_SUB) and not A.is_quiz(PRV_SUB))
for what, u in [("the exam's editor", EDIT), ("the list of exams staff manage", MANAGE), ("the grading page", GRADE)]:
    check("does not lock: " + what, not A.is_quiz(u), u)

class FakeHelper:
    def __init__(self, pw_answers): self.calls, self.status, self.answers = [], {"state": "unlocked"}, list(pw_answers)
    def __call__(self, path, body=None, timeout=90):
        self.calls.append((path, body))
        if path == "/lock": self.status = {"state": "locked", "quiz_id": body["quiz_id"]}; return {"ok": True, "state": "locked"}
        if path == "/unlock": self.status = {"state": "unlocked"}; return {"ok": True, "state": "unlocked"}
        if path == "/password":
            a = self.answers.pop(0) if len(self.answers) > 1 else self.answers[0]
            if isinstance(a, Exception): raise a
            return dict(a)
        if path == "/status": return dict(self.status)
        return {"ok": True}
def agent(answers):
    g = A.Agent(); h = FakeHelper(answers); g.helper = h; g.verified = True; g.ready_told = True; g.payment = lambda r: bool(isinstance(r, dict) and r.get("pay"))
    return g, h
NOW = [1000.0]
A.time.time = lambda: NOW[0]
def T(g, tabs, dt=2.0):
    NOW[0] += dt
    A.browser_tabs = lambda: list(tabs); A.developer_mode = lambda: False
    A.TAB_KEYS.clear(); g.tick()
pws = lambda h: [b["url"] for (p, b) in h.calls if p == "/password"]

print("A a teaching assistant who has not paid previews an exam (no password needed in Brightspace)")
UNPAID = {"password": None, "status": 402, "pay": {"amount": 200}, "reason": "unpaid", "exam": "Notes only"}
g, h = agent([UNPAID])
T(g, [(GC, 0, 0, PRV)])
check("the Preview's first page locks the computer", g.locked and g.quiz == "123-456" and h.calls[0][0] == "/lock")
check("asked for the password with the Preview's own address (the server answers with the exam's rules)", pws(h) and all(u == PRV for u in pws(h)), pws(h))
n0 = len(pws(h))
T(g, [(GC, 0, 0, PRV_ATT)], dt=20)
check("in the Preview's attempt: asked once more, with the attempt page itself", pws(h)[n0:] == [PRV_ATT], pws(h)[n0:])
for _ in range(12): T(g, [(GC, 0, 0, PRV_ATT2)], dt=20)
check("answered: never asked again during that attempt (4 minutes on)", pws(h)[n0:] == [PRV_ATT], len(pws(h)) - n0)
check("still locked the whole time", g.locked and g.quiz == "123-456")
check("what the agent saw goes with the unlock: an attempt page", g.seen_for("123-456")["attempt"] is True)

print("A the answer does not come (offline, LOCKqz busy): asked again until it does")
g, h = agent([{"password": None, "status": 0, "error": "server_busy"}, {"password": None, "status": 0, "error": "server_busy"}, RuntimeError("helper 502"), UNPAID])
T(g, [(GC, 0, 0, PRV_ATT)])
n0 = len(pws(h))
for _ in range(40): T(g, [(GC, 0, 0, PRV_ATT)], dt=20)
check("asked again after no answer, then no more once answered", 1 <= len(pws(h)) - n0 <= 6 and g.att_asked == "123-456", (len(pws(h)) - n0, g.att_asked))

print("A a student who was given the password is not asked for again in the attempt")
g, h = agent([{"password": "LQ-ABC", "status": 200, "pay": None, "exam": "Notes + internet"}])
T(g, [(GC, 0, 0, SUMM)])
n0 = len(pws(h))
for _ in range(10): T(g, [(GC, 0, 0, ATT)], dt=20)
check("no request from the attempt page", len(pws(h)) == n0, pws(h)[n0:])

print("A a lock taken over (the agent restarted in the middle of an attempt): asked once, from the attempt page")
g, h = agent([{"password": "LQ-ABC", "status": 200, "pay": None, "exam": "Notes only"}])
h.status = {"state": "locked", "quiz_id": "123-456"}
T(g, [(GC, 0, 0, PRV_ATT)], dt=30)
if not g.locked: T(g, [(GC, 0, 0, PRV_ATT)], dt=30)
for _ in range(6): T(g, [(GC, 0, 0, PRV_ATT)], dt=20)
check("adopted and asked once", g.locked and pws(h) == [PRV_ATT], pws(h))

print("A a new Preview of the same exam later asks again")
g, h = agent([UNPAID])
T(g, [(GC, 0, 0, PRV_ATT)]); T(g, [(GC, 0, 0, PRV_ATT)], dt=20)
T(g, [(GC, 0, 0, PRV_SUB)], dt=3)
check("turned in: unlocked", not g.locked and any(p == "/unlock" for (p, b) in h.calls))
n0 = len(pws(h)); h.status = {"state": "unlocked"}
T(g, [(GC, 0, 0, "https://www.usc.edu/")], dt=40); T(g, [(GC, 0, 0, PRV_ATT)], dt=40); T(g, [(GC, 0, 0, PRV_ATT)], dt=20)
check("locked again and asked from the attempt page again", g.locked and PRV_ATT in pws(h)[n0:], pws(h)[n0:])

print("H the helper: rules from whatever LOCKqz answers")
lf = tempfile.mkdtemp()
H = load("lockqzd.py", "lq_h45", {"LOCKQZ_LOCKFILE": os.path.join(lf, "active_lock.json"), "LOCKQZ_DRYRUN": "1", "LOCKQZ_TOKEN_FILE": os.path.join(lf, "t"),
                                  "LOCKQZ_TOKEN_DIR": os.path.join(lf, "td"), "LOCKQZ_KEY_PATH": os.path.join(lf, "k")})
runs = []
H.engine = lambda c: runs.append(c) or True
H.ensure_lock_reported = lambda q: True
H.vm_guest = lambda: None
H.report = lambda *a, **k: (200, {})
cat = json.load(open(os.path.join(MAC, "rules-catalog.json")))
OFF = [k for k in cat["rows"] if cat["rows"][k]["default"] == "block"]
R_NOTES = {"v": 1, "label": "Notes only", "b": OFF + ["search", "wiki", "web"], "allow": [], "block": []}
R_OPEN = {"v": 1, "label": "Notes + internet", "b": OFF, "allow": [], "block": []}
ANS = [None]
H.call = lambda path, body, signed=True: ANS[0]
def ask(url):
    h = object.__new__(H.H); h.path = "/password"; h._whoami = "root"; out = {}
    h._send = lambda code, obj: out.update(code=code, obj=obj)
    h._post({"url": url}); return out
held = lambda: json.load(open(H.RULES_FILE)) if os.path.exists(H.RULES_FILE) else None
H.STATE.update(state="locked", quiz_id="123-456", locked_since=H.time.time())
ANS[0] = (402, {"password": None, "reason": "unpaid", "pay": {"amount": 200}})
r = ask(SUMM)
check("not paid, the exam's start page (no rules in the answer): nothing saved, the lock is not run again", r["code"] == 200 and held() is None and runs == [], (r, runs))
ANS[0] = (402, {"password": None, "reason": "unpaid", "pay": {"amount": 200}, "rules": R_NOTES})
r = ask(PRV_ATT)
check("not paid, in a Preview attempt: the exam's rules saved with the quiz's own site, the lock runs again at once",
      r["code"] == 200 and (held() or {}).get("quiz_id") == "123-456" and "web" in held()["rules"]["b"] and held()["quiz_host"] == "brightspace.usc.edu" and runs == ["lock"], (r, held(), runs))
check("the agent is told the rule's name and that nothing was handed out", r["obj"].get("exam") == "Notes only" and not r["obj"].get("password") and r["obj"].get("reason") == "unpaid", r["obj"])
r = ask(PRV_ATT)
check("the same answer again: nothing done", runs == ["lock"])
ANS[0] = (402, {"password": None, "reason": "verify", "needs_verify": True})
r = ask(PRV)
check("an answer with no rules never drops the rules held", (held() or {}).get("rules", {}).get("label") == "Notes only" and runs == ["lock"], held())
ANS[0] = (402, {"password": None, "reason": "verify", "needs_verify": True, "rules": R_OPEN})
r = ask(PRV_ATT)
check("email not confirmed, in the attempt: a changed rule applies", held()["rules"]["label"] == "Notes + internet" and runs == ["lock", "lock"], (held(), runs))
check("a heartbeat's rules are taken from then on (the helper holds rules for this exam)", H.beat_rules("123-456", R_NOTES) is True and held()["rules"]["label"] == "Notes only")
runs.clear()
ANS[0] = (200, {"password": None, "lockId": "123-456", "end": None, "rules": R_OPEN})
r = ask(PRV_ATT)
check("an exam newer than the last Sync (no password to hand out), in the attempt: rules applied, the agent gets an answer (200, not 502)",
      r["code"] == 200 and r["obj"].get("exam") == "Notes + internet" and held()["rules"]["label"] == "Notes + internet" and runs == ["lock"], (r, runs))
ANS[0] = (402, {"password": None, "reason": "unpaid", "rules": {"label": "Notes only"}})
r = ask(PRV_ATT)
check("rules without a list of rows are not rules: the ones held stay", (held() or {}).get("rules", {}).get("label") == "Notes + internet" and runs == ["lock"], held())
ANS[0] = (200, {"password": None, "lockId": "123-456", "end": None})
r = ask(SUMM)
check("the same exam's start page (nothing to hand out, no rules): 502 as before, rules kept", r["code"] == 502 and held() is not None, r)
ANS[0] = (0, None)
r = ask(PRV_ATT)
check("LOCKqz not reachable: the agent is told to ask again, rules kept", r["obj"].get("error") == "server_busy" and held() is not None, r)
ANS[0] = (200, {"password": "LQ-XYZ", "lockId": "123-456", "end": None, "rules": R_NOTES})
runs.clear(); r = ask(SUMM)
check("with the password: as before (rules saved, the lock runs again)", r["code"] == 200 and r["obj"]["password"] == "LQ-XYZ" and held()["rules"]["label"] == "Notes only" and runs == ["lock"], (r, runs))
H.STATE.update(state="unlocked", quiz_id=None)
ANS[0] = (402, {"password": None, "reason": "unpaid", "rules": R_OPEN})
r = ask(PRV_ATT)
check("not locked for this exam: refused, nothing changed", r["code"] == 409 and held()["rules"]["label"] == "Notes only", r)
H.STATE.update(state="locked", quiz_id="9-9", locked_since=H.time.time())
r = ask(PRV_ATT)
check("locked for another exam: refused", r["code"] == 409, r)

print("W Windows: the same two steps, and both engines keep USC's own Brightspace address open")
WIN = os.path.join(HERE, "..", "windows")
wd = open(os.path.join(WIN, "lockqzd.ps1"), encoding="utf-8").read(); wa = open(os.path.join(WIN, "lockqz-agent.ps1"), encoding="utf-8").read()
import re
check("helper: rules that come with no password are applied while it is locked (never dropped: only an answer with a list of rows)",
      re.search(r'if \(\$r\.data -and \$r\.data\.rules -and \(\$null -ne \$r\.data\.rules\.b\) -and \(-not \(\(\$r\.code -eq 200\) -and \$pw\)\) -and \(\$State\.state -eq "locked"\)\) \{\s*(#[^\n]*\n\s*)*if \(Set-Rules \$State\.quiz_id \$r\.data\.rules \$u\) \{[^\n]*Engine "lock" \| Out-Null; Policy-Relock \}', wd) is not None)
check("helper: rules with no password still answer the agent (no 502)", '(-not ($out.exam -and (-not $out.error)))) { $res.StatusCode = 502 }' in wd)
check("agent: asks from the attempt page when LOCKqz gave no password, once per lock",
      '((Url-Path $quizWin.Url) -match "/attempt/") -and (-not $LastPw) -and ($script:AttAsked -ne [string]$Quiz)' in wa and wa.count("$script:AttAsked = $null; $script:AttTries = 0") == 2
      and 'Helper "/password" @{ url = $quizWin.Url }' in wa)
check("agent: a Preview is an exam page (path or isprv=1 in the query only)", "'^/d2l/lms/quizzing/(user/|.*preview)'" in wa and "isprv=1" in wa)
for f, pat in (("mac/extra-block.sh", r"ALLOW_HOSTS=\([^)]*\bbrightspace\.usc\.edu\b"), ("windows/lockqz.ps1", r'\$AllowHosts = @\([^)]*"brightspace\.usc\.edu"')):
    check("%s: brightspace.usc.edu is on the never-cut list" % f, re.search(pat, open(os.path.join(HERE, "..", f), encoding="utf-8").read()) is not None)
vs = open(os.path.join(HERE, "..", "VERSION")).read().strip()
check("one version in all three places (%s)" % vs, ('VERSION = "%s"' % vs) in open(os.path.join(MAC, "lockqzd.py")).read() and ('$Version = "%s"' % vs) in wd)

print("\n%d passed, %d failed" % (PASS, FAIL))
sys.exit(1 if FAIL else 0)
