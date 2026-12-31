#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
"""How much of the Go code the tests run, and that it does not become less.

`go test -coverprofile=FILE ./...` writes the profile. A block of statements
that several packages name counts once. `core/coverage-floor.txt` holds the
lowest percentage of all of it; it is only ever raised. Most of that code is Dux
Shell's. In the files that we wrote every statement has to run: REUSE.toml, which
a program writes, names them. Files for Linux are only asked for on Linux.

Usage: scripts/go_coverage.py FILE
"""

from __future__ import annotations

import re
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FLOOR = ROOT / "core/coverage-floor.txt"
OURS = "MIT OR Apache-2.0"


def read(profile: str) -> dict[str, tuple[int, bool]]:
    """Each block of statements: how many there are, and whether they ran."""
    blocks: dict[str, tuple[int, bool]] = {}
    for line in profile.splitlines()[1:]:
        place, statements, times = line.rsplit(" ", 2)
        ran = blocks.get(place, (0, False))[1] or int(times) > 0
        blocks[place] = (int(statements), ran)
    return blocks


def share(blocks: dict[str, tuple[int, bool]]) -> float:
    """The percentage of statements that ran at least once."""
    total = sum(count for count, _ in blocks.values())
    if not total:
        sys.exit("the profile names no code")
    return 100 * sum(count for count, ran in blocks.values() if ran) / total


def own_files(record: str) -> list[str]:
    """The Go files that we wrote, without their tests."""
    entries = tomllib.loads(record)["annotations"]
    paths = [path for entry in entries if entry["SPDX-License-Identifier"] == OURS for path in entry["path"]]
    return [path for path in paths if path.endswith(".go") and not path.endswith("_test.go")]


def missing(blocks: dict[str, tuple[int, bool]], files: list[str], everywhere: bool) -> list[str]:
    """What did not run in these files. A file without a block was not built, and counts only when all are built."""
    faults = []
    for file in files:
        here = {place: ran for place, (_, ran) in blocks.items() if re.search(rf"(^|/){re.escape(file)}:", place)}
        faults += [f"{file}:{place.rpartition(':')[2]} never ran" for place, ran in here.items() if not ran]
        faults += [f"{file} is in no test"] * (everywhere and not here)
    return sorted(faults)


def main() -> int:
    """Compare one profile with the floor."""
    blocks = read(Path(sys.argv[1]).read_text(encoding="utf-8"))
    reached = share(blocks)
    floor = float(FLOOR.read_text(encoding="utf-8"))
    print(f"coverage of the Go code: {reached:.2f} %, at least {floor:g} % needed")
    files = own_files((ROOT / "REUSE.toml").read_text(encoding="utf-8"))
    faults = missing(blocks, files, everywhere=sys.platform == "linux")
    print("\n".join(faults) or f"every statement of our own {len(files)} files ran")
    return 0 if reached >= floor and not faults else 1


if __name__ == "__main__":
    sys.exit(main())
