#!/usr/bin/env python3
"""Bug sweep 41 (28 Nov 2026): what a student's own account can stop, and what keeps running for years.
  B  Mac: the helper (root) closes every browser no LOCKqz policy reaches in each lock pass, whatever the agent does;
     never a policed browser, the quiz's own browser, Apple's own programs or LOCKqz.
  A  Mac: the student's agent stopped (kill -STOP), unloaded or gone: brought back, Safari closed (also when the quiz
     is in Safari if the agent was stopped on purpose), reported once per quiz; a crash that launchd mends is waited for.
  L  the agent names the quiz's browser with its lock; the helper keeps it (cleaned) for that quiz.
  W  Windows and Linux engines close the browsers without LOCKqz policies themselves; Edge's password eye is off.
  U  an unlock LOCKqz never answered stays held (no 10-minute rule) on Mac, Linux and Windows.
  G  GitHub: the scheduled checks are kept on after 45 quiet days; a retired Intel Mac image never holds a release.
"""
import importlib.util, json, os, re, signal, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(HERE); MAC = os.path.join(APP, "mac")
WIN, LNX, REPO = os.path.join(APP, "windows"), os.path.join(APP, "linux"), os.path.dirname(APP)
P = F = 0
def check(m, c, info=""):
    global P, F
    if c: P += 1; print("  ok:", m)
    else: F += 1; print("  FAIL:", m, ("(%s)" % str(info)[:400]) if info else "")

def load(path, name, env=None):
    old = dict(os.environ)
    if env: os.environ.update(env)
    try:
        spec = importlib.util.spec_from_file_location(name, path); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    finally:
        os.environ.clear(); os.environ.update(old)
    return mod

TMP = tempfile.mkdtemp()
H = load(os.path.join(MAC, "lockqzd.py"), "lq_h41", {"LOCKQZ_LOCKFILE": os.path.join(TMP, "active_lock.json"), "LOCKQZ_DRYRUN": "1",
         "LOCKQZ_TOKEN_FILE": os.path.join(TMP, "t"), "LOCKQZ_TOKEN_DIR": os.path.join(TMP, "td"), "LOCKQZ_KEY_PATH": os.path.join(TMP, "k")})
src = open(os.path.join(MAC, "lockqzd.py")).read()
agent_src = open(os.path.join(MAC, "lockqz-agent.py")).read()

print("B browsers no policy reaches, closed by the helper itself")
apps = {"/Applications/Orion.app": ("com.kagi.kagimacOS", True), "/Applications/Opera.app": ("com.operasoftware.Opera", True),
        "/Applications/Google Chrome.app": ("com.google.Chrome", True), "/Applications/Firefox.app": ("org.mozilla.firefox", True),
        "/Applications/Pages.app": ("com.apple.iWork.Pages", False), "/Applications/Dia.app": ("company.thebrowser.dia", True),
        "/Applications/LOCKqz.app": ("com.lockqz.app", True), "/Applications/Helium.app": ("net.imput.helium", True)}
