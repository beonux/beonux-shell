#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""The Go libraries inside `dms`, for the list of parts of a release.

Go itself says which modules the program for Linux is built from. Each one has its licence in a file beside it, and one
whose licence nobody recognises stops the release: a person has to read it first.
"""

from __future__ import annotations

import os
import re
import subprocess
from pathlib import Path

SAY = "{{with .Module}}{{if not .Main}}{{.Path}}\t{{.Version}}\t{{.Dir}}{{end}}{{end}}"
LIST = ["go", "list", "-e", "-deps", "-tags", "distro_binary withshell", "-f", SAY, "./cmd/dms"]
TEXT = re.compile(r"(licen[cs]e|copying|unlicense)", re.IGNORECASE)
# What the text of a licence says. The first one that fits counts.
SAYS = (
    ("GPL-3.0-only", r"^GNU GENERAL PUBLIC LICENSE Version 3"),
    ("FTL OR GPL-2.0-or-later", r"Freetype-Go software is subject to your choice"),
    ("Apache-2.0", r"Apache License\s+Version 2\.0"),
    ("MPL-2.0", r"Mozilla Public License,? [Vv]ersion 2\.0"),
    ("BSD-3-Clause", r"Redistribution and use.*[Nn]either the name"),
    ("BSD-2-Clause", r"Redistribution and use"),
    ("ISC", r"Permission to use, copy, modify, and(/or)? distribute"),
    ("MIT", r"Permission is hereby granted, free of charge"),
)

# This version came without the text. Its author added it to the repository in March 2026.
ELSEWHERE = {"github.com/yeqown/reedsolomon@v1.0.0": "MIT"}


def licence(folder: Path) -> str:
    """The licence that the texts in the folder of a library give."""
    texts = sorted(path for path in folder.iterdir() if path.is_file() and TEXT.match(path.name))
    for text in texts:
        words = " ".join(text.read_text(encoding="utf-8", errors="replace").split())
        for name, sign in SAYS:
            if re.search(sign, words, re.DOTALL):
                return name
    raise SystemExit(f"go_libraries.py: no licence that we know in {folder}")


def package(line: str) -> dict[str, object]:
    """The entry of one library, from the line that Go says about it."""
    name, version, folder = line.split("\t")
    return {
        "SPDXID": "SPDXRef-Go-" + re.sub(r"[^A-Za-z0-9.-]", "-", f"{name}-{version}"),
        "name": name,
        "versionInfo": version,
        "downloadLocation": f"https://proxy.golang.org/{re.sub('[A-Z]', lambda big: '!' + big[0].lower(), name)}/@v/{version}.zip",
        "filesAnalyzed": False,
        "licenseConcluded": "NOASSERTION",
        "licenseDeclared": ELSEWHERE.get(f"{name}@{version}") or licence(Path(folder)),
        "copyrightText": "NOASSERTION",
        "externalRefs": [
            {
                "referenceCategory": "PACKAGE-MANAGER",
                "referenceType": "purl",
                "referenceLocator": f"pkg:golang/{name}@{version}",
            }
        ],
    }


def together(root: Path, libraries: list[dict[str, object]]) -> str:
    """The licences of the finished program: those of our files, in REUSE.toml, and those of the libraries."""
    ours = re.findall(r'(?m)^SPDX-License-Identifier = "([^"]+)"$', (root / "REUSE.toml").read_text(encoding="utf-8"))
    names = {*ours, *(str(library["licenseDeclared"]) for library in libraries)}
    return " AND ".join(f"({name})" if " OR " in name else name for name in sorted(names))


def lines(core: Path) -> list[str]:
    """What Go says about every library in the program that is built from this folder."""
    env = {**os.environ, "GOWORK": "off", "CGO_ENABLED": "0", "GOOS": "linux"}
    said = subprocess.run(LIST, cwd=core, env=env, check=True, capture_output=True, text=True).stdout  # noqa: S603
    return sorted({line for line in said.splitlines() if line})


def packages(core: Path) -> list[dict[str, object]]:
    """The entry of every library in the program."""
    return [package(line) for line in lines(core)]


def texts(core: Path) -> str:
    """The licence texts of the libraries, each with the name of what it belongs to."""
    parts = ["These libraries of others are inside dms. Thank you to everybody who wrote them."]
    for line in lines(core):
        name, version, folder = line.split("\t")
        # Beside a vendor folder, as in the source of a release, Go names no folder.
        place = Path(folder) if folder else core / "vendor" / name
        files = sorted(path for path in place.iterdir() if path.is_file() and TEXT.match(path.name))
        said = [path.read_text(encoding="utf-8", errors="replace").strip() for path in files]
        text = "\n\n".join(said) or f"No text came with it. Its licence is {ELSEWHERE[f'{name}@{version}']}."
        parts.append(f"{name} {version}\n\n{text}")
    return f"\n\n{'=' * 78}\n\n".join(parts) + "\n"


if __name__ == "__main__":
    print(texts(Path(__file__).resolve().parents[1] / "core"), end="")
