#!/usr/bin/env python3
"""Rule checker for HVAC Drawer (Python standard library only).

Usage: python3 tools/check.py
Prints one line per finding (file:line: message) and a summary; exit code 1 if
any rule fails. The rules come from AGENTS.md ("Kotelezo szabalyok") and
docs/REVIEW.md. Never weaken a rule to make it pass: fix the code.
"""
import importlib.util
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OK_EMAIL = "29810786+nomadbeni@users.noreply.github.com"
DIST_REL = "dist/ha-hvac-drawer.js"

# Files that legitimately DOCUMENT the forbidden patterns (the rules themselves,
# the review checklist, and this checker's own regexes). Only rule 2 skips them.
RULE_DOC_FILES = {"AGENTS.md", "docs/REVIEW.md", "tools/check.py"}

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+")
LINK_RULES = [
    (re.compile(r"https?://(www\.)?(claude\.ai|chatgpt\.com)", re.I), "chat/session link"),
    (re.compile(r"Claude-Session:\s*\S"), "Claude-Session trailer"),
    (re.compile(r"utm_[a-z]+", re.I), "utm_ parameter"),
    (re.compile(r"(?<![\d.])(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?![\d.])"), "private IPv4 address"),
    (re.compile(r"Co-Authored-By", re.I), "Co-Authored-By"),
]
JS_RULES = [
    (re.compile(r"\bfetch\s*\("), "fetch( (no network requests allowed)"),
    (re.compile(r"\bXMLHttpRequest\b"), "XMLHttpRequest"),
    (re.compile(r"\bsendBeacon\b"), "sendBeacon"),
    (re.compile(r"\bWebSocket\b"), "WebSocket"),
    (re.compile(r"\bEventSource\b"), "EventSource"),
    (re.compile(r"\beval\s*\("), "eval("),
    (re.compile(r"\bnew\s+Function\b"), "new Function"),
    (re.compile(r"\bdocument\s*\.\s*write\b"), "document.write"),
    (re.compile(r"\b(?:setTimeout|setInterval)\s*\(\s*[\"'`]"), "setTimeout/setInterval with string argument"),
    (re.compile(r"\bimport\s*\("), "dynamic import("),
    (re.compile(r"\binsertAdjacentHTML\b"), "insertAdjacentHTML"),
    (re.compile(r"\bouterHTML\s*=(?!=)"), "outerHTML assignment"),
]
URL_RE = re.compile(r"https?://[^\s\"'`)<>]*")
URL_OK = {
    "http://www.w3.org/2000/svg",
    "http://www.w3.org/1999/xlink",
    # Single clickable documentation link in the editor help panel (never fetched automatically).
    "https://github.com/nomadbeni/ha-hvac-drawer/blob/main/docs/GUIDE.md",
}
SECTION_RE = re.compile(r"^// ---- (src/\S+) ----\s*$")

failures = []


def fail(where, msg):
    failures.append("%s: %s" % (where, msg))


def run(args):
    return subprocess.run(args, cwd=ROOT, capture_output=True, text=True)


def read_text(rel):
    """Return file text, or None for missing/binary files."""
    path = os.path.join(ROOT, rel)
    try:
        with open(path, "rb") as fh:
            data = fh.read()
    except OSError:
        return None
    if b"\0" in data:
        return None
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return None


def list_files():
    r = run(["git", "ls-files", "-co", "--exclude-standard"])
    if r.returncode != 0:
        fail("git", "git ls-files failed: " + r.stderr.strip())
        return []
    return [f for f in r.stdout.split("\n") if f]


def is_comment_line(line):
    s = line.lstrip()
    return s.startswith("//") or s.startswith("*") or s.startswith("/*")


def check_text_rules(files):
    for rel in files:
        text = read_text(rel)
        if text is None:
            continue
        for n, line in enumerate(text.split("\n"), 1):
            for m in EMAIL_RE.finditer(line):
                if m.group(0) != OK_EMAIL:
                    fail("%s:%d" % (rel, n), "e-mail address not allowed: " + m.group(0))
            if rel in RULE_DOC_FILES:
                continue
            for rx, what in LINK_RULES:
                if rx.search(line):
                    fail("%s:%d" % (rel, n), "forbidden: " + what)


def js_files():
    out = []
    src = os.path.join(ROOT, "src")
    for dirpath, _, names in os.walk(src):
        for name in names:
            if name.endswith(".js"):
                out.append(os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, "/"))
    if os.path.isfile(os.path.join(ROOT, DIST_REL)):
        out.append(DIST_REL)
    return sorted(out)


def innerhtml_allowed(section):
    return section == "src/render/svg.js" or (section or "").startswith("src/symbols/")


def check_js_rules():
    for rel in js_files():
        text = read_text(rel)
        if text is None:
            continue
        is_dist = rel == DIST_REL
        section = None if is_dist else rel
        for n, line in enumerate(text.split("\n"), 1):
            if is_dist:
                m = SECTION_RE.match(line)
                if m:
                    section = m.group(1)
            if is_comment_line(line):
                continue
            where = "%s:%d" % (rel, n)
            for rx, what in JS_RULES:
                if rx.search(line):
                    fail(where, "forbidden JS: " + what)
            if "innerHTML" in line:
                if "static-markup" not in line:
                    fail(where, "innerHTML without 'static-markup' justification comment on the same line")
                if not innerhtml_allowed(section):
                    fail(where, "innerHTML outside src/render/svg.js and src/symbols/ (section: %s)" % section)
            if is_dist:
                for m in URL_RE.finditer(line):
                    if m.group(0) not in URL_OK:
                        fail(where, "URL in dist not allowed: " + m.group(0))


