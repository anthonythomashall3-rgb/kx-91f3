#!/usr/bin/env python3
"""Bug sweep 42 (29 Nov 2026), the apps.
  A  Mac: the student's agent is LOCKqz's own program file, run as a whole argument; a copy of the agent run from another
     folder (a path that merely ends the same way) is not the agent, so a look-alike under LOCKqz's job counts as missing.
  M  What the student is told never says LOCKqz shows the quiz password: LOCKqz enters it (Mac, Windows, Linux), in every
     message (paying at the exam, an exam that opens later, the professor's gate, a password that may come later).
"""
import importlib.util, os, re, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(HERE); MAC = os.path.join(APP, "mac")
WIN, LNX = os.path.join(APP, "windows"), os.path.join(APP, "linux")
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
H = load(os.path.join(MAC, "lockqzd.py"), "lq_h42", {"LOCKQZ_LOCKFILE": os.path.join(TMP, "active_lock.json"), "LOCKQZ_DRYRUN": "1",
         "LOCKQZ_TOKEN_FILE": os.path.join(TMP, "t"), "LOCKQZ_TOKEN_DIR": os.path.join(TMP, "td"), "LOCKQZ_KEY_PATH": os.path.join(TMP, "k")})

print("A Mac: the agent is LOCKqz's own program file")
AG = "/Library/Application Support/LOCKqz/lockqz-agent.py"
H.AGENT_PY = AG; H.AGENT_ARG = re.compile(r"(?:^|\s)" + re.escape(AG) + r"(?:\s|$)")
real = ["/Library/Developer/CommandLineTools/Library/Frameworks/Python3.framework/Versions/3.9/Resources/Python.app/Contents/MacOS/Python " + AG,
        "/usr/bin/python3 " + AG, "/opt/homebrew/bin/python3 -u " + AG]
copies = ["/usr/bin/python3 /Users/stu/Library/Application Support/LOCKqz/lockqz-agent.py", "/usr/bin/python3 /tmp/x" + AG,
          "/usr/bin/python3 " + AG + ".bak", "/usr/bin/python3 " + AG + "x --quiet", "/bin/sleep 1000"]
check("the real agent's command lines (Apple's Python as macOS runs it, /usr/bin/python3, another Python) are the agent", all(H.is_agent(c) for c in real), [c for c in real if not H.is_agent(c)])
check("a copy from another folder, a renamed copy or another program is not", not any(H.is_agent(c) for c in copies), [c for c in copies if H.is_agent(c)])
row = lambda cmd, st="S", uid=501: (40, uid, st, cmd)
check("the agent running: ok", H.agent_health(501, [row(real[0])], job=0) == "ok")
check("only a look-alike running under LOCKqz's job: missing (brought back and reported like a stopped agent)", H.agent_health(501, [row(copies[0]), row(copies[1])], job=0) == "missing")
check("a look-alike frozen with kill -STOP is not taken for a stopped agent", H.agent_health(501, [row(copies[0], "T")], job=0) == "missing")
src = open(os.path.join(MAC, "lockqzd.py")).read()
check("both looks of the guard use it (no substring match left)", src.count("and is_agent(cmd)") == 2 and "AGENT_PY in cmd" not in src)
check("the helper builds the rule from its own install folder", 'AGENT_ARG = re.compile(r"(?:^|\\s)" + re.escape(AGENT_PY) + r"(?:\\s|$)")' in src)

print("M no message says LOCKqz shows the quiz password")
texts = {"Mac agent": open(os.path.join(MAC, "lockqz-agent.py")).read(), "Windows agent": open(os.path.join(WIN, "lockqz-agent.ps1")).read(),
         "Linux agent": open(os.path.join(LNX, "lockqz-agent.py")).read()}
bad = re.compile(r"shows? the (quiz )?password|password (appears|is shown)|show it here|will show it|copied to your clipboard\b(?![^\n]*Developer mode)", re.I)
for k, t in texts.items():
    lines = [l.strip() for l in t.splitlines() if bad.search(l) and "Developer mode" not in l and not l.strip().startswith("#")]
    check("%s: none" % k, not lines, lines)
win = texts["Windows agent"]
check("Windows: the exam that opens later, the gate and the maybe-password all say LOCKqz enters it",
      "The quiz opens at $at. LOCKqz enters its password for you then." in win and "The quiz opens once your professor's LOCKqz is running. LOCKqz enters its password for you then." in win
      and "If it needs a password, LOCKqz enters it for you as soon as the quiz opens." in win)
check("Mac, Linux (the same text) and Windows: paying at the exam says LOCKqz enters the password when the payment arrives",
      "LOCKqz enters the quiz password for you as soon as your payment arrives." in texts["Mac agent"] and "LOCKqz enters the quiz password for you as soon as your payment arrives." in win)

print("\nRESULT: %d passed, %d failed" % (P, F))
raise SystemExit(1 if F else 0)
