#!/usr/bin/env python3
# Mac agent (extension replacement) + browser policy: pure-logic tests, no root, no browser.
import importlib.util, json, os, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); MAC = os.path.join(HERE, "..", "mac")
passed = failed = 0
def ok(m):
    global passed; passed += 1; print("  ok:", m)
def bad(m):
    global failed; failed += 1; print("  FAIL:", m)
def load(name):
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), os.path.join(MAC, name))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def _section(src):
    """Run one test section; a section that crashes (e.g. on older code) counts as a failure."""
    try: exec(src, globals())
    except Exception as e: bad("section crashed on this code: %r" % e)

tmp = tempfile.mkdtemp(); os.environ["LOCKQZ_POLICY_DIR"] = tmp
os.environ["LOCKQZ_POLICY_BACKUP"] = tempfile.mkdtemp()
HOME = tempfile.mkdtemp(); os.environ["HOME"] = HOME   # agent files + fake browser profiles live here
os.environ["LOCKQZ_FF_IDS"] = "org.mozilla.firefox,org.mozilla.librewolf,net.waterfox.waterfox,one.ablaze.floorp,app.zen_browser.zen"
A = load("lockqz-agent.py"); P = load("browser-policy.py")
P.PROXY_KEPT = os.path.join(tempfile.mkdtemp(), "proxy.kept")   # never a stray file on the test machine

print("T1 quiz detection: attempt pages lock, list/submission pages never do")
B = "https://brightspace.usc.edu"
yes = [B + "/d2l/lms/quizzing/user/attempt/quiz_start_frame_auto.d2l?ou=123&isprv=0&drc=0&qi=456&cfql=0&dnb=0",
       B + "/d2l/lms/quizzing/user/attempt/quiz_attempt_page.d2l?ou=123&qi=456&dnb=0",
       B + "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=456&ou=123"]
no = [B + "/d2l/lms/quizzing/user/quizzes_list.d2l?ou=123", B + "/d2l/lms/quizzing/user/quiz_submissions.d2l?qi=456&ou=123",
      B + "/d2l/home/123", "https://www.google.com/search?q=qi=1", B + "/d2l/lms/quizzing/user/attempt/x.d2l?ou=123"]
ok("attempt pages lock") if all(A.is_quiz(u) for u in yes) else bad("an attempt page did not lock")
ok("non-attempt pages never lock") if not any(A.is_quiz(u) for u in no) else bad("a non-attempt page locked")
ok("lock id = ou-qi") if A.lock_id(yes[0]) == "123-456" else bad("lock id " + A.lock_id(yes[0]))
prv = [B + "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=456&ou=123&isprv=1",
       B + "/d2l/lms/quizzing/admin/modify/quiz_preview.d2l?ou=123&qi=456"]
edit = [B + "/d2l/lms/quizzing/admin/modify/quiz_newedit_properties.d2l?ou=123&qi=456"]
ok("TA/staff Preview of a quiz locks too") if all(A.is_quiz(u) for u in prv) else bad("a preview page did not lock")
ok("quiz edit page (no preview) never locks") if not any(A.is_quiz(u) for u in edit) else bad("an edit page locked")
ok("real email accepted") if A.EMAIL_RE.match("you@usc.edu") else bad("email rejected")
ok("a name is not an email") if not A.EMAIL_RE.match("anthony") else bad("name accepted as email")
ok("an email with an apostrophe is accepted (o'brien@...)") if A.EMAIL_RE.match("o'brien@usc.edu") else bad("apostrophe email rejected")
ok("spaces and quotes are still refused") if not A.EMAIL_RE.match("a b@usc.edu") and not A.EMAIL_RE.match('a"b@usc.edu') else bad("bad email accepted")

print("T2 search backstop: AI-answer searches are sent to Google Web; clean ones are left alone")
r = A.rewrite_search
ok("google All -> Web") if r("https://www.google.com/search?q=what+is+gdp") == "https://www.google.com/search?udm=14&q=what+is+gdp" else bad("google All not rewritten")
ok("AI Mode -> Web") if "udm=14" in (r("https://www.google.com/search?udm=50&q=gdp") or "") else bad("AI mode not rewritten")
ok("Web left alone") if r("https://www.google.com/search?udm=14&q=gdp") is None else bad("Web rewritten")
# 27 Oct: more engines that answer with AI -> Google Web (Safari's only layer); other pages on those hosts untouched
for u in ["https://www.ecosia.org/search?q=gdp", "https://www.ecosia.org/chat", "https://yandex.ru/search/?text=gdp", "https://ya.ru/search/?text=gdp",
          "https://www.baidu.com/s?wd=gdp", "https://search.naver.com/search.naver?query=gdp", "https://www.ask.com/web?q=gdp",
          "https://yep.com/web?q=gdp", "https://search.aol.com/aol/search?q=gdp", "https://www.sogou.com/web?query=gdp", "https://www.so.com/s?q=gdp"]:
    ok("AI-answer engine -> Web: " + u.split("/")[2]) if (r(u) or "").startswith("https://www.google.com/search?udm=14") else bad("not rewritten: " + u)
ok("ecosia.org home left alone") if r("https://www.ecosia.org/") is None else bad("ecosia home rewritten")
ok("baidu non-search page left alone") if r("https://www.baidu.com/about") is None else bad("baidu about rewritten")
ok("udm=14 plus a sneaked-in udm=50 -> Web") if "udm=14" in (r("https://www.google.com/search?udm=14&udm=50&q=gdp") or "") else bad("double udm not rewritten")
ok("google.co.uk AI Mode -> Web") if "udm=14" in (r("https://www.google.co.uk/search?udm=50&q=gdp") or "") else bad("co.uk AI mode not rewritten")
ok("google.com.qa AI Mode -> Web") if "udm=14" in (r("https://www.google.com.qa/search?q=gdp&udm=50") or "") else bad("com.qa AI mode not rewritten")
ok("news tab + AI Mode -> Web") if "udm=14" in (r("https://www.google.com/search?tbm=nws&udm=50&q=gdp") or "") else bad("tbm=nws&udm=50 left alone")
ok("images tab + AI Mode -> Web") if "udm=14" in (r("https://www.google.com/search?udm=2&udm=50&q=gdp") or "") else bad("udm=2&udm=50 left alone")
ok("plain news tab left alone") if r("https://www.google.com/search?tbm=nws&q=gdp") is None else bad("tbm=nws rewritten")
ok("Images left alone") if r("https://www.google.com/search?tbm=isch&q=gdp") is None else bad("Images rewritten")
ok("bing -> Web") if (r("https://www.bing.com/search?q=gdp") or "").startswith("https://www.google.com/search?udm=14") else bad("bing not rewritten")
ok("ddg -> Web") if r("https://duckduckgo.com/?q=gdp&ia=chat") else bad("ddg not rewritten")
ok("brightspace left alone") if r(yes[0]) is None else bad("brightspace rewritten")
ok("docs.google left alone") if r("https://docs.google.com/document/d/1") is None else bad("docs rewritten")

