#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""Write REUSE.toml: who holds the rights in each file, and under which licence it is.

    scripts/licences.py write     make the record new
    scripts/licences.py check     fail when it is not the record of these files

Most of this repository is Dux Shell. A file that is the same as in the revision of upstream.lock, or was made from one
of its files, belongs to its authors. A file that we changed names them and us. Only a file that is new here is ours
alone. Files that Dux Shell took from others are in OTHERS, and the notices of the Wayland protocols are read from the
files themselves.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DUX = "2025 Avenge Media LLC"
OURS = "2026 Sebastien Rousseau"
BOTH = "MIT OR Apache-2.0"
SOUNDS = "quickshell/assets/sounds"
# What Dux Shell and we took from others: path, holders, licence.
OTHERS = (
    ("core/internal/highlight/**", ("2017 Alec Thomas",), "MIT"),
    ("core/pkg/ipp/**", ("The authors of go-ipp, see CREDITS.MD", DUX), "Apache-2.0"),
    ("quickshell/Common/suncalc.js", ("2025 Vladimir Agafonkin",), "BSD-2-Clause"),
    ("quickshell/assets/miraclewm.svg", ("2025 taseen ahnaf",), "CC-BY-SA-4.0"),
    ("quickshell/pictures/*.jpg", ("2018 Vitalis Hirschmann",), "LicenseRef-Unsplash"),
    ("quickshell/matugen/vsix-build/**", ("2025 DankLinux",), "MIT"),
    (f"{SOUNDS}/plasma/**", ("2024-2025 Gianmarco Gargiulo",), "CC-BY-SA-4.0"),
    (f"{SOUNDS}/freedesktop/audio-volume-change.*", ("Lucas McCallister",), "LicenseRef-CC-BY-SA"),
    (f"{SOUNDS}/freedesktop/message.*", ("Ivica Bukvic",), "LicenseRef-CC-BY-SA"),
    (f"{SOUNDS}/freedesktop/message-new-instant.*", ("Damien Sandras",), "GPL-2.0-or-later"),
    (f"{SOUNDS}/freedesktop/desktop-login.*", ("The Pidgin developers",), "GPL-2.0-only"),
    ("quickshell/assets/fonts/**", ("2016 The Inter Project Authors", "2026 The Beonux Project Authors"), "OFL-1.1"),
)
PROTOCOLS = "core/internal/proto/"
# The first words of the two licences that Wayland protocols have.
GRANTS = (("Permission is hereby granted, free of charge", "MIT"), ("Permission to use, copy, modify, distribute, and sell", "HPND-sell-variant"))
HOLDER = re.compile(r"(?im)^[\s/*#]*copyright\s+(?:©|\(c\))?\s*(\d{4}.*?)\s*$")
HEAD = """# Written by scripts/licences.py from upstream.lock and the files. Do not edit it: change the program and run it again.
version = 1
"""


def git(*words):
    """What git answers, one item for each line."""
    return subprocess.run(["git", "-c", "core.quotepath=off", *words], cwd=ROOT, check=True, capture_output=True, text=True).stdout.splitlines()


def changed(base):
    """The files that we changed or made from one of Dux Shell's, and the files that are new here."""
    ours, new = [], []
    for line in git("diff", "--cached", "--name-status", "--find-copies-harder", "-C40%", "-M40%", "-l0", "--no-ext-diff",
                    "--ignore-submodules", base):
        state, *paths = line.split("\t")
        if state != "D":
            (new if state == "A" else ours).append(paths[-1])
    return ours, new


def notice(text):
    """The holders and the licence that a Wayland protocol names at its top, or nothing."""
    flat = re.sub(r"[\s/*#]+", " ", text)
    licence = next((name for words, name in GRANTS if words in flat), None)
    holders = tuple(dict.fromkeys(re.sub(r"\s+", " ", holder) for holder in HOLDER.findall(text)))
    return (holders, licence) if licence and holders else None


def protocols():
    """The files of the Wayland protocols that carry a notice of their own."""
    for path in git("ls-files", PROTOCOLS):
        if found := notice((ROOT / path).read_text(encoding="utf-8")):
            yield (path, *found)


def block(paths, holders, licence):
    """One entry. The last one that fits a file counts, so the special ones follow the general."""
    listed = [f'"{path}"' for path in paths]
    names = ", ".join(f'"{holder}"' for holder in holders)
    return "\n".join(("", "[[annotations]]", "path = [", *(f"    {path}," for path in listed), "]", 'precedence = "override"',
                      f"SPDX-FileCopyrightText = [{names}]", f'SPDX-License-Identifier = "{licence}"', ""))


def record():
    """The whole text of REUSE.toml."""
    ours, new = changed((ROOT / "upstream.lock").read_text(encoding="utf-8").strip())
    parts = [block(["**"], [DUX], "MIT"), block(ours, [DUX, OURS], "MIT"), block(new, [OURS], BOTH)]
    parts += [block([path], holders, licence) for path, holders, licence in (*OTHERS, *protocols())]
    return HEAD + "".join(parts)


def main(order):
    """Write the record, or say that it is old."""
    file = ROOT / "REUSE.toml"
    told = record()
    if order == "write":
        file.write_text(told, encoding="utf-8")
    elif file.read_text(encoding="utf-8") != told:
        raise SystemExit("REUSE.toml is not the record of these files. Stage them, then: python3 scripts/licences.py write")
    print(f"licences: {told.count('[[annotations]]')} entries")


if __name__ == "__main__":
    main(*sys.argv[1:])
