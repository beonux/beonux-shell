#!/usr/bin/env python3
"""Deterministic SPDX 2.3 JSON SBOM generator for `beonux/beonux-shell`.

    scripts/sbom.py [--libraries] [--output FILE]   the files, and with --libraries the Go libraries inside `dms` too
    scripts/sbom.py --verify                        write it twice, and compare
"""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

import go_libraries

SPDX_VERSION = "SPDX-2.3"
SCHEMA_VERSION = "beonux.sbom.v1"
REPO_NAME = "beonux-shell"
NAMESPACE_BASE = "https://beonux.org/spdx"
SHELL = "SPDXRef-Package-beonux-shell"


def relation(first: str, kind: str, second: str) -> dict[str, str]:
    """Who has to do with whom."""
    return {"spdxElementId": first, "relationshipType": kind, "relatedSpdxElement": second}


def with_libraries(doc: dict[str, object], root: Path) -> dict[str, object]:
    """The same document with the program and the libraries inside it."""
    libraries = go_libraries.packages(root / "core")
    shell = {
        "SPDXID": SHELL,
        "name": REPO_NAME,
        "versionInfo": (root / "quickshell/VERSION").read_text(encoding="utf-8").strip(),
        "downloadLocation": f"git+https://github.com/beonux/{REPO_NAME}",
        "filesAnalyzed": False,
        "licenseConcluded": "NOASSERTION",
        "licenseDeclared": go_libraries.together(root, libraries),
        "licenseComments": "REUSE.toml names the licence of each of our files.",
        "copyrightText": "NOASSERTION",
    }
    needs = [relation(SHELL, "DEPENDS_ON", str(library["SPDXID"])) for library in libraries]
    return {
        **doc,
        "packages": [shell, *libraries],
        "relationships": [relation("SPDXRef-DOCUMENT", "DESCRIBES", SHELL), *needs],
    }


def known_to_git(root: Path) -> list[Path] | None:
    """The files that git knows and that are still there, or nothing without git."""
    git_bin = shutil.which("git")
    if not git_bin:
        return None
    res = subprocess.run(  # noqa: S603
        [git_bin, "-C", str(root), "ls-files", "-z"],
        capture_output=True,
        check=False,
    )
    if res.returncode != 0 or not res.stdout:
        return None
    rels = [p for p in res.stdout.decode("utf-8").split("\0") if p]
    return [root / r for r in sorted(rels)]


def list_tracked_files(root: Path) -> list[Path]:
    """Return sorted regular tracked files (falling back to tree scan)."""
    files = known_to_git(root)
    if files is None:
        files = [p for p in sorted(root.rglob("*")) if ".git" not in p.parts]
    return [f for f in files if f.is_file() and not f.is_symlink()]


def sha256_file(path: Path) -> str:
    """Compute lowercase hexadecimal SHA-256 digest of `path`."""
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def build_spdx_document(root: Path) -> dict[str, object]:
    """Construct a deterministic SPDX 2.3 JSON document for `root`."""
    files = list_tracked_files(root)
    entries: list[dict[str, object]] = []
    agg = hashlib.sha256()
    for idx, fpath in enumerate(files, start=1):
        rel = fpath.relative_to(root).as_posix()
        digest = sha256_file(fpath)
        agg.update(f"{rel}:{digest}\n".encode())
        entries.append(
            {
                "SPDXID": f"SPDXRef-File-{idx}",
                "fileName": rel,
                "checksums": [{"algorithm": "SHA256", "checksumValue": digest}],
            }
        )
    tree_hash = agg.hexdigest()
    return {
        "spdxVersion": SPDX_VERSION,
        "dataLicense": "CC0-1.0",
        "SPDXID": "SPDXRef-DOCUMENT",
        "name": f"beonux-{REPO_NAME}",
        "documentNamespace": f"{NAMESPACE_BASE}/{REPO_NAME}/{tree_hash[:16]}",
        "creationInfo": {
            "created": "2026-01-01T00:00:00Z",
            "creators": ["Tool: beonux-sbom-0.0.1"],
        },
        "beonuxSchema": SCHEMA_VERSION,
        "repository": f"beonux/{REPO_NAME}",
        "fileCount": len(entries),
        "treeSha256": tree_hash,
        "files": entries,
    }


def serialize_spdx(doc: dict[str, object]) -> str:
    """Serialize an SPDX document deterministically."""
    return json.dumps(doc, indent=2, sort_keys=True) + "\n"


def verify_determinism(root: Path) -> tuple[bool, int, str]:
    """Build the SBOM twice and assert byte-for-byte reproducibility."""
    first = serialize_spdx(build_spdx_document(root))
    second_doc = build_spdx_document(root)
    second = serialize_spdx(second_doc)
    return first == second, int(second_doc["fileCount"]), str(second_doc["treeSha256"])


def main(argv: list[str] | None = None) -> int:
    """CLI entry point supporting `--verify` and `--output <path>`."""
    args = argv if argv is not None else sys.argv[1:]
    root = Path(__file__).resolve().parents[1]
    if "--verify" in args:
        ok, count, digest = verify_determinism(root)
        if not ok:
            print("[sbom] FAIL: non-deterministic SBOM output", file=sys.stderr)
            return 1
        print(
            f"[sbom] PASS: beonux/{REPO_NAME} SPDX-2.3 deterministic "
            f"(files={count}, tree_sha256={digest[:16]}...)"
        )
        return 0
    doc = build_spdx_document(root)
    payload = serialize_spdx(with_libraries(doc, root) if "--libraries" in args else doc)
    if "--output" in args:
        out_path = Path(args[args.index("--output") + 1])
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(payload, encoding="utf-8")
        return 0
    sys.stdout.write(payload)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