print("T3 Firefox session decode (mozlz4 block decompressor + tab URL extraction)")
raw = b'{"windows":[{"tabs":[{"index":1,"entries":[{"url":"' + yes[0].encode() + b'"}]}]}]}'
# hand-build an LZ4 block: one literal run (no matches) — valid per the LZ4 block format
lit = len(raw); tok = bytes([0xF0]) + bytes([255] * ((lit - 15) // 255)) + bytes([(lit - 15) % 255]) if lit >= 15 else bytes([lit << 4])
ok("lz4 literal block decodes") if A.lz4_block(tok + raw) == raw else bad("lz4 decode mismatch")
# a block with a back-reference: "abcd" + copy 4 bytes from offset 4 -> "abcdabcd"
blk = bytes([0x40]) + b"abcd" + bytes([4, 0]) + bytes([0x00])
ok("lz4 match copy decodes") if A.lz4_block(blk).startswith(b"abcdabcd") else bad("lz4 match copy " + repr(A.lz4_block(blk)))
ok("firefox tab urls extracted") if A.firefox_urls(json.loads(raw)) == [yes[0]] else bad("firefox urls " + str(A.firefox_urls(json.loads(raw))))

print("T4 browser policy: lock writes every browser, unlock removes only ours, nothing else touched")
import plistlib
with open(os.path.join(tmp, "com.apple.Other.plist"), "wb") as f: plistlib.dump({"x": 1}, f)
P.lock()
written = [f for f in os.listdir(tmp) if f.endswith(".plist")]
nonours = [f for f in written if f == "com.apple.Other.plist"]
ours = [f for f in written if f != "com.apple.Other.plist"]
ok("every managed browser channel written (>=15) + foreign file untouched") if len(ours) >= 15 and len(nonours) == 1 else bad("files: " + str(sorted(written)))
ok("all channels of Chrome/Edge/Brave covered") if all(x in ours for x in ["com.google.Chrome.plist","com.google.Chrome.beta.plist","com.microsoft.Edge.plist","com.microsoft.Edge.Dev.plist","com.brave.Browser.plist","com.brave.Browser.nightly.plist","com.operasoftware.OperaGX.plist"]) else bad("missing a channel: " + str(sorted(ours)))
with open(os.path.join(tmp, "com.google.Chrome.plist"), "rb") as f: ch = plistlib.load(f)
ok("Chrome: AI off + Web search pinned") if ch["GeminiSettings"] == 1 and ch["GenAiDefaultSettings"] == 2 and "udm=14" in ch["DefaultSearchProviderSearchURL"] else bad("chrome policy wrong")
ok("Chrome: Web allowed beats search blocked") if "google.com/search" in ch["URLBlocklist"] and "google.com/search?udm=14" in ch["URLAllowlist"] else bad("url lists wrong")
with open(os.path.join(tmp, "org.mozilla.firefox.plist"), "rb") as f: ff = plistlib.load(f)
ok("Firefox: filter + AI chat off") if ff["WebsiteFilter"]["Block"] and ff["Preferences"]["browser.ml.chat.enabled"]["Value"] is False else bad("firefox policy wrong")
for fork in ["org.mozilla.librewolf","net.waterfox.waterfox","one.ablaze.floorp","app.zen_browser.zen"]:
    pth = os.path.join(tmp, fork + ".plist")
    okfork = os.path.exists(pth) and plistlib.load(open(pth,"rb"))["WebsiteFilter"]["Block"]
    ok("Firefox fork policed: " + fork) if okfork else bad("fork not policed: " + fork)
P.unlock()
ok("unlock leaves only the foreign file") if os.listdir(tmp) == ["com.apple.Other.plist"] else bad("after unlock: " + str(os.listdir(tmp)))

print("T9 student email: asked once, confirmed by an emailed code (scripted dialogs + fake server)")
class FakeUI:
    def __init__(self, answers): self.answers, self.shown = list(answers), []
    def ask(self, msg, buttons, default="", answer=True):
        self.shown.append(msg)
        return self.answers.pop(0) if self.answers else (None, None)
    def say(self, msg): self.shown.append(msg)
class FakeServer:
    def __init__(self, codes=True, verified=None):
        self.codes, self.verified, self.code, self.calls, self.expire_next = codes, verified, "246810", [], False
    def __call__(self, op, **kw):
        self.calls.append((op, kw))
        if op == "status": return {"status": 200, "student": self.verified, "verified": bool(self.verified), "codes": self.codes}
        if op == "check": return {"status": 200, "name": {"al@usc.edu": "Al Student"}.get(kw["email"])}
        if op == "send": return {"status": 200, "bound": True} if not self.codes else {"status": 200, "sent": True}
        if op == "code":
            if self.expire_next: self.expire_next = False; return {"status": 200, "error": "expired", "resent": True}
            return {"status": 200, "verified": True} if kw["code"] == self.code else {"status": 200, "error": "wrong_code", "tries_left": 4}
S = FakeServer(verified="al@usc.edu"); U = FakeUI([])
r = A.setup_identity(S, U)
ok("already confirmed on the server: no dialog at all") if r == ("al@usc.edu", True) and not U.shown else bad("re-asked: %r %r" % (r, U.shown))
S = FakeServer(); U = FakeUI([])
ok("offline / dialog closed: nothing saved (asks again later)") if A.setup_identity(lambda op, **k: {}, U) is None and not U.shown else bad("offline")
S = FakeServer(); U = FakeUI([("OK", "AL@usc.edu "), ("Yes", ""), ("OK", "000000"), ("OK", "246810")])
r = A.setup_identity(S, U)
ok("typed -> 'Is this you? Al Student' -> wrong code -> right code -> confirmed") if r == ("al@usc.edu", True) and any("Al Student" in m for m in U.shown) and any("wrong" in m for m in U.shown) else bad("happy path %r %r" % (r, U.shown))
S = FakeServer(); U = FakeUI([("OK", "al@usc.eud"), ("Retype", ""), ("OK", "al@usc.edu"), ("Yes", ""), ("OK", "246810")])
r = A.setup_identity(S, U)
ok("typo: 'not on a class list' -> Retype -> right email -> confirmed") if r == ("al@usc.edu", True) and any("not on a LOCKqz class list" in m for m in U.shown) else bad("typo %r" % (r,))
S = FakeServer(); U = FakeUI([("OK", "bo@usc.edu"), ("Use it", ""), ("Change email", ""), ("OK", "al@usc.edu"), ("Yes", ""), ("OK", "246810")])
r = A.setup_identity(S, U)
ok("code never arrives -> Change email -> fixed -> confirmed") if r == ("al@usc.edu", True) else bad("change email %r" % (r,))
S = FakeServer(); S.expire_next = True; U = FakeUI([("OK", "al@usc.edu"), ("Yes", ""), ("OK", "246810"), ("OK", "246810")])
r = A.setup_identity(S, U)
ok("expired code: new one sent automatically, email NOT retyped") if r == ("al@usc.edu", True) and any("expired" in m for m in U.shown) and [c for c in S.calls if c[0] == "check"].__len__() == 1 else bad("expired %r %r" % (r, U.shown))
S = FakeServer(); U = FakeUI([("OK", "al@usc.edu"), ("Yes", ""), ("Send new code", ""), ("OK", "246810")])
r = A.setup_identity(S, U)
ok("Send new code button resends") if r == ("al@usc.edu", True) and [c[0] for c in S.calls].count("send") == 2 else bad("resend %r" % (S.calls,))
S = FakeServer(); U = FakeUI([("OK", "not-an-email"), ("OK", "al@usc.edu"), ("Yes", ""), ("OK", "246810")])
ok("non-email re-asked") if A.setup_identity(S, U) == ("al@usc.edu", True) and "not an email" in U.shown[1] else bad("non-email")
# 25 Oct 2026: the email is asked ONCE; server trouble never pops up a dialog.
saved = []; st = {}
S = FakeServer(); U = FakeUI([("OK", "al@usc.edu"), ("Yes", "")])
S_send = S.__call__
def S500(op, **kw):
    if op == "send": return {"status": 500, "error": "Error: D1_ERROR: daily row write limit"}
    return S_send(op, **kw)
r = A.setup_identity(S500, U, "", saved.append, st)
ok("server error after the email: saved at once, NO error popup, quiet retry") if r is None and saved == ["al@usc.edu"] and st.get("r") == "server" and not any("wrong" in m.lower() or "later" in m.lower() for m in U.shown) else bad("500: %r %r %r" % (r, saved, U.shown))
U = FakeUI([("OK", "246810")])
r = A.setup_identity(S, U, "al@usc.edu", saved.append, st)
ok("retry with the saved email: straight to the code, email NOT asked again") if r == ("al@usc.edu", True) and len(U.shown) == 2 and "6-digit" in U.shown[0] else bad("retry %r %r" % (r, U.shown))
S = FakeServer(); S.calls = []; U = FakeUI([]); st = {}
S_status = S.__call__
def Spend(op, **kw):
    if op == "status": return {"status": 200, "student": "al@usc.edu", "verified": False, "codes": True}
    return S_status(op, **kw)
r = A.setup_identity(Spend, U, "", None, st)
ok("server already holds the (unconfirmed) email: no email dialog, code only") if r is None and st.get("r") == "closed" and len(U.shown) == 1 and "6-digit" in U.shown[0] else bad("server email %r" % (U.shown,))
n_send = [c[0] for c in S.calls].count("send"); U = FakeUI([("OK", "246810")])
r = A.setup_identity(Spend, U, "", None, st)
ok("code still fresh: not resent on the next try") if r == ("al@usc.edu", True) and [c[0] for c in S.calls].count("send") == n_send else bad("resent %r" % (S.calls,))
U = FakeUI([("OK", "al@usc.edu")]); st = {}
r = A.setup_identity(lambda op, **k: {"status": 200, "codes": True} if op == "status" else {}, U, "", saved.append, st)
ok("check unreachable after typing: email kept, no popup") if r is None and saved[-1] == "al@usc.edu" and len(U.shown) == 1 else bad("check down %r %r" % (saved, U.shown))
# Reinstall: the saved proof of a confirmed email confirms the new install - nothing typed at all.
st = {}
r = A.setup_identity(lambda op, **k: {"status": 200, "student": "al@usc.edu", "verified": True, "codes": True, "vtoken": "ab" * 20} if op == "status" else {}, FakeUI([]), "", None, st)
ok("verified status: proof kept") if r == ("al@usc.edu", True) and st.get("vtoken") == "ab" * 20 else bad("vtoken %r" % st)
calls = []
def Srein(op, **kw):
    calls.append(op)
    if op == "status": return {"status": 200, "student": None, "verified": False, "codes": True}
    if op == "token": return {"status": 200, "verified": True, "vtoken": kw["vtoken"]} if kw["vtoken"] == "ab" * 20 and kw["email"] == "al@usc.edu" else {"status": 403, "error": "bad_token"}
    return {"status": 200, "sent": True}
U = FakeUI([])
r = A.setup_identity(Srein, U, "al@usc.edu", None, {"vtoken": "ab" * 20})
ok("reinstall + saved proof: confirmed with NO dialog, no code") if r == ("al@usc.edu", True) and not U.shown and "send" not in calls else bad("reinstall %r %r %r" % (r, U.shown, calls))
st = {"vtoken": "cd" * 20}; U = FakeUI([])
r = A.setup_identity(Srein, U, "al@usc.edu", None, st)
ok("bad proof: dropped, falls back to the code (email still not asked)") if r is None and "vtoken" not in st and len(U.shown) == 1 and "6-digit" in U.shown[0] else bad("bad proof %r %r" % (st, U.shown))
S = FakeServer(codes=False); U = FakeUI([("OK", "al@usc.edu"), ("Yes", "")])
ok("server codes off: roster check only, saved unconfirmed") if A.setup_identity(S, U) == ("al@usc.edu", False) else bad("codes off")
import shutil, subprocess as _sp
if shutil.which("osacompile"):   # macOS only: the real dialog AppleScript must compile
    caught = []
    class _R: returncode = 0; stdout = ""
    real = A.subprocess.run
    A.subprocess.run = lambda args, **kw: (caught.append(args), _R())[1]
    ui = A.MacUI(); ui.ask('Is this you?\n\nAl "Q" Student', ["No, retype", "Yes"], answer=False); ui.ask("Email — é:", ["OK"], "x@usc.edu"); ui.ask("code", ["Change email", "Send new code", "OK"])
    A.subprocess.run = real
    errs = [r.stderr for r in (_sp.run(["osacompile", "-e", a[4], "-o", os.path.join(tmp, "d%d.scpt" % i)], capture_output=True, text=True) for i, a in enumerate(caught)) if r.returncode]
    ok("dialog AppleScript compiles") if len(caught) == 3 and not errs else bad("AppleScript: %r" % errs)
    ok("dialog text passed as arguments, never inside the script") if all('Al "Q"' not in a[4] for a in caught) and caught[0][5:] == ['Is this you?\n\nAl "Q" Student', "", "0", "No, retype", "Yes"] else bad("args: %r" % caught[0][5:])
else:
    print("  skipped: AppleScript compile check (not macOS)")


_section(r'''
print("T10 stale Firefox recovery file: never read unless that browser is running and wrote it since it started")
import time as _t
now = _t.time()
prof = os.path.join(HOME, "Library/Application Support/Firefox/Profiles/abc.default/sessionstore-backups")
os.makedirs(prof, exist_ok=True)
rec = os.path.join(prof, "recovery.jsonlz4")
quiz_session = {"windows": [{"tabs": [{"index": 1, "entries": [{"url": yes[0]}]}]}]}
rawq = json.dumps(quiz_session).encode()
litq = len(rawq)
tokq = bytes([0xF0]) + bytes([255] * ((litq - 15) // 255)) + bytes([(litq - 15) % 255])
with open(rec, "wb") as f: f.write(b"mozLz40\0" + litq.to_bytes(4, "little") + tokq + rawq)
os.utime(rec, (now - 3600, now - 3600))     # left behind by a crash an hour ago
ok("ps etime parsed") if A._etime("01-02:03:04") == 93784 and A._etime("05:06") == 306 else bad("etime parse")
run_none = A.gecko_running(["  10:00 /Applications/Safari.app/Contents/MacOS/Safari"], now)
ok("Firefox not running -> no profile read") if A.gecko_session_files(run_none, lambda b: [rec], os.path.getmtime) == [] else bad("read a profile of a browser that is not running")
run_new = A.gecko_running(["   00:30 /Applications/Firefox.app/Contents/MacOS/firefox"], now)
ok("Firefox running, but this profile is older than the browser -> ignored") if A.gecko_session_files(run_new, lambda b: [rec] if b == "Firefox" else [], os.path.getmtime) == [] else bad("stale profile read")
run_old = A.gecko_running(["01:00:00 /Applications/Firefox.app/Contents/MacOS/firefox"], now)
ok("Firefox running and wrote the file since it started -> read") if A.gecko_session_files(run_old, lambda b: [rec] if b == "Firefox" else [], os.path.getmtime) == [("Firefox", rec)] else bad("live profile not read")
ok("a firefox binary outside an app bundle does not count") if A.gecko_running(["01:00:00 /tmp/firefox"], now) == {} else bad("non-app firefox counted")
ok("a bare process name (ps without paths) still counts") if "Firefox" in A.gecko_running(["01:00:00 firefox"], now) else bad("bare firefox name missed")
class _PS: returncode = 0; stdout = "  4242   00:30 /Applications/Firefox.app/Contents/MacOS/firefox\n"; stderr = ""   # ps -o pid=,etime=,comm=
_real_run, _real_apps = A.subprocess.run, A.running_apps
A.subprocess.run = lambda *a, **k: _PS(); A.running_apps = lambda *a: set()
ok("end to end: crash-left recovery file -> no quiz tab seen") if not [t for t in A.browser_tabs() if A.is_quiz(t[3])] else bad("stale recovery file produced a quiz tab")
os.utime(rec, (_t.time(), _t.time()))   # the running browser just wrote it
ok("end to end: live Firefox session -> quiz tab seen") if [t for t in A.browser_tabs() if A.is_quiz(t[3])] else bad("live Firefox quiz not seen")
A.subprocess.run, A.running_apps = _real_run, _real_apps
''')

_section(r'''
print("T11 leaving is evaluated before present")
SUMM = B + "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=456&ou=123"
SUBM = B + "/d2l/lms/quizzing/user/quiz_submissions_attempt.d2l?qi=456&ou=123&ai=9"
ATT = yes[0]
pres, left = A.classify([SUMM, SUBM])
ok("summary page + submission page -> quiz has been LEFT (not present)") if "123-456" not in pres and "123-456" in left else bad("classify %r %r" % (pres, left))
pres, left = A.classify([ATT, SUBM])
ok("open ATTEMPT + an old submission tab -> still present (no unlock mid-attempt)") if "123-456" in pres and not left else bad("attempt not present %r %r" % (pres, left))
pres, left = A.classify([SUMM])
ok("summary page alone -> present") if pres.get("123-456") == SUMM else bad("summary not present")

''')
_section(r'''
A.dialog = lambda *a, **k: None; A.clipboard = lambda *a, **k: None
A.open_in = lambda app, url: True; A.app_installed = lambda app: app == "Google Chrome"   # never a real browser from a test
class FakeHelper:
    """Stands in for the root helper: records calls, scripted failures, scripted status."""
    def __init__(self): self.calls, self.fail_unlock, self.status = [], 0, {"state": "unlocked"}
    def __call__(self, path, body=None, timeout=90):
        self.calls.append((path, body))
        if path == "/lock": self.status = {"state": "locked", "quiz_id": body["quiz_id"]}; return {"ok": True, "state": "locked"}
        if path == "/unlock":
            if self.fail_unlock: self.fail_unlock -= 1; raise OSError("helper busy")
            self.status = {"state": "unlocked"}; return {"ok": True, "state": "unlocked"}
        if path == "/password": return {"password": "PW"}
        if path == "/status": return dict(self.status)
        return {"ok": True}
def agent():
    g = A.Agent(); h = FakeHelper(); g.helper = h; g.verified = True
    g.ready_told = True   # the one-time ready notice asks the helper for /verify status: kept out of these call logs
    return g, h
tab = lambda u: ("Google Chrome", 0, 0, u)
def T(g, tabs):
    """One agent tick with the given open tabs (works with any Agent.tick signature)."""
    A.browser_tabs = lambda: list(tabs); A.developer_mode = lambda: False
    g.tick()

''')
_section(r'''
SUMM = B + "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=456&ou=123"
SUBM = B + "/d2l/lms/quizzing/user/quiz_submissions_attempt.d2l?qi=456&ou=123&ai=9"
ATT = yes[0]; import time as _t
g, h = agent()
T(g, [tab(ATT)])
ok("attempt page -> locked") if g.locked and g.quiz == "123-456" else bad("did not lock")
T(g, [tab(SUMM), tab(SUBM)])
unl = [b for (p, b) in h.calls if p == "/unlock"]
ok("submission page shows (summary tab still open) -> unlocked at once, reason quiz_submitted") if not g.locked and unl and unl[-1]["reason"] == "quiz_submitted" else bad("still locked after submit: %r" % (h.calls[-3:],))
n = len(h.calls); T(g, [tab(SUMM), tab(SUBM)])
ok("no re-lock flapping while the submission page stays open") if not any(p == "/lock" for (p, _) in h.calls[n:]) else bad("re-locked after submit")
''')

_section(r'''
print("T12b an attempt turned in is over: a later visit to the exam's start page starts fresh (24 Nov)")
g, h = agent()
T(g, [tab(ATT)]); T(g, [tab(SUBM)])   # the turned-in page takes the attempt page's place in the same tab
ok("turned in, AI back -> the attempt seen is over") if not g.locked and g.seen.get("123-456", {}).get("attempt") is False else bad("seen %r" % g.seen)
T(g, [tab(SUMM)])                     # later: back on the exam's start page, to look at the score
ok("revisit: locked, and nothing of an attempt seen during this lock") if g.locked and g.seen_for("123-456") == {"sub": False, "attempt": False} else bad("seen_for %r" % g.seen_for("123-456"))
g.missing_since = _t.time() - A.GRACE - 1; T(g, [("Google Chrome", 0, 0, "https://example.com/")])
u = [b for (p, b) in h.calls if p == "/unlock"][-1]
ok("... leaving it: the ask says no attempt (the server ends it at once)") if u["seen"] == {"sub": False, "attempt": False} else bad("ask %r" % u)
g, h = agent(); real = h
def held(path, body=None, timeout=90):
    if path == "/unlock": real.calls.append((path, body)); return {"ok": False, "state": "locked", "pending": "brightspace"}
    return real(path, body, timeout)
g.helper = held
T(g, [tab(ATT)]); g.missing_since = _t.time() - A.GRACE - 1; T(g, [("Google Chrome", 0, 0, "https://example.com/")])
ok("left mid-attempt and held: the attempt seen stays (a return to the start page is still that attempt)") if g.seen.get("123-456", {}).get("attempt") is True else bad("seen %r" % g.seen)
g.helper = real; g.pending = None
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_reason": "quiz_submitted", "capped_at": _t.time()}
g.last_check = 0; T(g, [])
ok("... then Brightspace says it was turned in (the server's release): over") if g.seen.get("123-456", {}).get("attempt") is False else bad("seen %r" % g.seen)
''')

_section(r'''
print("T12 a failed unlock is retried until the helper confirms")
g, h = agent()
T(g, [tab(ATT)])
h.fail_unlock = 1
T(g, [tab(SUBM)])
ok("unlock failed -> kept as pending") if not g.locked and g.pending == ("123-456", "quiz_submitted") else bad("pending not kept: %r" % (g.pending,))
g.pending_try = 0; T(g, [])
ok("next try succeeds -> pending cleared, helper unlocked") if g.pending is None and h.status["state"] == "unlocked" else bad("pending not retried: %r %r" % (g.pending, h.status))
g, h = agent()
h.status = {"state": "locked", "quiz_id": "123-456"}   # helper still locked, agent thinks it is not
g.last_check = 0; T(g, [])
ok("unlocked agent sees a locked helper -> adopts the lock") if g.locked and g.quiz == "123-456" else bad("did not adopt")
g.missing_since = _t.time() - A.GRACE - 1; T(g, [("Google Chrome", 0, 0, "https://example.com/")])
ok("no quiz open -> helper unlocked after the grace period (reason quiz_left)") if not g.locked and h.status["state"] == "unlocked" and h.calls[-2][1]["reason"] in ("quiz_left",) else bad("adopted lock not released: %r" % (h.calls[-3:],))
''')

_section(r'''
print("T12h the quiz password is entered by LOCKqz only (Chrome, Brave, Edge): never shown, never copied")
import urllib.parse as _up
msgs = []; clips = []; sets = []; opens = []; inst = {"Google Chrome"}
A.dialog = lambda m, *a, **k: msgs.append(m); A.clipboard = lambda t, *a, **k: clips.append(t)
A.set_tab_url = lambda app, wi, ti, url, *k: sets.append((app, wi, ti, url))
A.open_in = lambda app, url: (opens.append((app, url)), True)[1]; A.app_installed = lambda app: app in inst
never = lambda pw="LQ-AB12CD34": not clips and not any(pw in m for m in msgs)
class HP(FakeHelper):
    def __call__(self, path, body=None, timeout=90):
        if path == "/password": self.calls.append((path, body)); return {"password": "LQ-AB12CD34"}
        return FakeHelper.__call__(self, path, body, timeout)
def hagent():
    g = A.Agent(); h = HP(); g.helper = h; g.verified = True; g.ready_told = True; return g, h
g, h = hagent(); T(g, [tab(SUMM)])
ok("Chrome: locked; the lock note says LOCKqz enters the password and does not show it; nothing copied") if g.locked and g.hand and len(msgs) == 1 and "enters the quiz password for you" in msgs[0] and "LQ-AB12CD34" not in msgs[0] and not clips else bad("msgs %r clips %r" % (msgs, clips))
T(g, [tab(SUMM)])
want = SUMM + "#lqz=" + _up.quote("LQ-AB12CD34", safe="")
ok("the next look hands it to the quiz tab in its address") if sets and sets[-1] == ("Google Chrome", 0, 0, want) else bad("sets %r" % (sets,))
n = len(sets); T(g, [tab(want)])
ok("not handed again within 3 s") if len(sets) == n else bad("sets %r" % (sets[n:],))
ok("a tab carrying LOCKqz's own #lqz part is still this quiz (stays locked, same quiz)") if g.locked and g.quiz == "123-456" and "#" not in (g.url or "") else bad("locked %r quiz %r url %r" % (g.locked, g.quiz, g.url))
pwasks = [b for (p, b) in h.calls if p == "/password"]
ok("the address LOCKqz sends on never carries the #lqz part") if all("#" not in (b or {}).get("url", "") for b in pwasks) else bad("asks %r" % (pwasks,))
T(g, [tab(SUMM + "#lqz-got")])
ok("the browser answered #lqz-got: it has the password; nothing shown") if g.hand["got"] and not g.hand["in"] and len(msgs) == 1 and not clips else bad("hand %r" % (g.hand,))
n = len(sets); g.hand["sent"] = 0; T(g, [tab(SUMM + "#lqz-got")])
ok("... and it is not handed over again") if len(sets) == n else bad("sets %r" % (sets[n:],))
T(g, [tab(SUMM + "#lqz-in")])
ok("#lqz-in: the password is in the page's box; never shown, never copied") if g.hand["in"] and len(msgs) == 1 and not clips else bad("hand %r msgs %r" % (g.hand, msgs))
g.hand["seen"] -= 1000; T(g, [tab(SUMM + "#lqz-in")])
ok("... also not later") if len(msgs) == 1 and not clips else bad("msgs %r" % (msgs,))

msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []; inst |= {"Brave Browser"}
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)])
g.hand["seen"] -= A.HAND_WAIT - 5; T(g, [tab(want)])
ok("no answer yet, under 30 s: still nothing shown") if not clips and len(msgs) == 1 and not opens else bad("msgs %r" % (msgs,))
g.hand["seen"] -= 10; T(g, [tab(want)])
ok("no answer for 30 s (Chrome without the extension): never shown nor copied; the quiz opens in the next browser (Brave)") if never() and opens == [("Brave Browser", SUMM)] and any("could not enter the quiz password in Google Chrome" in m and "opened in Brave Browser" in m for m in msgs) else bad("msgs %r clips %r opens %r" % (msgs, clips, opens))
ok("... and the password is taken out of Chrome's address (no reload: an empty # part)") if sets and sets[-1] == ("Google Chrome", 0, 0, SUMM + "#") else bad("sets %r" % (sets[-2:],))
n = len(sets); T(g, [tab(SUMM + "#")]); T(g, [tab(SUMM)])
ok("... Chrome is not handed it again") if len(sets) == n and never() else bad("clips %r sets %r" % (clips, sets[n:]))
g.hand["sent"] = 0; T(g, [tab(SUMM), ("Brave Browser", 0, 0, SUMM)])
ok("... the quiz's page in Brave is handed it") if sets[-1] == ("Brave Browser", 0, 0, want) and never() else bad("sets %r" % (sets[-2:],))
inst -= {"Brave Browser"}
msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)]); g.hand["seen"] -= A.HAND_WAIT + 1; T(g, [tab(want)])
ok("no answer and no other browser: told to quit Chrome and open the quiz again; nothing shown, nothing opened") if never() and not opens and any("could not enter the quiz password in Google Chrome" in m and "Quit it" in m for m in msgs) else bad("msgs %r opens %r" % (msgs, opens))
T(g, [tab(SUMM)]); T(g, [tab(SUMM)])
ok("... told once") if sum("Quit it" in m for m in msgs) == 1 else bad("msgs %r" % (msgs,))

msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM + "#lqz-got")])
g.hand["seen"] -= A.HAND_FILL_WAIT - 5; T(g, [tab(SUMM + "#lqz-got")])
ok("the browser has it but the page shows no password box, under 75 s: nothing said") if never() and len(msgs) == 1 else bad("msgs %r" % (msgs,))
g.hand["seen"] -= 10; T(g, [tab(SUMM + "#lqz-got")])
ok("no password box for 75 s: told once where LOCKqz enters it; the password never shown nor copied") if never() and sum("start page" in m for m in msgs) == 1 else bad("msgs %r clips %r" % (msgs, clips))
T(g, [tab(SUMM + "#lqz-got")]); T(g, [tab(SUMM + "#lqz-in")])
ok("the box turned up afterwards and was filled; told only once") if g.hand["in"] and sum("start page" in m for m in msgs) == 1 and never() else bad("hand %r" % (g.hand,))

msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []
g, h = hagent(); T(g, [("Safari", 0, 0, SUMM)]); T(g, [("Safari", 0, 0, SUMM)])
ok("Safari: never shown nor copied; the quiz opens in Chrome (no password in that address), Safari's tab is left alone") if g.hand and never() and opens == [("Google Chrome", SUMM)] and not sets else bad("msgs %r sets %r opens %r" % (msgs, sets, opens))
ok("... the student is told once, with the lock note: take the quiz in Chrome") if sum("opened in Google Chrome" in m and "Take the quiz in Google Chrome" in m for m in msgs) == 1 and msgs[-1].startswith("AI is locked") else bad("msgs %r" % (msgs,))
T(g, [("Safari", 0, 0, SUMM)])
ok("... not opened again at once (a sign-in page may come first)") if len(opens) == 1 else bad("opens %r" % (opens,))
T(g, [("Safari", 0, 0, SUMM), tab(SUMM)]); T(g, [("Safari", 0, 0, SUMM), tab(SUMM)])
ok("... the quiz's page in Chrome is handed the password") if sets and sets[-1] == ("Google Chrome", 0, 0, want) and never() else bad("sets %r" % (sets,))
T(g, [("Safari", 0, 0, SUMM), tab(SUMM + "#lqz-in")])
ok("... and entered there; nothing ever shown") if g.hand["in"] and never() else bad("hand %r" % (g.hand,))
msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []
g, h = hagent(); T(g, [("Safari", 0, 0, SUMM)]); T(g, [("Safari", 0, 0, SUMM)]); g.hand["moved_at"] -= A.MOVE_AGAIN + 1; T(g, [("Safari", 0, 0, SUMM)])
ok("still only in Safari after the wait (signed out of Brightspace in Chrome): opened again") if opens == [("Google Chrome", SUMM)] * 2 else bad("opens %r" % (opens,))
for _ in range(5): g.hand["moved_at"] -= A.MOVE_AGAIN + 1; T(g, [("Safari", 0, 0, SUMM)])
ok("... at most 3 times, then told once where to open it") if len(opens) == A.MOVE_MAX and sum("Open the quiz in Google Chrome" in m for m in msgs) == 1 and never() else bad("opens %r msgs %r" % (opens, msgs))
msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []
g, h = hagent(); T(g, [("firefox", -1, -1, SUMM)]); T(g, [("firefox", -1, -1, SUMM)])
ok("Firefox: never shown nor copied; the quiz opens in Chrome") if g.hand and never() and opens == [("Google Chrome", SUMM)] and not sets else bad("msgs %r sets %r opens %r" % (msgs, sets, opens))
msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []; inst.clear()
g, h = hagent(); T(g, [("Safari", 0, 0, SUMM)]); T(g, [("Safari", 0, 0, SUMM)])
ok("no Chrome, Brave or Edge installed: told to open it in Chrome (where to get it); nothing shown, nothing opened") if never() and not opens and any("google.com/chrome" in m for m in msgs) else bad("msgs %r opens %r" % (msgs, opens))
inst |= {"Google Chrome"}; T(g, [("Safari", 0, 0, SUMM)])
ok("... Chrome installed a moment later: the quiz opens there") if opens == [("Google Chrome", SUMM)] else bad("opens %r" % (opens,))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(ATT)]); T(g, [tab(ATT)])
ok("inside the attempt nothing is handed over and nothing is shown") if not sets and not clips else bad("sets %r clips %r" % (sets, clips))
ok("strip_hand: only LOCKqz's own part is removed") if A.strip_hand(SUMM + "#lqz-in") == SUMM and A.strip_hand(SUMM + "#top") == SUMM + "#top" and A.strip_hand(SUMM) == SUMM else bad("strip_hand")
msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []
g, h = hagent(); T(g, [("Microsoft Edge", 0, 0, SUMM)]); T(g, [("Microsoft Edge", 0, 0, SUMM)])
ok("Edge: handed to the quiz tab like Chrome") if g.hand and never() and sets and sets[-1][0] == "Microsoft Edge" and not opens else bad("msgs %r sets %r" % (msgs, sets))
import importlib.util as _iu
_ps = _iu.spec_from_file_location("lqz_policy_h", os.path.join(os.path.dirname(os.path.abspath(A.__file__)), "browser-policy.py")); _P = _iu.module_from_spec(_ps); _ps.loader.exec_module(_P)
ok("the managed list carries LOCKqz's extension for Chrome, Brave and Edge only") if _P.chromium_policy("com.google.Chrome").get("ExtensionInstallForcelist") == [_P.PW_EXT_FORCE] and _P.chromium_policy("com.brave.Browser.beta").get("ExtensionInstallForcelist") == [_P.PW_EXT_FORCE] and _P.chromium_policy("com.microsoft.Edge").get("ExtensionInstallForcelist") == [_P.PW_EXT_FORCE] and "ExtensionInstallForcelist" not in _P.chromium_policy("com.vivaldi.Vivaldi") else bad("forcelist")
ok("no browser history is saved during the quiz (the handed address is kept nowhere)") if all(_P.chromium_policy(d).get("SavingBrowserHistoryDisabled") is True for d in ("com.google.Chrome", "com.brave.Browser", "com.microsoft.Edge")) else bad("history")
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [("Brave Browser", 0, 0, SUMM)]); T(g, [("Brave Browser", 0, 0, SUMM)])
ok("Brave: handed to the quiz tab like Chrome") if g.hand and not clips and sets and sets[-1][0] == "Brave Browser" else bad("hand %r sets %r" % (g.hand, sets))
ok("a browser with no managed extensions gets no empty list") if "ExtensionInstallForcelist" not in _P.merge_chromium({}, _P.chromium_policy("com.vivaldi.Vivaldi")) and _P.merge_chromium({"ExtensionInstallForcelist": ["x;y"]}, _P.chromium_policy("com.vivaldi.Vivaldi"))["ExtensionInstallForcelist"] == ["x;y"] and _P.merge_chromium({"ExtensionInstallForcelist": ["x;y"]}, _P.chromium_policy("com.microsoft.Edge"))["ExtensionInstallForcelist"] == ["x;y", _P.PW_EXT_FORCE] else bad("merge forcelist")
_pe, _pc = _P.chromium_policy("com.microsoft.Edge"), _P.chromium_policy("com.google.Chrome")
ok("Edge: Copilot actions + browsing with Copilot + Web Remix + AI history search off, Copilot browser use blocked everywhere (own list copy)") if _pe.get("CopilotCoworkToolActionsEnabled") is False and _pe.get("AllowBrowsingWithCopilot") is False and _pe.get("RemixAvailability") == 0 and _pe.get("EdgeHistoryAISearchEnabled") is False and _pe.get("CopilotBrowserUseBlockList") == ["*"] and _pe["CopilotBrowserUseBlockList"] is not _P.EDGE_AI_OFF["CopilotBrowserUseBlockList"] else bad("edge ai switches")
ok("Chrome: talk to type, Find and Fill with Gemini, Indigo off; no Edge-only switches") if _pc.get("VoiceTypingSettings") == 2 and _pc.get("FindAndFillWithGeminiSettings") == 2 and _pc.get("Indigo") == 2 and "RemixAvailability" not in _pc and "CopilotBrowserUseBlockList" not in _pc else bad("chrome per-feature")
print("T12i the hand-over reaches every open start page of the quiz, and only the tab it was read from")
msgs[:] = []; clips[:] = []; sets[:] = []; exps = []
A.set_tab_url = lambda app, wi, ti, url, *k: (sets.append((app, wi, ti, url)), exps.append(k[0] if k else None))
two = lambda f0="", f1="": [("Google Chrome", 0, 0, SUMM + f0), ("Google Chrome", 1, 3, SUMM + f1)]
g, h = hagent(); T(g, two()); T(g, two())
ok("the quiz open in two tabs: both are handed the password") if ("Google Chrome", 0, 0, want) in sets and ("Google Chrome", 1, 3, want) in sets else bad("sets %r" % (sets,))
ok("... each tab only if it still shows the address that was read") if exps and all(e == SUMM for e in exps) else bad("expect %r" % (exps,))
T(g, two("#lqz-in", want[len(SUMM):]))
ok("one tab answered #lqz-in, the other has not: not entered yet") if not g.hand["in"] and g.hand["got"] else bad("hand %r" % (g.hand,))
n = len(sets); g.hand["sent"] = 0; T(g, two("#lqz-in", want[len(SUMM):]))
ok("... the other tab is handed it again, the first one is left alone") if sets[n:] == [("Google Chrome", 1, 3, want)] else bad("sets %r" % (sets[n:],))
T(g, two("#lqz-in", "#lqz-in"))
ok("both tabs answered #lqz-in: entered, nothing shown or copied") if g.hand["in"] and not clips and len(msgs) == 1 else bad("hand %r msgs %r" % (g.hand, msgs))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, two()); T(g, two("#lqz-in", ""))
g.hand["seen"] -= A.HAND_FILL_WAIT + 1; T(g, two("#lqz-in", ""))
ok("a second tab that never takes it: after 75 s told once where to go; the password never shown nor copied") if never() and sum("start page" in m for m in msgs) == 1 else bad("clips %r msgs %r" % (clips, msgs))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM + "#d2l_content")]); T(g, [tab(SUMM + "#d2l_content")])
ok("a quiz address with its own # part (Skip to main content) is handed the password without it") if sets and sets[-1] == ("Google Chrome", 0, 0, want) else bad("sets %r" % (sets,))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM + "#lqz-in")]); T(g, [tab(SUMM + "#lqz-in")])
ok("a tab still showing #lqz-in from before (Chrome restarted, its tabs restored): handed the password anyway") if sets and sets[-1] == ("Google Chrome", 0, 0, want) and not g.hand["in"] else bad("hand %r sets %r" % (g.hand, sets))
T(g, [tab(SUMM + "#lqz-in")])
ok("... and it counts once this password was handed to it") if g.hand["in"] and not clips else bad("hand %r" % (g.hand,))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)]); T(g, [tab(SUMM + "#lqz-in")])
first_in = g.hand["in"]
g.pw_reply({"password": "LQ-ZZ99YY88"}, _t.time()); T(g, [tab(SUMM + "#lqz-in")])
want2 = SUMM + "#lqz=" + _up.quote("LQ-ZZ99YY88", safe="")
ok("a changed password is handed over again, though the tab still says #lqz-in for the old one") if first_in and sets[-1] == ("Google Chrome", 0, 0, want2) and not g.hand["in"] else bad("hand %r sets %r" % (g.hand, sets[-2:]))
T(g, [tab(SUMM + "#lqz-in")])
ok("... entered once the tab answers for the new one; still nothing shown") if g.hand["in"] and g.hand["pw"] == "LQ-ZZ99YY88" and not clips else bad("hand %r clips %r" % (g.hand, clips))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)]); T(g, [tab(SUMM + "#lqz-got")])
g.hand["seen"] -= A.HAND_WAIT + 10; g.hand["sent"] = 0
T(g, [tab(SUMM + "#lqz-got"), ("Google Chrome", 0, 1, SUMM)])
ok("the extension has answered: a tab opened after 30 s is still handed the password") if sets[-1] == ("Google Chrome", 0, 1, want) and not clips else bad("sets %r clips %r" % (sets[-2:], clips))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)]); T(g, [tab(SUMM + "#lqz-in")])
was_in = g.hand["in"]; n = len(sets)
T(g, [])                                    # Chrome quit: no tabs for a moment
T(g, [tab(SUMM + "#lqz-in")])               # ... and reopened with its tabs restored (the address as before, the box empty)
ok("Chrome quit and reopened during the quiz: the restored quiz page is handed the password again") if was_in and g.locked and sets[n:] == [("Google Chrome", 0, 0, want)] and not g.hand["in"] else bad("hand %r sets %r" % (g.hand, sets[n:]))
T(g, [tab(SUMM + "#lqz-in")])
ok("... and entered once it answers; nothing shown") if g.hand["in"] and not clips else bad("hand %r clips %r" % (g.hand, clips))
msgs[:] = []; clips[:] = []; sets[:] = []; opens[:] = []
g, h = hagent(); T(g, [tab(SUMM), ("Safari", 0, 0, SUMM)]); T(g, [tab(SUMM), ("Safari", 0, 0, SUMM)])
ok("the quiz also open in Safari: handed in Chrome only; nothing shown, nothing opened, Safari's tab left alone") if g.quiz_app == "Google Chrome" and never() and not opens and sets and all(x[0] == "Google Chrome" for x in sets) else bad("app %r clips %r msgs %r" % (g.quiz_app, clips, msgs))
msgs[:] = []; clips[:] = []; sets[:] = []
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)]); T(g, [tab(SUMM + "#lqz-in")])
was_in, c0 = g.hand["in"], list(clips)
T(g, [tab(SUMM + "#lqz-in"), ("firefox", -1, -1, SUMM)])
ok("entered in Chrome, then the quiz opened in Firefox too: nothing shown or copied") if was_in and not c0 and never() else bad("in %r clips %r" % (was_in, clips))
msgs[:] = []; clips[:] = []; sets[:] = []
A.set_tab_url = lambda app, wi, ti, url, *k: (sets.append((app, wi, ti, url)), False)[1]   # the tab moved: nothing was set
g, h = hagent(); T(g, [tab(SUMM)]); T(g, [tab(SUMM)])
ok("a hand-over that did not reach the tab (it moved) is not counted as handed") if sets and not g.hand.get("handed") else bad("hand %r" % (g.hand,))
A.set_tab_url = lambda app, wi, ti, url, *k: (sets.append((app, wi, ti, url)), exps.append(k[0] if k else None))
import shutil as _sh, subprocess as _sp, json as _js
if _sh.which("node"):
    import importlib.util as _iu2   # a fresh copy of the agent: this section has put a stand-in in A.set_tab_url
    _sp2 = _iu2.spec_from_file_location("lqz_agent_fresh", A.__file__); A2 = _iu2.module_from_spec(_sp2); _sp2.loader.exec_module(A2)
    _q = []; A2.osa = lambda js, *a, **k: (_q.append(js), "ok")[1]
    A2.set_tab_url("Google Chrome", 1, 0, SUMM + "#lqz=X", SUMM + "#lqz-got"); A2.set_tab_url("Google Chrome", 1, 0, "about:blank")
    # The script that would go to osascript, run against a stand-in browser: windows()[1].tabs()[0].
    fake = ("function Application(n){return{windows:function(){return W.map(function(w){return{tabs:function(){return w.map(function(c){"
            "var o={};Object.defineProperty(o,'url',{get:function(){return function(){return c.u;};},set:function(v){c.u=v;c.set=true;}});return o;});}};});}};}")
    def jx(code, wins):
        r = _sp.run(["node", "-e", "var W=%s;%s;var r=%s;console.log(JSON.stringify({r:r,W:W}))" % (_js.dumps(wins), fake, code)], capture_output=True, text=True, timeout=30)
        return _js.loads(r.stdout or "{}")
    a = jx(_q[0], [[{"u": "https://x/notes"}], [{"u": SUMM + "#lqz-got"}]])
    ok("set_tab_url: the tab that still shows the quiz is sent on") if a.get("r") == "ok" and a["W"][1][0]["u"] == SUMM + "#lqz=X" else bad("jxa %r" % (a,))
    b = jx(_q[0], [[{"u": SUMM}], [{"u": "https://docs.google.com/notes"}]])
    ok("set_tab_url: windows reordered since the read -> the tab now at that place is left alone") if b.get("r") == "moved" and not b["W"][1][0].get("set") and b["W"][1][0]["u"] == "https://docs.google.com/notes" else bad("jxa %r" % (b,))
    c = jx(_q[1], [[{"u": "x"}], [{"u": "https://chatgpt.com/"}]])
    ok("set_tab_url without an address to check: sent as before") if c.get("r") == "ok" and c["W"][1][0]["u"] == "about:blank" else bad("jxa %r" % (c,))
else:
    print("  skipped: node not installed (set_tab_url's script check)")
A.dialog = lambda *a, **k: None; A.clipboard = lambda *a, **k: None; A.set_tab_url = lambda *a, **k: None
''')

_section(r'''
print("T13 3-hour cap: the agent never re-locks the quiz the cap released")
g, h = agent()
T(g, [tab(ATT)])
h.status = {"state": "unlocked", "capped_quiz": "123-456"}   # helper hit its hard max
g.last_check = 0; T(g, [tab(ATT)])
ok("cap seen -> agent unlocked, no /lock sent") if not g.locked and not any(p == "/lock" for (p, _) in h.calls[1:]) else bad("re-locked after cap: %r" % (h.calls,))
for _ in range(3): g.last_check = 0; T(g, [tab(ATT)])
ok("quiz still open after the cap -> stays unlocked") if not g.locked and sum(1 for (p, _) in h.calls if p == "/lock") == 1 else bad("cap re-lock")
g.capped["123-456"] = _t.time() - A.GRACE - 1; h.status = {"state": "unlocked"}
T(g, []); T(g, [tab(ATT)])
ok("after the quiz page is gone, a new attempt locks normally") if g.locked else bad("never locks again after a cap")
''')

_section(r'''
print("T14 browser policy keeps the student's/MDM's own policies and blocks AI paths")
pd, bk = tempfile.mkdtemp(), tempfile.mkdtemp()
P.DIR, P.BACKUP = pd, bk
mine = {"HomepageLocation": "https://usc.edu", "URLBlocklist": ["badsite.example"], "ExtensionInstallForcelist": ["abc;https://x"],
        "ExtensionInstallAllowlist": ["aiextension"]}
with open(os.path.join(pd, "com.google.Chrome.plist"), "wb") as f: plistlib.dump(mine, f)
orig = open(os.path.join(pd, "com.google.Chrome.plist"), "rb").read()
P.lock()
ch = plistlib.load(open(os.path.join(pd, "com.google.Chrome.plist"), "rb"))
ok("their keys kept during the quiz, ours added") if ch.get("HomepageLocation") == "https://usc.edu" and ch.get("GeminiSettings") == 1 and "badsite.example" in ch["URLBlocklist"] and "google.com/search" in ch["URLBlocklist"] else bad("merge wrong: %r" % ch)
ok("force-installed extensions untouched (never uninstalled); their allowlist replaced by the fixed safe list for the quiz only") if ch.get("ExtensionInstallForcelist") == ["abc;https://x", P.PW_EXT_FORCE] and ch.get("ExtensionInstallAllowlist") == P.SAFE_EXTENSIONS and "aiextension" not in ch["ExtensionInstallAllowlist"] else bad("extension keys wrong")
ok("blocklist path entries enforced in Chrome (huggingface.co/chat)") if "huggingface.co/chat" in ch["URLBlocklist"] else bad("path entry missing")
ff = plistlib.load(open(os.path.join(pd, "org.mozilla.firefox.plist"), "rb"))
ok("... and in Firefox (one pattern, as on Windows)") if "*://*.huggingface.co/chat*" in ff["WebsiteFilter"]["Block"] and "*://huggingface.co/chat*" not in ff["WebsiteFilter"]["Block"] else bad("firefox path entry missing")
ok("Firefox never gets ExtensionSettings '*' blocked (it would uninstall every add-on)") if "ExtensionSettings" not in ff else bad("Firefox ExtensionSettings set")
m1 = os.path.getmtime(os.path.join(pd, "com.google.Chrome.plist")); _t.sleep(0.05); P.lock()
ok("re-applying an unchanged policy does not rewrite the file") if os.path.getmtime(os.path.join(pd, "com.google.Chrome.plist")) == m1 else bad("rewrote unchanged policy")
ok("unlock succeeds") if P.unlock() else bad("unlock reported failure")
ok("their Chrome policy restored byte-for-byte") if open(os.path.join(pd, "com.google.Chrome.plist"), "rb").read() == orig else bad("their policy not restored")
ok("nothing of ours left, backups cleaned") if os.listdir(pd) == ["com.google.Chrome.plist"] and (not os.path.exists(bk) or os.listdir(bk) == []) else bad("left: %r %r" % (os.listdir(pd), os.listdir(bk) if os.path.exists(bk) else None))
os.environ.pop("LOCKQZ_FF_IDS", None)
apps = os.path.join(HOME, "Applications", "Evil.app", "Contents"); os.makedirs(os.path.join(apps, "MacOS"), exist_ok=True)
open(os.path.join(apps, "MacOS", "firefox"), "w").close()
with open(os.path.join(apps, "Info.plist"), "wb") as f: plistlib.dump({"CFBundleIdentifier": "../../../../tmp/lockqz-pwn"}, f)
ids = P.firefox_family_ids()
ok("bundle ids come from the fixed list only (a planted app cannot steer root's writes)") if ids == sorted(P.GECKO) else bad("ids: %r" % ids)
ok("a path-like id is never accepted") if not P.ID_RE.fullmatch("../../etc/x") and not P.ID_RE.fullmatch("a/b.c") else bad("ID_RE too loose")
''')

_section(r'''
print("T15 round-2 coverage: blocklist mirrored into the browsers, Brave Tor/VPN, Firefox Smart Window + VPN, Office Copilot")
pd, bk = tempfile.mkdtemp(), tempfile.mkdtemp()
P.DIR, P.BACKUP = pd, bk
os.environ["LOCKQZ_FF_IDS"] = "org.mozilla.firefox"
hosts = P.host_entries(); paths = P.path_entries()
ok("blocklist read: %d hosts + %d path entries" % (len(hosts), len(paths))) if len(hosts) > 250 and "gauthmath.com" in hosts and "github.com/copilot" in paths else bad("host/path split wrong: %d %r" % (len(hosts), paths))
ok("no path entry and no comment in the host list") if not [h for h in hosts if "/" in h or h.startswith("#")] else bad("bad host entries")
theirs_ff = {"AIControls": {"Translations": {"Value": "blocked", "Locked": True}}, "DisableTelemetry": True}
with open(os.path.join(pd, "org.mozilla.firefox.plist"), "wb") as f: plistlib.dump(theirs_ff, f)
theirs_off = {"OfficeAutoSignIn": True, "OfficeExperiencesAnalyzingContentPreference": True}
with open(os.path.join(pd, "com.microsoft.office.plist"), "wb") as f: plistlib.dump(theirs_off, f)
ff_orig = open(os.path.join(pd, "org.mozilla.firefox.plist"), "rb").read(); off_orig = open(os.path.join(pd, "com.microsoft.office.plist"), "rb").read()
ok("lock succeeds") if P.lock() else bad("lock failed")
ch = plistlib.load(open(os.path.join(pd, "com.google.Chrome.plist"), "rb"))
ok("Chrome URLBlocklist: every blocklist host + path, under the 1000 limit") if all(h in ch["URLBlocklist"] for h in hosts) and all(x in ch["URLBlocklist"] for x in paths) and len(ch["URLBlocklist"]) <= 1000 else bad("URLBlocklist incomplete (%d)" % len(ch["URLBlocklist"]))
ok("Chrome: no notes host blocked (docs.google.com, m365.cloud.microsoft)") if not [x for x in ch["URLBlocklist"] if x in ("google.com", "docs.google.com", "m365.cloud.microsoft", "github.com", "office.com")] else bad("notes host in URLBlocklist")
ok("Chrome: only the fixed safe extensions stay on (password managers, Docs Offline, Zotero)") if ch["ExtensionInstallAllowlist"] == P.SAFE_EXTENSIONS and ch["ExtensionInstallBlocklist"] == ["*"] else bad("extension allowlist wrong: %r" % ch.get("ExtensionInstallAllowlist"))
ok("Chrome: DuckDuckGo no-AI site allowed, AI Mode links blocked") if "noai.duckduckgo.com" in ch["URLAllowlist"] and "google.com/ai" in ch["URLBlocklist"] and "duckduckgo.com" in ch["URLBlocklist"] else bad("ddg/ai-mode lists wrong")
ok("Chrome: proxy forced direct (network works without it)") if ch.get("ProxyMode") == "direct" else bad("ProxyMode missing")
br = plistlib.load(open(os.path.join(pd, "com.brave.Browser.plist"), "rb"))
ok("Brave: Leo, Tor windows and Brave VPN off") if br.get("BraveAIChatEnabled") is False and br.get("TorDisabled") is True and br.get("BraveVPNDisabled") is True else bad("brave policy wrong")
ok("Chrome gets no Brave-only keys") if "TorDisabled" not in ch else bad("TorDisabled on Chrome")
ff = plistlib.load(open(os.path.join(pd, "org.mozilla.firefox.plist"), "rb"))
ok("Firefox: chatbot + Smart Window blocked (AIControls), never Default") if ff["AIControls"]["SidebarChatbot"] == {"Value": "blocked", "Locked": True} and ff["AIControls"]["SmartWindow"]["Value"] == "blocked" and "Default" not in ff["AIControls"] else bad("AIControls wrong: %r" % ff.get("AIControls"))
ok("Firefox: the school's own AIControls entry kept during the quiz") if ff["AIControls"].get("Translations") == {"Value": "blocked", "Locked": True} and ff.get("DisableTelemetry") is True else bad("their AIControls lost")
ok("Firefox: GenerativeAI off incl. SmartWindow (for 144-148), built-in VPN off") if ff["GenerativeAI"]["Chatbot"] is False and ff["GenerativeAI"]["SmartWindow"] is False and ff["GenerativeAI"]["Locked"] is True and ff["IPProtectionAvailable"] is False else bad("GenerativeAI/IPProtection wrong")
ok("Firefox: browser.smartwindow.enabled locked off") if ff["Preferences"]["browser.smartwindow.enabled"] == {"Value": False, "Status": "locked"} else bad("smartwindow pref missing")
blk = ff["WebsiteFilter"]["Block"]
ok("Firefox WebsiteFilter: every blocklist host (*://*.host/*), under the 1000 limit") if all("*://*.%s/*" % h in blk for h in hosts) and len(blk) <= 1000 else bad("WebsiteFilter incomplete (%d)" % len(blk))
of = plistlib.load(open(os.path.join(pd, "com.microsoft.office.plist"), "rb"))
ok("Office: 'connected experiences that analyze content' off (Copilot off), their keys kept") if of["OfficeExperiencesAnalyzingContentPreference"] is False and of.get("OfficeAutoSignIn") is True else bad("office policy wrong: %r" % of)
ok("unlock succeeds") if P.unlock() else bad("unlock failed")
ok("Firefox + Office files restored byte-for-byte") if open(os.path.join(pd, "org.mozilla.firefox.plist"), "rb").read() == ff_orig and open(os.path.join(pd, "com.microsoft.office.plist"), "rb").read() == off_orig else bad("not restored")
ok("nothing else left") if sorted(os.listdir(pd)) == ["com.microsoft.office.plist", "org.mozilla.firefox.plist"] else bad("left: %r" % os.listdir(pd))
open(P.PROXY_KEPT, "w").close()   # extra-block.sh found the network only works through its proxy
P.lock()
ch = plistlib.load(open(os.path.join(pd, "com.google.Chrome.plist"), "rb")); ff = plistlib.load(open(os.path.join(pd, "org.mozilla.firefox.plist"), "rb"))
ok("proxy-only network: browsers keep their proxy (no ProxyMode / Proxy policy), rest still applied") if "ProxyMode" not in ch and "Proxy" not in ff and ch.get("GenAiDefaultSettings") == 2 and ff["DNSOverHTTPS"]["Enabled"] is False else bad("proxy kept wrong")
os.remove(P.PROXY_KEPT); P.unlock()
os.environ.pop("LOCKQZ_FF_IDS", None)
''')

_section(r"""
print("T15 F14: URL rules look at one part of the URL only")
SUB = B + "/d2l/lms/quizzing/user/attempt/quiz_attempt_page.d2l?ou=123&qi=456&returnUrl=%2Fd2l%2Flms%2Fquizzing%2Fuser%2Fquiz_submissions.d2l%3Ffeedback%3D1"
ok("attempt page whose query mentions 'submission'/'feedback' still locks") if A.is_quiz(SUB) and not A.is_leaving(SUB) else bad("query words decided the page")
pres, left = A.classify([SUB]); ok("... and is present, not left") if "123-456" in pres and not left else bad("classify %r %r" % (pres, left))
FAKE = B + "/d2l/le/content/123/viewContent/9/View?url=/d2l/lms/quizzing/user/quiz_summary.d2l%3Fqi=456"
ok("a quiz path quoted in another page's query never locks") if not A.is_quiz(FAKE) else bad("content page locked")
ok("lock id from the quiz's own ?ou=&qi= (not 'xqi=')") if A.lock_id(B + "/d2l/lms/quizzing/user/quiz_summary.d2l?xqi=1&qi=456&abou=7&ou=123") == "123-456" else bad("lock id %s" % A.lock_id(B + "/d2l/lms/quizzing/user/quiz_summary.d2l?xqi=1&qi=456&abou=7&ou=123"))
ok("address-bar text without https:// still parsed") if A.is_quiz("brightspace.usc.edu/d2l/lms/quizzing/user/quiz_summary.d2l?qi=456&ou=123") else bad("scheme-less URL missed")
ok("garbage never throws") if A.lock_id(None) == "x-x" and not A.is_quiz(None) and not A.is_quiz("http://[bad") else bad("garbage")
""")
_section(r"""
print("T16 E5: running browsers found with ps, never through System Events")
procs = [(1, 10, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
         (2, 10, "/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Framework.framework/Helpers/Google Chrome Helper.app/Contents/MacOS/Google Chrome Helper"),
         (3, 10, "/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/MacOS/Safari"),
         (4, 10, "/Applications/Opera GX.app/Contents/MacOS/Opera")]
apps = A.running_apps(procs)
ok("Chrome, Safari, Opera GX found from their app bundles") if {"Google Chrome", "Safari", "Opera GX"} <= apps else bad("apps %r" % apps)
ok("a Chrome helper alone never counts as Chrome running") if "Google Chrome" not in A.running_apps(procs[1:2]) else bad("helper counted as the browser")
called = []
A2 = load("lockqz-agent.py")   # a fresh copy: earlier sections replaced A.browser_tabs
A2.osa = lambda script, *a, **k: called.append(script) or "[]"
A2.ps_procs = lambda: procs
A2.browser_tabs()
ok("no System Events call at all") if not any("System Events" in c for c in called) else bad("System Events used")
ok("tabs asked only of running browsers") if any("Google Chrome" in c for c in called) and not any("Microsoft Edge" in c for c in called) else bad("calls %r" % called)
shown = []
_real_osa2, _real_thr = A.osa, A.threading.Thread
class _T:
    def __init__(self, target=None, daemon=None): self.t = target
    def start(self): shown.append(1)
A.threading.Thread = _T; A._hinted.clear()
A.permission_hint("Safari", now=1000, front="Safari")
A.permission_hint("Safari", now=1100, front="Safari")
A.permission_hint("Safari", now=1000 + A.HINT_EVERY + 1, front="Google Chrome")
A.permission_hint("Safari", now=1000 + A.HINT_EVERY + 2, front="Safari")
A.threading.Thread = _real_thr
ok("permission hint at once, then again only when that browser is in front (>= 10 min apart)") if len(shown) == 2 else bad("hints shown %d" % len(shown))
""")
_section(r"""
print("T17 G15: AI search pages go to plain Google web results, even without q")
W = "https://www.google.com/search?udm=14&q="
ok("AI Mode (udm=50) without q") if A.rewrite_search("https://www.google.com/search?udm=50") == W else bad(A.rewrite_search("https://www.google.com/search?udm=50"))
ok("AI Mode home ?udm=50 on /") if A.rewrite_search("https://www.google.com/?udm=50") == W else bad("udm on /")
ok("Google Lens") if A.rewrite_search("https://lens.google.com/search?p=abc") else bad("lens kept")
ok("google.com/ai") if A.rewrite_search("https://www.google.com/ai?q=x") else bad("/ai kept")
ok("plain web/images results left alone") if A.rewrite_search(W + "x") is None and A.rewrite_search("https://www.google.com/search?tbm=isch&q=x") is None else bad("web rewritten")
ok("Google home page left alone") if A.rewrite_search("https://www.google.com/") is None else bad("home rewritten")
""")
_section(r"""
print("T18 G11: open AI tabs are sent to about:blank at lock")
hosts, paths = A.parse_blocklist(["# c", "chatgpt.com", "bing.com/chat", "huggingface.co/chat", "x.com/i/grok"])
bt = lambda u: A.blocked_tab(u, hosts, paths)
ok("chatgpt.com and its subdomains") if bt("https://chatgpt.com/c/1") and bt("https://www.chatgpt.com/") and bt("https://ab.chatgpt.com/x") else bad("chatgpt kept")
ok("path entries (bing.com/chat, huggingface.co/chat, x.com/i/grok)") if bt("https://www.bing.com/chat?q=1") and bt("https://huggingface.co/chat/") and bt("https://x.com/i/grok") else bad("path entry kept")
ok("not: Brightspace, bing search, huggingface models, x.com, Google search, notchatgpt.com") if not any(bt(u) for u in [B + "/d2l/home/1", "https://www.bing.com/search?q=1", "https://huggingface.co/models", "https://x.com/home", "https://www.google.com/search?q=1", "https://notchatgpt.com/"]) else bad("over-blank")
g, h = agent()
sets = []; exp18 = []; A.set_tab_url = lambda app, wi, ti, url, *k: (sets.append((ti, url)), exp18.append(k[0] if k else None))
g.blocklist = lambda: (hosts, paths)
A.ps_procs = lambda: []
T(g, [tab(ATT), ("Google Chrome", 0, 1, "https://chatgpt.com/c/1"), ("Google Chrome", 0, 2, "https://docs.google.com/x"), ("Firefox", -1, -1, "https://claude.ai/")])
T(g, [tab(ATT), ("Google Chrome", 0, 1, "https://chatgpt.com/c/1"), ("Google Chrome", 0, 2, "https://docs.google.com/x")])
ok("locked: the ChatGPT tab is blanked, notes and the quiz are not") if (1, "about:blank") in sets and not any(t in (0, 2) for (t, _) in sets) else bad("sets %r" % sets)
ok("... only if that tab still shows the AI page that was read") if exp18 and all(e == "https://chatgpt.com/c/1" for e in exp18) else bad("expect %r" % exp18)
""")
_section(r"""
print("T19 C2 / C10 / verify: the password answer drives what the agent does next")
ok("not started: every 5 min until 90 s before it opens") if A.next_password_check(0, 3600) == 300 and A.next_password_check(3200, 3600) == 3500 else bad("schedule %r" % [A.next_password_check(0, 3600), A.next_password_check(3200, 3600)])
ok("... then every 15 s; unknown start -> 5 min") if A.next_password_check(3550, 3600) == 3565 and A.next_password_check(0, None) == 300 else bad("late schedule")
msgs = []; A.dialog = lambda m, *a, **k: msgs.append(m)
class H2(FakeHelper):
    def __init__(self, reply): FakeHelper.__init__(self); self.reply = reply
    def __call__(self, path, body=None, timeout=90):
        if path == "/password": self.calls.append((path, body)); return dict(self.reply)
        return FakeHelper.__call__(self, path, body, timeout)
g = A.Agent(); g.verified = True; h = H2({"password": None, "status": 403, "reason": "not started", "start_in": 1200}); g.helper = h
T(g, [tab(SUMM)])
n = sum(1 for (p, _) in h.calls if p == "/password")
ok("locked, one password ask, 'opens at' shown once") if g.locked and n == 1 and sum("opens at" in m for m in msgs) == 1 else bad("n=%d msgs=%r" % (n, msgs))
for _ in range(5): T(g, [tab(SUMM)])
ok("no re-ask every 15 s while the quiz has not opened (C2 budget)") if sum(1 for (p, _) in h.calls if p == "/password") == 1 else bad("asked %d times" % sum(1 for (p, _) in h.calls if p == "/password"))
g.pw_next = 0; h.reply = {"password": "PW2", "status": 200}; T(g, [tab(SUMM)])
ok("when it opens (Chrome): LOCKqz hands the password to the quiz page, nothing is shown") if g.pw == "PW2" and g.hand and g.hand["pw"] == "PW2" and not any("PW2" in m for m in msgs) else bad("pw %r hand %r" % (g.pw, g.hand))
g = A.Agent(); g.verified = True; h = H2({"password": None, "status": 403, "reason": "not started", "start_in": 1200}); g.helper = h
stab = lambda u: ("Safari", 0, 0, u)
T(g, [stab(SUMM)]); g.pw_next = 0; h.reply = {"password": "PW2", "status": 200}; T(g, [stab(SUMM)])
ok("when it opens (Safari): never shown; LOCKqz enters it (the quiz opens in Chrome)") if g.pw == "PW2" and g.hand and g.hand["pw"] == "PW2" and not any("PW2" in m for m in msgs) else bad("pw %r hand %r" % (g.pw, g.hand))
g = A.Agent(); g.verified = True; h = H2({"password": None, "status": 403, "reason": "other_school"}); g.helper = h; msgs[:] = []
T(g, [tab(SUMM)])
ok("other school: told once, agent not locked") if not g.locked and any("not set up for this school" in m for m in msgs) else bad("locked=%r msgs=%r" % (g.locked, msgs))
for _ in range(3): T(g, [tab(SUMM)])
ok("... and never re-locked while the page stays open") if sum(1 for (p, _) in h.calls if p == "/lock") == 1 else bad("re-locked")
g = A.Agent(); g.verified = True; h = H2({"password": None, "status": 402, "reason": "verify"}); g.helper = h
asked = []; g.ensure_identity = lambda force=False: asked.append(force)
T(g, [tab(SUMM)])
ok("server needs the email confirmed -> setup asked") if asked and asked[0] is True else bad("no setup on verify")
""")
_section(r"""
print("T20 G3/G4: Firefox and the Opera family are closed at lock unless the quiz is in them")
procs = [(11, 5, "/Applications/Firefox.app/Contents/MacOS/firefox"), (12, 5, "/Applications/Opera.app/Contents/MacOS/Opera"),
         (13, 5, "/Applications/Opera GX.app/Contents/MacOS/Opera"), (14, 5, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
         (15, 5, "/Applications/Tor Browser.app/Contents/MacOS/firefox")]
ok("quiz in Chrome: Firefox (incl. Tor Browser) + every Opera closed, Chrome kept") if sorted(p for p, _ in A.gecko_pids(procs, "Google Chrome") + A.no_policy_pids(procs, "Google Chrome")) == [11, 12, 13, 15] else bad("pids")
ok("quiz in Firefox: Firefox kept") if not [p for p, _ in A.gecko_pids(procs, "Firefox") if p == 11] else bad("closed the quiz browser")
ok("quiz in Opera GX: Opera GX kept, Opera closed") if [p for p, _ in A.no_policy_pids(procs, "Opera GX")] == [12] else bad("opera gx")
killed, msgs = [], []
A.dialog = lambda m, *a, **k: msgs.append(m); A.close_pids = lambda pids: killed.extend(pids) or bool(pids)
A.ps_procs = lambda: procs
g, h = agent(); T(g, [tab(ATT)])
ok("lock message: Firefox closed (reopen it), Opera closed for the quiz (use it after)") if any("Firefox was closed for the quiz so its AI stays off. You can reopen it" in m and "Opera was closed: it cannot turn its AI off during a quiz. Use it again after the quiz." in m for m in msgs) and {p for p, _ in killed} >= {11, 12, 13} else bad("msgs %r killed %r" % (msgs, killed))
# 24 Nov (sweep 37): a browser no policy reaches (here a DuckDuckGo app that handles web links) is closed at lock and named
import tempfile as _tf, plistlib as _pl
_d = _tf.mkdtemp(); _app = os.path.join(_d, "DuckDuckGo.app"); os.makedirs(os.path.join(_app, "Contents", "MacOS"))
with open(os.path.join(_app, "Contents", "Info.plist"), "wb") as _f:
    _pl.dump({"CFBundleIdentifier": "com.duckduckgo.macos.browser", "CFBundleURLTypes": [{"CFBundleURLSchemes": ["http", "https"]}]}, _f)
procs.append((16, 5, os.path.join(_app, "Contents", "MacOS", "DuckDuckGo")))
killed[:], msgs[:] = [], []
g, h = agent(); T(g, [tab(ATT)])
ok("an unpoliced browser (DuckDuckGo) is closed at lock and named in the note") if 16 in {p for p, _ in killed} and any("DuckDuckGo" in m and "cannot turn" in m for m in msgs) else bad("msgs %r killed %r" % (msgs, killed))
procs.pop()
g, h = agent(); msgs[:] = []; T(g, [("Opera", 0, 0, ATT)])
ok("quiz in Opera: student told to open it in another browser") if any("Open this quiz in Chrome, Safari, Edge or Firefox" in m for m in msgs) else bad("no Opera warning: %r" % msgs)
ok("(10 Nov) quiz in Opera: not locked, no password asked (Opera's AI cannot be turned off)") if not g.locked and not any(p in ("/lock", "/password") for (p, _) in h.calls) else bad("calls %r" % h.calls)
n = len(msgs); T(g, [("Opera", 0, 0, ATT)]); T(g, [("Opera", 0, 0, ATT)])
ok("(10 Nov) told once per quiz, not every tick") if len(msgs) == n and not any(p == "/lock" for (p, _) in h.calls) else bad("msgs %r" % msgs[n:])
g, h = agent(); msgs[:] = []; T(g, [("Opera", 0, 0, ATT), ("Google Chrome", 0, 0, ATT)])
ok("(10 Nov) the same quiz open in Opera AND Chrome: locked in Chrome, no Opera message") if g.locked and g.quiz_app == "Google Chrome" and not any("Opera cannot" in m for m in msgs) else bad("locked %r app %r msgs %r" % (g.locked, g.quiz_app, msgs))
""")
_section(r"""
print("T21 C9: a quiz the server released (submitted) is never re-locked; UA from the release version")
g, h = agent(); T(g, [tab(ATT)])
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_reason": "quiz_submitted"}
g.last_check = 0; T(g, [tab(ATT)])
for _ in range(3): g.last_check = 0; T(g, [tab(ATT)])
ok("helper released it -> agent unlocked, no re-lock") if not g.locked and sum(1 for (p, _) in h.calls if p == "/lock") == 1 else bad("calls %r" % h.calls)
import re as _re
ok("agent User-Agent version = the helper's VERSION") if A.VERSION == _re.search(r'^VERSION = "([^"]+)"', open(os.path.join(MAC, "lockqzd.py")).read(), _re.M).group(1) else bad("UA version %s" % A.VERSION)
lg = os.path.join(tempfile.mkdtemp(), "a.log"); A._LOGF, A.LOG_MAX = lg, 100
for i in range(20): A.log("line %d" % i)
ok("agent log rotated at its size limit") if os.path.exists(lg + ".1") and os.path.getsize(lg) < 200 else bad("agent log not rotated")
""")

_section(r"""
print("T22 round-2 #4: a released quiz locks again for a NEW attempt or once its page was closed (no 24 h re-add)")
g, h = agent(); T(g, [tab(ATT)])
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_reason": "quiz_submitted", "capped_at": _t.time()}
g.last_check = 0; T(g, [tab(ATT)])
ok("released mid-attempt -> stays unlocked while on the attempt page") if not g.locked else bad("re-locked mid-attempt")
T(g, [tab(SUMM)]); g.last_check = 0; T(g, [tab(SUMM)])
ok("back on the quiz summary -> still unlocked (the release holds while its page is open)") if not g.locked else bad("re-locked on the summary page")
n0 = sum(1 for (p, _) in h.calls if p == "/lock")
T(g, [tab(ATT)])
ok("a NEW attempt after the summary page -> locks again, helper told /uncap") if g.locked and sum(1 for (p, _) in h.calls if p == "/lock") == n0 + 1 and any(p == "/uncap" for (p, _) in h.calls) else bad("new attempt not locked: %r" % h.calls[-4:])
g, h = agent(); T(g, [tab(ATT)])
rel = _t.time() - 5
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_reason": "cap", "capped_at": rel}
g.last_check = 0; T(g, [tab(ATT)])
g.capped["123-456"] = _t.time() - A.GRACE - 1; T(g, [])        # page closed for the grace period -> forgotten
for _ in range(3): g.last_check = 0; T(g, [])                   # helper still reports the old release
ok("page closed: the helper's old release is not re-added") if "123-456" not in g.capped else bad("re-added from /status: %r" % g.capped)
T(g, [tab(ATT)])
ok("... and opening the quiz again locks") if g.locked else bad("never locks again after the release")
g, h = agent(); T(g, [tab(ATT)])
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_at": _t.time()}
g.last_check = 0; T(g, [tab(ATT)]); g.capped["123-456"] = _t.time() - A.GRACE - 1; T(g, [])
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_at": _t.time() + 1}   # a NEW release later
g.last_check = 0; T(g, [])
ok("a later release of the same quiz is honored again") if "123-456" in g.capped else bad("new release ignored")
# 24 Nov: a release because Brightspace says the attempt is over (submitted): its pages gone SRV_GRACE (5 s) is enough, so a
# student who goes back for another attempt locks and is handed the password at once; a safety-cap release keeps GRACE.
g, h = agent(); T(g, [tab(ATT)])
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_reason": "quiz_submitted", "capped_at": _t.time()}
g.last_check = 0; T(g, [tab(ATT)])
g.capped["123-456"] = _t.time() - A.SRV_GRACE - 1; h.status = {"state": "unlocked"}; T(g, [])
ok("server release (submitted): pages gone 6 s -> forgotten, helper told /uncap") if "123-456" not in g.capped and any(p == "/uncap" for (p, _) in h.calls) else bad("still released: %r" % g.capped)
T(g, [tab(SUMM)])
ok("... back on the start page for another attempt: locks (the password is handed there)") if g.locked else bad("not locked on the start page")
g, h = agent(); T(g, [tab(ATT)])
h.status = {"state": "unlocked", "capped_quiz": "123-456", "capped_reason": "cap", "capped_at": _t.time()}
g.last_check = 0; T(g, [tab(ATT)])
g.capped["123-456"] = _t.time() - A.SRV_GRACE - 1; h.status = {"state": "unlocked"}; T(g, [])
ok("safety-cap release: pages gone 6 s -> still released (GRACE)") if "123-456" in g.capped and g.cap_why.get("123-456") == "cap" else bad("forgotten too soon: %r" % g.capped)
print("T23 a quiz opened from Brightspace Content (quiz in a frame) is moved to its own page, so submitting shows")
CV = B + "/d2l/le/content/123/fullscreen/77/ViewLocation?title=Q&location=%2fd2l%2flms%2fquizzing%2fuser%2fquiz_summary.d2l%3fqi%3d456%26ou%3d123"
moved = []; mexp = []; _st = A.set_tab_url; A.set_tab_url = lambda a, w, t, u, *k: (moved.append((a, w, t, u)), mexp.append(k[0] if k else None))
try:
    g, h = agent(); T(g, [tab(CV)])
finally: A.set_tab_url = _st
ok("Content view tab -> its tab is sent to the quiz's own page") if any(u == SUMM for (_, _, _, u) in moved) else bad("not moved: %r" % moved)
ok("... only if it still shows the Content page that was read") if CV in mexp else bad("expect %r" % mexp)
ok("... and the quiz locks at once (same lock id)") if g.locked and any(p == "/lock" and b.get("quiz_id") == "123-456" for (p, b) in h.calls) else bad("not locked: %r" % h.calls)
moved = []; A.set_tab_url = lambda a, w, t, u, *k: moved.append(u)
try: g, h = agent(); T(g, [tab(B + "/d2l/le/content/123/fullscreen/77/ViewLocation?location=%2fcontent%2fnotes.pdf")])
finally: A.set_tab_url = _st
ok("a Content view of a file is left alone") if not moved and not g.locked else bad("moved/locked a file view: %r" % moved)
fx = {"windows": [{"tabs": [{"index": 1, "entries": [{"url": CV, "children": [{"url": SUBM}]}]}]}]}
A._moved.clear(); got = []; tb = [("Safari", 0, 0, CV)]
A.move_content_quizzes(tb, now=1000.0, setter=lambda a, w, t, u, *k: got.append(u))
A.move_content_quizzes(tb, now=1005.0, setter=lambda a, w, t, u, *k: got.append(u))
ok("a page still loading is not sent there again within 10 s (no reload loop)") if got == [SUMM] else bad("moves: %r" % got)
A.move_content_quizzes(tb, now=1011.0, setter=lambda a, w, t, u, *k: got.append(u))
ok("... but is retried after 10 s if the move did not take") if got == [SUMM, SUMM] else bad("moves: %r" % got)
A.move_content_quizzes([("Firefox", -1, -1, CV)], now=2000.0, setter=lambda a, w, t, u, *k: got.append(u))
ok("a tab read from Firefox's session file is never moved (no address to set)") if len(got) == 2 else bad("moves: %r" % got)
A._moved.clear()
ok("Firefox: the frame's current page (submitted) is read from the session store") if A.firefox_urls(fx) == [SUBM] else bad("firefox: %r" % A.firefox_urls(fx))
""")

_section(r"""
print("T24 28 Oct in-app AI: Acrobat / Reader AI Assistant off during the quiz (machine prefs), restored exactly")
pd, bk, mp = tempfile.mkdtemp(), tempfile.mkdtemp(), tempfile.mkdtemp()
P.DIR, P.BACKUP = pd, bk
os.environ["LOCKQZ_PREFS_DIR"] = mp; os.environ["LOCKQZ_FF_IDS"] = "org.mozilla.firefox"
ok("Adobe files go to the machine Preferences folder, never Managed Preferences") if P.path("com.adobe.Reader") == os.path.join(mp, "com.adobe.Reader.plist") and P.path("com.google.Chrome") == os.path.join(pd, "com.google.Chrome.plist") else bad("adobe path %s" % P.path("com.adobe.Reader"))
theirs = {"DC": {"FeatureLockdown": {"bProtectedMode": True, "bEnableGentech": True}, "Other": 1}, "Track": "DC"}
with open(os.path.join(mp, "com.adobe.Acrobat.Pro.plist"), "wb") as f: plistlib.dump(theirs, f, fmt=plistlib.FMT_BINARY)
orig = open(os.path.join(mp, "com.adobe.Acrobat.Pro.plist"), "rb").read()
ok("lock succeeds") if P.lock() else bad("lock failed")
ac = plistlib.load(open(os.path.join(mp, "com.adobe.Acrobat.Pro.plist"), "rb"))
ok("Acrobat: DC/FeatureLockdown/bEnableGentech = false, their lockdown + other keys kept") if ac["DC"]["FeatureLockdown"] == {"bProtectedMode": True, "bEnableGentech": False} and ac["DC"]["Other"] == 1 and ac["Track"] == "DC" else bad("acrobat merge wrong: %r" % ac)
rd = plistlib.load(open(os.path.join(mp, "com.adobe.Reader.plist"), "rb"))
ok("Reader (no file before): bEnableGentech = false") if rd["DC"]["FeatureLockdown"]["bEnableGentech"] is False and rd.get(P.MARK) is True else bad("reader wrong: %r" % rd)
ok("nothing Adobe written into Managed Preferences") if not [f for f in os.listdir(pd) if f.startswith("com.adobe.")] else bad("adobe file in managed prefs")
m1 = os.path.getmtime(os.path.join(mp, "com.adobe.Reader.plist")); _t.sleep(0.05); P.lock()
ok("re-lock leaves the Adobe files alone (backup is theirs, not ours)") if os.path.getmtime(os.path.join(mp, "com.adobe.Reader.plist")) == m1 and plistlib.load(open(os.path.join(bk, "com.adobe.Acrobat.Pro.plist"), "rb")) == theirs else bad("re-lock rewrote / re-backed-up")
ok("status counts Adobe as ours while locked") if P.ours("com.adobe.Acrobat.Pro") and P.ours("com.adobe.Reader") else bad("not ours")
ok("unlock succeeds") if P.unlock() else bad("unlock failed")
ok("Acrobat prefs restored byte-for-byte (binary plist kept binary)") if open(os.path.join(mp, "com.adobe.Acrobat.Pro.plist"), "rb").read() == orig else bad("acrobat not restored")
ok("Reader file LOCKqz created is gone; nothing else left") if os.listdir(mp) == ["com.adobe.Acrobat.Pro.plist"] and not os.listdir(pd) else bad("left: %r %r" % (os.listdir(mp), os.listdir(pd)))
os.environ.pop("LOCKQZ_PREFS_DIR", None); os.environ.pop("LOCKQZ_FF_IDS", None)
""")

print("Google sign-in instead of the emailed code (31 Oct)")
class GUI:
    def __init__(self, picks): self.picks, self.asked, self.opened, self.said = list(picks), [], [], []
    def ask(self, msg, buttons, default="", answer=True):
        self.asked.append((msg, list(buttons), answer)); return (self.picks.pop(0), "") if self.picks else (None, None)
    def say(self, msg): self.said.append(msg)
    def open_url(self, u): self.opened.append(u)
A.GOOGLE_POLL = 0
LINK = "https://lockqz.pages.dev/google?n=" + "a" * 32
def gserver(confirm_after):
    st = {"n": 0}
    def call(op, **kw):
        if op == "google_start": return {"status": 200, "ok": True, "url": LINK}
        if op == "status":
            st["n"] += 1
            done = st["n"] > confirm_after
            return {"status": 200, "codes": True, "verified": done, "student": "al@usc.edu" if done else None, **({"vtoken": "v" * 40} if done else {})}
        return {"status": 200}
    return call
U2, S2 = GUI(["Sign in with Google"]), {}
r = A.setup_identity(gserver(1), U2, "", None, S2)
ok("Google: one click, the link opens, the confirmed email comes back verified") if r == ("al@usc.edu", True) and U2.opened == [LINK] and S2.get("vtoken") == "v" * 40 and U2.said else bad("google flow %r %r %r" % (r, U2.opened, S2))
ok("Google dialog has no text box (buttons only)") if U2.asked and U2.asked[0][2] is False and "Sign in with Google" in U2.asked[0][1] else bad("google dialog %r" % U2.asked[:1])
U3 = GUI(["Use an email code"]); sent = []
def codeserver(op, **kw):
    if op == "google_start": return {"status": 200, "ok": True, "url": LINK}
    if op == "status": return {"status": 200, "codes": True, "verified": False}
    if op == "check": return {"status": 200, "found": True, "name": "A*** L***"}
    if op == "send": sent.append(kw.get("email")); return {"status": 200, "sent": True}
    return {"status": 200}
A.setup_identity(codeserver, U3, "", None, {})
ok("'Use an email code' falls back to the email dialog") if len(U3.asked) >= 2 and "school email" in U3.asked[1][0] else bad("code fallback %r" % U3.asked)
U4 = GUI([])
ok("closing the Google dialog = closed (asks again later), nothing opened") if A.setup_identity(gserver(10**9), U4, "", None, {}) is None and not U4.opened else bad("closed google")
U5 = GUI([])
def offserver(op, **kw):
    if op == "google_start": return {"status": 200, "error": "google_off"}
    if op == "status": return {"status": 200, "codes": True, "verified": False}
    return {"status": 200}
A.setup_identity(offserver, U5, "", None, {})
ok("Google off on the server -> straight to the email dialog") if U5.asked and "school email" in U5.asked[0][0] else bad("google off %r" % U5.asked)
def evilserver(op, **kw):
    if op == "google_start": return {"status": 200, "ok": True, "url": "https://evil.example/google?n=" + "a" * 32}
    if op == "status": return {"status": 200, "codes": True, "verified": False}
    return {"status": 200}
U6 = GUI([])
A.setup_identity(evilserver, U6, "", None, {})
ok("a link to any other site is never opened") if not U6.opened and U6.asked and "school email" in U6.asked[0][0] else bad("evil link %r" % U6.opened)

_section(r"""
print("T22 (10 Nov) a held unlock never says 'AI is unlocked'; it is said once AI is really back")
class HH(FakeHelper):
    def __init__(self): FakeHelper.__init__(self); self.hold = 1
    def __call__(self, path, body=None, timeout=90):
        if path == "/unlock" and self.hold:
            self.hold -= 1; self.calls.append((path, body)); return {"ok": False, "state": "locked", "pending": "brightspace"}
        return FakeHelper.__call__(self, path, body, timeout)
msgs = []; A.dialog = lambda m, *a, **k: msgs.append(m)
A.ps_procs = lambda: [(11, 5, "/Applications/Firefox.app/Contents/MacOS/firefox")]
A.close_pids = lambda pids: bool(pids)
g = A.Agent(); h = HH(); g.helper = h; g.verified = True; g.ready_told = True
T(g, [tab(ATT)]); msgs[:] = []
T(g, [tab(SUBM)])
ok("held: the hold message, no 'AI is unlocked'") if g.pending and any("stays off" in m for m in msgs) and not any("AI is unlocked" in m for m in msgs) else bad("msgs %r pending %r" % (msgs, g.pending))
g.pending_try = 0; T(g, [])
ok("released: 'AI is unlocked. Restart Firefox ...' once") if g.pending is None and sum("AI is unlocked" in m for m in msgs) == 1 else bad("msgs %r pending %r" % (msgs, g.pending))
""")

_section(r"""
print("T23 (10 Nov) a quiz LOCKqz does not protect: not locked, nothing closed or said; asked again after 3 minutes")
class HN(FakeHelper):
    def __call__(self, path, body=None, timeout=90):
        if path == "/lock": self.calls.append((path, body)); return {"ok": False, "not_protected": True, "state": "unlocked"}
        return FakeHelper.__call__(self, path, body, timeout)
msgs = []; A.dialog = lambda m, *a, **k: msgs.append(m)
killed = []; A.close_pids = lambda pids: killed.extend(pids) or bool(pids)
A.ps_procs = lambda: [(11, 5, "/Applications/Firefox.app/Contents/MacOS/firefox")]
g = A.Agent(); h = HN(); g.helper = h; g.verified = True; g.ready_told = True
for _ in range(3): T(g, [tab(ATT)])
n = sum(1 for (p, _) in h.calls if p == "/lock")
ok("not locked, asked once, nothing closed, no dialog") if not g.locked and n == 1 and not killed and not msgs else bad("locked=%r n=%d killed=%r msgs=%r" % (g.locked, n, killed, msgs))
g.nolock["123-456"] = 0; T(g, [tab(ATT)])
ok("after 3 minutes it is asked again (its professor may have turned LOCKqz on)") if sum(1 for (p, _) in h.calls if p == "/lock") == 2 else bad("not re-asked")
T(g, []); ok("page closed: forgotten (asked again on the next visit)") if "123-456" not in g.nolock else bad("kept %r" % g.nolock)
""")

print("T-keep 22 Nov: the helper keeps the server's never-close list (programs hidden from screen capture) beside the AI list")
import subprocess as _sp_k
_kd = tempfile.mkdtemp()
_kcode = r'''
import importlib.util, io, json, os, sys
d = sys.argv[1]; MAC = sys.argv[2]
bl = os.path.join(d, "blocklist.txt"); open(bl, "w").write("chatgpt.com\nclaude.ai\ngemini.google.com\n")
cfg = os.path.join(d, "config.json"); json.dump({"port": 18798, "api_base": "https://example.invalid/api", "device_id": "mac-keep"}, open(cfg, "w"))
os.environ.update(LOCKQZ_DRYRUN="1", LOCKQZ_CONFIG=cfg, LOCKQZ_BLOCKLIST=bl, LOCKQZ_LOCKFILE=os.path.join(d, "active_lock.json"),
                  LOCKQZ_TOKEN_FILE=os.path.join(d, "helper.token"), LOCKQZ_TOKEN_DIR=os.path.join(d, "tokens"), LOCKQZ_NO_DEVMODE="1")
spec = importlib.util.spec_from_file_location("lockqzd_keep", os.path.join(MAC, "lockqzd.py")); D = importlib.util.module_from_spec(spec); spec.loader.exec_module(D)
kf = os.path.join(d, "keep.txt"); r = {"path": D.KEEPFILE == kf}
r["first"] = D.save_keep(["Zoomy", "bad;entry", "id:com.example.", 5]); r["text1"] = open(kf).read()
r["again"] = D.save_keep(["Zoomy", "id:com.example."]); r["none"] = D.save_keep(None); r["text2"] = open(kf).read()
served = {"domains": ["chatgpt.com", "claude.ai", "gemini.google.com"] + ["ai%d.example.com" % i for i in range(20)], "keep": ["FromServer"]}
class Resp(io.BytesIO): status = 200
D.urllib.request.urlopen = lambda *a, **k: Resp(json.dumps(served).encode())
D.engine = lambda cmd: True
D.STATE.update(state="unlocked", quiz_id=None); D.refresh_blocklist(); r["served"] = open(kf).read()
served.pop("keep"); D.refresh_blocklist(); r["kept"] = open(kf).read()
r["empty"] = D.save_keep([]); r["text3"] = open(kf).read()
print(json.dumps(r))
'''
try:
    _kr = json.loads(_sp_k.run([sys.executable, "-c", _kcode, _kd, MAC], capture_output=True, text=True, timeout=60).stdout.strip().splitlines()[-1])
except Exception as _e:
    _kr = {"error": repr(_e)}
ok("keep.txt sits beside blocklist.txt (the engine reads it there)") if _kr.get("path") else bad("KEEPFILE path %r" % _kr)
ok("valid entries saved, bad ones dropped") if _kr.get("first") is True and _kr.get("text1") == "Zoomy\nid:com.example.\n" else bad("save_keep %r" % _kr)
ok("the same list writes nothing; no list leaves the file as it is") if _kr.get("again") is False and _kr.get("none") is False and _kr.get("text2") == "Zoomy\nid:com.example.\n" else bad("rewrite %r" % _kr)
ok("the 12-hour refresh replaces it with the server's list; an answer without one leaves it") if _kr.get("served") == "FromServer\n" and _kr.get("kept") == "FromServer\n" else bad("refresh %r" % _kr)
ok("an empty server list empties it") if _kr.get("empty") is True and _kr.get("text3") == "" else bad("empty %r" % _kr)

print("T-tell 23 Nov: a helper restarted after the agent (an update) learns the student again")
_A3 = load("lockqz-agent.py")
_ag = _A3.Agent.__new__(_A3.Agent); _ag.student = "s@usc.edu"; _calls = []
def _hp(path, body=None, timeout=None):
    _calls.append((path, (body or {}).get("student"))); return {"ok": True}
_ag.helper = _hp
_ag.tell_student({"state": "unlocked", "quiz_id": None, "student": None})
ok("a helper without the student is told it") if _calls == [("/student", "s@usc.edu")] else bad("tell_student calls %r" % _calls)
_calls.clear(); _ag.tell_student({"state": "locked", "quiz_id": "1-2", "student": "s@usc.edu"}); _ag.tell_student({"state": "other_user", "quiz_id": None})
_ag.tell_student({"state": "unlocked"}); _ag.student = ""; _ag.tell_student({"state": "unlocked", "student": None})
ok("never when it knows one, while another account's quiz holds it, from an old helper, or with no student here") if not _calls else bad("extra calls %r" % _calls)
_src3 = open(os.path.join(MAC, "lockqz-agent.py")).read()
ok("checked at every helper status read (unlocked and locked)") if _src3.count("self.tell_student(st)") == 2 else bad("tell_student not called twice")

print(""); print(f"RESULT: {passed} passed, {failed} failed"); sys.exit(0 if failed == 0 else 1)
