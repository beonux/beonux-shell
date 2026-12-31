#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""Hold the number of parts from other people, which may only get smaller.

`dependency-baseline.json` gives the number for each list. More fail, because a
new one needs the owner's yes by name. Fewer fail as well, until the smaller
number is written down. Each one that we ask for ourselves stands in
docs/DEPENDENCIES.md with its reason, and nothing stands there that has left.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE = re.compile(r"^\t([^\s/]+\.[^\s]+) v\S+( // indirect)?$", re.MULTILINE)
ACTION = re.compile(r"uses:\s+([^@\s.][^@\s]*)@")
PINNED = re.compile(r"^([A-Za-z0-9._-]+)==", re.MULTILINE)
NAMED = re.compile(r"^\| `([^`]+)`", re.MULTILINE)


def parts_in(path: Path) -> tuple[int, set[str]]:
    """How many parts a list holds, and those that we ask for ourselves."""
    if path.is_dir():
        actions = {name for file in path.glob("*.yml") for name in ACTION.findall(file.read_text(encoding="utf-8"))}
        return len(actions), actions
    text = path.read_text(encoding="utf-8")
    if path.name == "go.mod":
        modules = MODULE.findall(text)
        return len(modules), {name for name, indirect in modules if not indirect}
    names = set(PINNED.findall(text))
    return len(names), names


def faults_in(root: Path) -> list[str]:
    """What is wrong with the lists of a repository, and with the page that explains them."""
    baseline = json.loads((root / "dependency-baseline.json").read_text(encoding="utf-8"))
    explained = set(NAMED.findall((root / "docs/DEPENDENCIES.md").read_text(encoding="utf-8")))
    faults, asked = [], set()
    for name, allowed in baseline.items():
        count, ours = parts_in(root / name)
        asked |= ours
        if count > allowed:
            faults.append(f"{name}: {count}, {allowed} allowed. A new one needs the owner's yes by name.")
        if count < allowed:
            faults.append(f"{name}: {count}, {allowed} allowed. Write the smaller number down.")
    faults += [f"docs/DEPENDENCIES.md gives no reason for {name}" for name in sorted(asked - explained)]
    faults += [f"docs/DEPENDENCIES.md explains {name}, which is not used" for name in sorted(explained - asked)]
    return faults


if __name__ == "__main__":
    found = faults_in(ROOT)
    print("\n".join(found) or "Every part from other people has its reason, and none is new.")
    sys.exit(1 if found else 0)
