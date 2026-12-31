#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""Write the text that stands beside the files of a release.

    scripts/release_text.py VERSION [GENERATED]

The highlights come from the top of CHANGELOG.MD, two to four of them. GENERATED is what GitHub writes about the merged
changes (`gh api repos/…/releases/generate-notes`); without it this is a trial, and that part says so. The checksums come
from dist/. (`release-notes.py` is another program: it came with Dux Shell and writes the notes of that project.)
"""

from __future__ import annotations

import re
import sys
from pathlib import Path


def highlights(changelog: str, version: str, trial: bool) -> list[str]:
    """The highlights of this version. Only a trial takes a version that is still called unreleased."""
    title, _, rest = changelog.partition("\n")
    names = {f"# beonux shell {version}"} | ({f"# beonux shell {version} (unreleased)"} if trial else set())
    if title not in names:
        raise SystemExit(f"CHANGELOG.MD begins with '{title}', and not with version {version}")
    section = rest.partition("## Highlights\n")[2].partition("\n#")[0]
    found = re.findall(r"^\* \*\*[^*]+\*\*: .+$", section, re.MULTILINE)
    if not 2 <= len(found) <= 4:
        raise SystemExit(f"CHANGELOG.MD: {version} has {len(found)} highlights, and a release has two to four")
    return found


def text(version: str, generated: str | None, folder: Path = Path()) -> str:
    """The whole text."""
    changed, _, link = (generated or "").partition("**Full Changelog**")
    changed = re.sub(r"<!--.*?-->", "", changed, flags=re.DOTALL).strip()
    first = highlights((folder / "CHANGELOG.MD").read_text(encoding="utf-8"), version, generated is None)
    sums = (folder / "dist/SHA256SUMS").read_text(encoding="utf-8").strip()
    parts = [
        "## Highlights ⭐️",
        "\n".join(first),
        changed or "## What's Changed\n\nGitHub fills this in for a signed tag.",
        "## Checksums",
        "SHA-256 of every asset attached to this release:",
        f"```text\n{sums}\n```",
        f"**Full Changelog**{link.rstrip()}" if link else f"**Full Changelog**: a trial of beonux-shell {version}",
    ]
    return "\n\n".join(parts) + "\n"


if __name__ == "__main__":
    print(text(sys.argv[1], Path(sys.argv[2]).read_text(encoding="utf-8") if sys.argv[2:] else None), end="")