def check_hacs():
    raw = read_text("hacs.json")
    if raw is None:
        fail("hacs.json", "missing")
        return
    try:
        data = json.loads(raw)
    except ValueError as e:
        fail("hacs.json", "invalid JSON: %s" % e)
        return
    if not isinstance(data, dict):
        fail("hacs.json", "must be a JSON object")
        return
    for key in ("name", "homeassistant"):
        if not data.get(key):
            fail("hacs.json", "missing field: " + key)
    if data.get("filename") != "ha-hvac-drawer.js":
        fail("hacs.json", 'filename must be "ha-hvac-drawer.js"')
    if not os.path.isfile(os.path.join(ROOT, "dist", str(data.get("filename", "")))):
        fail("hacs.json", "dist/%s does not exist" % data.get("filename"))


def check_version():
    vsrc = read_text("src/version.js")
    m = re.search(r'const VERSION = "(\d+\.\d+\.\d+)";', vsrc or "")
    if not m:
        fail("src/version.js", 'const VERSION = "X.Y.Z"; not found')
        return
    ver = m.group(1)
    dist = read_text(DIST_REL)
    dm = re.search(r"HVAC Drawer v(\d+\.\d+\.\d+)", dist or "")
    if not dm:
        fail(DIST_REL, "header 'HVAC Drawer vX.Y.Z' not found")
    elif dm.group(1) != ver:
        fail(DIST_REL, "header version %s != src/version.js %s" % (dm.group(1), ver))
    cl = read_text("CHANGELOG.md") or ""
    if not re.search(r"^## \[%s\]" % re.escape(ver), cl, re.M):
        fail("CHANGELOG.md", "no heading '## [%s]'" % ver)


def check_dist_fresh():
    try:
        spec = importlib.util.spec_from_file_location("hd_build", os.path.join(ROOT, "tools", "build.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        expected = mod.bundle()
    except SystemExit as e:
        fail("tools/build.py", "cannot build: %s" % e)
        return
    except Exception as e:  # noqa: BLE001 - report any build problem
        fail("tools/build.py", "build error: %r" % e)
        return
    current = read_text(DIST_REL)
    if current is None:
        fail(DIST_REL, "missing, run: python3 tools/build.py")
    elif current != expected:
        fail(DIST_REL, "out of date, run: python3 tools/build.py")


def check_node_syntax():
    if not os.path.isfile(os.path.join(ROOT, DIST_REL)):
        fail(DIST_REL, "missing, cannot run node --check")
        return
    try:
        r = run(["node", "--check", DIST_REL])
    except FileNotFoundError:
        fail("node", "node not found (required for the syntax check)")
        return
    if r.returncode != 0:
        fail(DIST_REL, "node --check failed: " + (r.stderr.strip().splitlines() or ["?"])[0])


def check_ai_notice():
    readme = read_text("README.md") or ""
    if not re.search(r"\bMI\b", readme):
        fail("README.md", "Hungarian AI (MI) notice missing")
    if "AI notice" not in readme:
        fail("README.md", "English 'AI notice' section missing")
    if "entirely by AI" not in (read_text(DIST_REL) or ""):
        fail(DIST_REL, "AI notice ('entirely by AI') missing from header")


def check_commits():
    if run(["git", "rev-parse", "--verify", "-q", "origin/main"]).returncode != 0:
        print("note: origin/main not found, commit check skipped")
        return
    # --no-merges: on pull_request events CI checks out GitHub's synthetic merge
    # commit (committed by GitHub itself, no AI marker); the real
    # commits of the branch are still all checked.
    r = run(["git", "log", "--no-merges", "origin/main..HEAD", "--format=%H%x1f%an <%ae>%x1f%cn <%ce>%x1f%B%x1e"])
    if r.returncode != 0:
        fail("git", "git log failed: " + r.stderr.strip())
        return
    for rec in r.stdout.split("\x1e"):
        rec = rec.strip("\n")
        if not rec:
            continue
        sha, author, committer, body = (rec.split("\x1f") + ["", "", "", ""])[:4]
        where = "commit " + sha[:7]
        for who, val in (("author", author), ("committer", committer)):
            m = re.search(r"<([^>]*)>", val)
            if not m or m.group(1) != OK_EMAIL:
                fail(where, "%s e-mail must be the noreply address (got %s)" % (who, val))
        marks = [ln for ln in body.split("\n") if re.match(r"AI-generated: \S", ln)]
        if len(marks) != 1:
            fail(where, "message needs exactly one 'AI-generated: ...' line (found %d)" % len(marks))
        if re.search(r"Co-Authored-By", body, re.I):
            fail(where, "Co-Authored-By not allowed")
        if re.search(r"https?://(www\.)?(claude\.ai|chatgpt\.com)|Claude-Session:", body, re.I):
            fail(where, "chat/session link in message")


def main():
    steps = [
        ("e-mail / link / address rules", lambda: check_text_rules(list_files())),
        ("JS safety rules", check_js_rules),
        ("hacs.json", check_hacs),
        ("version consistency", check_version),
        ("dist up to date", check_dist_fresh),
        ("node --check", check_node_syntax),
        ("AI notice", check_ai_notice),
        ("commit hygiene", check_commits),
    ]
    for name, fn in steps:
        before = len(failures)
        fn()
        print("%-32s %s" % (name, "OK" if len(failures) == before else "FAIL"))
    if failures:
        print()
        for f in failures:
            print(f)
        print("\ncheck: %d problem(s)" % len(failures))
        return 1
    print("\ncheck: all rules pass")
    return 0


if __name__ == "__main__":
    sys.exit(main())