H._BUNDLES.update(apps)
rows = [(10, 501, "S", "/Applications/Orion.app/Contents/MacOS/Orion"), (11, 501, "S", "/Applications/Opera.app/Contents/MacOS/Opera"),
        (12, 501, "S", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"), (13, 501, "S", "/Applications/Firefox.app/Contents/MacOS/firefox"),
        (14, 501, "S", "/Applications/Pages.app/Contents/MacOS/Pages"), (15, 501, "S", "/Applications/Dia.app/Contents/MacOS/Dia"),
        (16, 0, "S", "/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/MacOS/Safari"),
        (17, 501, "S", "/Applications/LOCKqz.app/Contents/MacOS/LOCKqz"), (18, 501, "S", "/Applications/Helium.app/Contents/MacOS/Helium"),
        (19, 501, "S", "/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Framework.framework/Helpers/Google Chrome Helper.app/Contents/MacOS/Google Chrome Helper")]
killed = []
names = H.close_unpoliced(None, rows, kill=lambda pid, sig: killed.append((pid, sig)))
check("Orion, Opera, Dia and Helium are closed (each opens web links, no LOCKqz policy reaches it)", sorted(names) == ["Dia", "Helium", "Opera", "Orion"], names)
check("... with SIGKILL, by pid", sorted(killed) == [(10, signal.SIGKILL), (11, signal.SIGKILL), (15, signal.SIGKILL), (18, signal.SIGKILL)], killed)
check("Chrome, Firefox, Safari, Pages, LOCKqz and a browser's own helper processes are left alone", not {12, 13, 14, 16, 17, 19} & {p for p, _ in killed})
killed.clear()
check("never the quiz's own browser", "Helium" not in H.close_unpoliced("Helium", rows, kill=lambda pid, sig: killed.append(pid)) and 18 not in killed)
check("POLICED_IDS = the agent's own list", H.POLICED_IDS == set(eval(re.search(r"POLICED_IDS = (\{.*?\})\n", agent_src, re.S).group(1))))
check("it runs in every lock pass, outside the helper's lock, Mac only (never in a dry run or on Linux)",
      "        try: guard_browsers(qid)\n" in src and 'if IS_LINUX or DRYRUN == "1" or platform.system() != "Darwin": return' in src)

print("A the student's agent stopped, unloaded or missing")
AG = H.AGENT_PY
arow = lambda st, pid=40, uid=501: (pid, uid, st, "/usr/bin/python3 " + AG)
check("a running agent: ok", H.agent_health(501, [arow("S")], job=0) == "ok")
check("frozen with kill -STOP: stopped", H.agent_health(501, [arow("T")], job=0) == "stopped" and H.agent_health(501, [arow("TN")], job=0) == "stopped")
check("launchd has no LOCKqz agent job for the account (unloaded): gone", H.agent_health(501, [], job=113) == "gone")
check("no agent process (a zombie is none): missing", H.agent_health(501, [], job=0) == "missing" and H.agent_health(501, [arow("Z")], job=0) == "missing")
check("another account's agent does not count", H.agent_health(501, [arow("S", uid=502)], job=0) == "missing")
saf = [(50, 501, "S", "/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/MacOS/Safari"),
       (51, 501, "S", "/Applications/Safari Technology Preview.app/Contents/MacOS/Safari Technology Preview"),
       (52, 502, "S", "/Applications/Safari.app/Contents/MacOS/Safari")]
sig, ran = [], []
def go(h, keep, now, qid="1-2", extra=()):
    sig.clear(); ran.clear()
    return H.guard_agent(qid, 501, keep, now, health=h, rows=list(saf) + list(extra), kill=lambda pid, s: sig.append((pid, s)), run=lambda a, **k: ran.append(a))
h, closed, first = go("stopped", "Safari", 1000, extra=[arow("T")])
check("stopped: the agent is let run again (SIGCONT), reported once", (40, signal.SIGCONT) in sig and first is True and h == "stopped", sig)
check("... and Safari closed even when the quiz is in it (the agent was stopped on purpose); another account's Safari left alone", sorted(closed) == [50, 51], closed)
h, closed, first = go("stopped", "Safari", 1005, extra=[arow("T")])
check("stopped again in the same quiz: acted on, not reported twice", first is False and sorted(closed) == [50, 51])
h, closed, first = go("ok", "Google Chrome", 1010)
check("running again: nothing done", closed == [] and sig == [] and ran == [])
h, closed, first = go("missing", "Google Chrome", 1020)
check("missing for less than 30 s (launchd restarts a crashed agent): nothing done yet", closed == [] and ran == [])
h, closed, first = go("missing", "Google Chrome", 1051)
check("missing 30 s: launchd asked to start it (kickstart), Safari closed (the quiz is in Chrome)",
      ran == [["launchctl", "kickstart", "gui/501/com.lockqz.agent"]] and sorted(closed) == [50, 51], (ran, closed))
h, closed, first = go("gone", "Safari", 2000, qid="3-4")
check("a new quiz, the agent unloaded: loaded again from LOCKqz's own file, reported for this quiz too",
      ran == [["launchctl", "bootstrap", "gui/501", "/Library/LaunchAgents/com.lockqz.agent.plist"]] and first is True)
check("... the quiz is in Safari and the agent was not stopped: Safari stays (the exam page is not lost)", closed == [])
h, closed, first = go("gone", None, 2005, qid="3-4")
check("the quiz's browser unknown (an older agent): Safari stays unless the agent was stopped", closed == [])
check("a stopped, unloaded or missing agent is reported as tamper for the professor",
      'report("tamper", {"quiz_id": qid, "detail": "agent_" + h})' in src)
check("the guard acts only for the account at the screen that owns the lock", "console_uid() != uid: return" in src)

print("L the quiz's browser goes with the lock")
check("the agent sends it with both of its locks", agent_src.count('"app": app or ""') == 1 and agent_src.count('"app": self.quiz_app or ""') == 1)
check("the helper keeps it cleaned (letters, digits, space . _ -; 60 at most), for a new quiz only from that quiz's lock",
      're.sub(r"[^A-Za-z0-9 ._-]", "", str(body.get("app") or ""))[:60]' in src and 'if app or not same: STATE["quiz_app"] = app or None' in src)

print("W Windows and Linux: the engines close browsers without LOCKqz policies themselves")
eng = open(os.path.join(WIN, "lockqz.ps1"), encoding="utf-8").read()
check("Windows: Opera and the DuckDuckGo app are on the engine's list, in quizzes and in Test it now",
      '$NoPolicyBrowsers = @("opera","opera_gx","opera_crashreporter","DuckDuckGo")' in eng and "$all += $NoPolicyBrowsers; $unpol = Get-UnpolicedPaths" in eng)
check("Windows: every registered browser outside the policed ones (this PC's and each signed-in account's), by its program file",
      "Registry::HKEY_USERS" in eng and "StartMenuInternet" in eng and "$unpol.Contains([string]$p.Path)" in eng
      and '$PolicedBrowsers = @("chrome","msedge","brave","vivaldi","firefox","librewolf","waterfox","floorp","zen","mullvadbrowser","iexplore")' in eng)
check("Windows: the registered browsers are read at most every 10 minutes (kept in LOCKqz's admin-only folder)",
      '$cache = Join-Path $StateDir "browsers.json"' in eng and "($age -ge 0) -and ($age -lt 10)" in eng and "[IO.File]::WriteAllText($cache, (ConvertTo-Json -InputObject @($out) -Compress))" in eng)
check("Windows: a hosts file held by another program (a virus scan of the change) is written again for about 5 s", "if ($try -ge 25) {" in eng and "Start-Sleep -Milliseconds 200" in eng)
wag = open(os.path.join(WIN, "lockqz-agent.ps1"), encoding="utf-8").read()
check("Windows: the engine's policed list = the agent's", set(re.search(r'\$PolicedBrowsers = @\(([^)]*)\)', eng).group(1).replace('"', "").split(",")) - {"iexplore"}
      == set(re.findall(r'"([a-z]+)"', re.search(r'\$Policed = @\(([^)]*)\) \+ \$FirefoxFamily', wag).group(1))) | set(re.findall(r'"([a-z]+)"', re.search(r'\$FirefoxFamily = @\(([^)]*)\)', wag).group(1))))
leng = open(os.path.join(LNX, "lockqz.sh")).read()
check("Linux: Opera and the agent's other browsers (distinctive names) are closed by the engine", "NO_POLICY_BROWSERS=(opera " in leng and '_kill_list "browser without AI policy" "${NO_POLICY_BROWSERS[@]}"' in leng)
lag = open(os.path.join(LNX, "lockqz-agent.py")).read()
nb = re.search(r"NO_POLICY_BROWSERS=\(([^)]*)\)", leng).group(1).split()
OB = re.compile("".join(re.findall(r'r"([^"]*)"', re.search(r"OTHER_BROWSERS = re\.compile\((.*?), re\.I\)", lag, re.S).group(1))), re.I)
check("Linux: every engine name but Opera's is one the agent already counts as a browser without policies", all(OB.match(n) for n in nb if not n.startswith("opera")), [n for n in nb if not OB.match(n)])
mbp, wbp = open(os.path.join(MAC, "browser-policy.py")).read(), open(os.path.join(WIN, "browser-policy.ps1"), encoding="utf-8").read()
check("Edge's password eye button is off while locked (Mac and Windows)", '"PasswordRevealEnabled": False' in mbp and '"PasswordRevealEnabled")) {' in wbp)

print("U an unlock LOCKqz never answered stays held")
check("Mac and Linux: no 10-minute rule, no online() look", "def online(" not in src and "ask_fail_since" not in src and "hold = not answered or j.get(\"hold\") is True" in src)
wd = open(os.path.join(WIN, "lockqzd.ps1"), encoding="utf-8").read()
check("Windows: the same", "LQ-AskWait" not in wd and "Test-Online" not in wd and "ask_fail_since" not in wd)

print("G GitHub")
sw = open(os.path.join(REPO, ".github", "workflows", "server-watch.yml")).read()
ka = sw[sw.index("  keepalive:"):]
check("Server watch keeps the scheduled checks on: after 45 days without a commit it commits keepalive.md with its own token",
      "permissions: { contents: write }" in ka and '[ "$age" -lt 45 ] && exit 0' in ka and "contents/keepalive.md" in ka and "github.token" in ka)
check("... a docs file (the Release ends in seconds for it) that exists", os.path.exists(os.path.join(REPO, "keepalive.md")))
check("... the watch job itself keeps no write rights", sw.index("permissions: {}") < sw.index("  watch:"))
rel = open(os.path.join(REPO, ".github", "workflows", "release.yml")).read()
check("the Intel Mac job says it started (its first step)", "started: ${{ steps.start.outputs.started }}" in rel and '- id: start\n        run: echo "started=true" >> "$GITHUB_OUTPUT"' in rel)
check("a release waits for an Intel Mac test that ran, never for one GitHub could not start",
      "(needs.mac_intel.result == 'success' || needs.mac_intel.result == 'skipped' || needs.mac_intel.outputs.started != 'true') &&" in rel)
check("the Mac build's third try is on Apple silicon again", "runs-on: ${{ github.run_attempt == 2 && 'macos-15-intel' || 'macos-latest' }}" in rel)

print("\nRESULT: %d passed, %d failed" % (P, F))
sys.exit(1 if F else 0)
