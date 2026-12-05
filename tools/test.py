#!/usr/bin/env python3
"""Run all tests (Python standard library only).

Usage: python3 tools/test.py [--unit-only] [extra args for the browser test,
       e.g. --update-screenshots]

1. unit tests: node --test on test/unit/*.test.mjs
2. browser tests: test/browser_test.py with a Python that has Playwright
   (current interpreter, else .venv/bin/python). Without Playwright the run
   FAILS, unless --unit-only was given (then the browser part is SKIPPED).
"""
import glob
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def has_playwright(py):
    try:
        return subprocess.run([py, "-c", "import playwright"], capture_output=True).returncode == 0
    except OSError:
        return False


def main(argv):
    unit_only = "--unit-only" in argv
    extra = [a for a in argv if a != "--unit-only"]
    ok = True

    print("== unit tests ==")
    files = sorted(glob.glob(os.path.join(ROOT, "test", "unit", "*.test.mjs")))
    if not files:
        print("FAIL: no unit tests found in test/unit/*.test.mjs")
        ok = False
    else:
        try:
            if subprocess.run(["node", "--test"] + files, cwd=ROOT).returncode != 0:
                print("FAIL: unit tests failed")
                ok = False
        except FileNotFoundError:
            print("FAIL: node not found (required for the unit tests)")
            ok = False

    print("== browser tests ==")
    if unit_only:
        print("browser tests SKIPPED (--unit-only)")
    else:
        script = os.path.join(ROOT, "test", "browser_test.py")
        venv_py = os.path.join(ROOT, ".venv", "bin", "python")
        py = None
        for cand in (sys.executable, venv_py):
            if os.path.isfile(cand) and has_playwright(cand):
                py = cand
                break
        if not os.path.isfile(script):
            print("FAIL: test/browser_test.py does not exist")
            ok = False
        elif py is None:
            print("FAIL: Playwright not available (install it into .venv, or use --unit-only to skip the browser tests)")
            ok = False
        elif subprocess.run([py, script] + extra, cwd=ROOT).returncode != 0:
            print("FAIL: browser tests failed")
            ok = False

    print("tests: " + ("all passed" if ok else "FAILED"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
