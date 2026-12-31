#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
"""How hard each Go function is to read, measured with golangci-lint.

The limits are those of scripts/complexity_check.py. A file that is the
same as in Dux Shell's revision of upstream.lock is not measured: we did
not write it. Every other one is, so a file that we touch may not get
worse. `core/complexity-baseline.txt` lists what was over a limit before.

golangci-lint has no Halstead difficulty, and it reads the files of the
system that GOOS names: Linux here.

Usage:
    scripts/go_complexity.py            # compare with the baseline
    scripts/go_complexity.py --update   # write a baseline that is no longer
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import complexity_check as gate  # noqa: E402

ROOT = gate.ROOT
BASELINE = ROOT / "core/complexity-baseline.txt"
# The version of core/.pre-commit-config.yaml.
TOOL = "github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.14.0"
SETTINGS = {
    "version": "2",
    "linters": {
        "default": "none",
        "enable": ["gocyclo", "gocognit", "funlen"],
        "settings": {
            "gocyclo": {"min-complexity": gate.CEILINGS["cyclomatic"]},
            "gocognit": {"min-complexity": gate.CEILINGS["cognitive"]},
            "funlen": {"lines": gate.CEILINGS["sloc"], "statements": -1, "ignore-comments": True},
        },
    },
    "issues": {"max-issues-per-linter": 0, "max-same-issues": 0},
}
SAID = {
    "cyclomatic": re.compile(r"cyclomatic complexity (\d+) of func `(.+)`"),
    "cognitive": re.compile(r"cognitive complexity (\d+) of func `(.+)`"),
    "sloc": re.compile(r"Function '(?P<name>.+)' is too long \((?P<value>\d+) >"),
}


def ours() -> list[str]:
    """Every Go file that differs from Dux Shell's, and that is still there."""
    base = (ROOT / "upstream.lock").read_text(encoding="utf-8").strip()
    if subprocess.run(["git", "cat-file", "-e", f"{base}^{{commit}}"], cwd=ROOT, capture_output=True, check=False).returncode:  # noqa: S603, S607
        sys.exit(f"Dux Shell's revision {base[:7]} is not in this clone. Fetch it with: make verify-upstream")
    names = gate.said_by("git", "diff", "--name-only", "--diff-filter=d", "-z", base, "--", "core/*.go").split("\0")
    return [name for name in names if name]


def run(call: list[str], **words: str) -> None:
    """Start one program in core. It ends the run when it fails."""
    subprocess.run(call, check=True, cwd=ROOT / "core", env={**os.environ, **words}, stdout=subprocess.DEVNULL)  # noqa: S603


def report() -> list[dict]:
    """Everything that golangci-lint finds over a limit."""
    with tempfile.TemporaryDirectory() as folder:
        settings, out = Path(folder, "settings.json"), Path(folder, "found.json")
        settings.write_text(json.dumps(SETTINGS), encoding="utf-8")
        # Built for this computer, and told only afterwards which system to read.
        run(["go", "install", TOOL], GOBIN=folder)
        run([f"{folder}/golangci-lint", "run", "-c", str(settings), "--issues-exit-code", "0", "--path-mode", "abs",
             "--output.json.path", str(out), "./..."], GOOS="linux", CGO_ENABLED="0")
        return json.loads(out.read_text(encoding="utf-8"))["Issues"] or []


def read(issue: dict) -> tuple[str, str, float]:
    """The function, the metric and the value that one finding names."""
    for metric, words in SAID.items():
        if found := words.search(issue["Text"]):
            name, value = (found["name"], found["value"]) if metric == "sloc" else (found[2], found[1])
            return name.rsplit(".", 1)[-1], metric, float(value)
    sys.exit(f"not understood: {issue['Text']}")


def measure(files: list[str]) -> gate.Over:
    """Our functions that are over a limit. Two of one name in a file count as the harder one."""
    found: gate.Over = {}
    for issue in report():
        path = str(Path(issue["Pos"]["Filename"]).resolve().relative_to(ROOT))
        if path in files:
            name, metric, value = read(issue)
            place = found.setdefault(f"{path}::{name}", {})
            place[metric] = max(value, place.get(metric, 0))
    return found


def main() -> int:
    """Measure, compare, and say what is over."""
    files = ours()
    gate.BASELINE = BASELINE
    return gate.judge(measure(files) | gate.long_files(files), len(files))


if __name__ == "__main__":
    sys.exit(main())
