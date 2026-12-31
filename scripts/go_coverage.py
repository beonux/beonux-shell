#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
"""How much of the Go code the tests run, and that it does not become less.

`go test -coverprofile=FILE ./...` writes the profile. A block of statements
that several packages name counts once. `core/coverage-floor.txt` holds the
lowest percentage; it is only ever raised.

Usage: scripts/go_coverage.py FILE
"""

from __future__ import annotations

import sys
from pathlib import Path

FLOOR = Path(__file__).resolve().parent.parent / "core/coverage-floor.txt"


def share(profile: str) -> float:
    """The percentage of statements that ran at least once."""
    blocks: dict[str, tuple[int, bool]] = {}
    for line in profile.splitlines()[1:]:
        place, statements, times = line.rsplit(" ", 2)
        ran = blocks.get(place, (0, False))[1] or int(times) > 0
        blocks[place] = (int(statements), ran)
    total = sum(count for count, _ in blocks.values())
    if not total:
        sys.exit("the profile names no code")
    return 100 * sum(count for count, ran in blocks.values() if ran) / total


def main() -> int:
    """Compare one profile with the floor."""
    reached = share(Path(sys.argv[1]).read_text(encoding="utf-8"))
    floor = float(FLOOR.read_text(encoding="utf-8"))
    print(f"coverage of the Go code: {reached:.2f} %, at least {floor:g} % needed")
    return 0 if reached >= floor else 1


if __name__ == "__main__":
    sys.exit(main())
