# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""The libraries inside `dms`, in the list of parts of a release."""

from __future__ import annotations

import io
import json
import re
import runpy
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import go_libraries  # noqa: E402
import sbom  # noqa: E402

MIT = "Permission is hereby granted, free\nof charge, to any person"
BSD = "Redistribution and use in source and binary forms. Neither the name of the maker"


class GoLibraries(unittest.TestCase):
    """Go says what is inside, and the texts say under which licence."""

    def setUp(self) -> None:
        """Two libraries in folders, as Go keeps them."""
        self.place = Path(self.enterContext(tempfile.TemporaryDirectory()))
        for name, file, text in (("one", "LICENSE", MIT), ("two", "COPYING.txt", BSD)):
            (self.place / name).mkdir()
            (self.place / name / file).write_text(text, encoding="utf-8")
            (self.place / name / "README.md").write_text("Apache License Version 2.0", encoding="utf-8")

    def said(self, *lines: str) -> mock._patch:
        """What Go answers."""
        answer = subprocess.CompletedProcess([], 0, stdout="\n".join(lines) + "\n")
        return mock.patch.object(go_libraries.subprocess, "run", return_value=answer)

    def test_a_package_gets_the_text_of_each_library(self) -> None:
        """Also from a vendor folder, for which Go names no place, and from the one that came without a text."""
        (self.place / "vendor/example.org").mkdir(parents=True)
        (self.place / "two").rename(self.place / "vendor/example.org/two")
        (self.place / "none").mkdir()
        bare = f"github.com/yeqown/reedsolomon\tv1.0.0\t{self.place}/none"
        with self.said(f"example.org/one\tv1.0.0\t{self.place}/one", "example.org/two\tv2.1.0\t", bare):
            text = go_libraries.texts(self.place)
        self.assertIn(f"example.org/one v1.0.0\n\n{MIT}\n", text)
        self.assertIn(f"example.org/two v2.1.0\n\n{BSD}\n", text)
        self.assertIn("reedsolomon v1.0.0\n\nNo text came with it. Its licence is MIT.\n", text)
        self.assertNotIn("Apache License", text)
        shown = io.StringIO()
        with self.said(f"example.org/one\tv1.0.0\t{self.place}/one"), redirect_stdout(shown):
            runpy.run_path(str(ROOT / "scripts/go_libraries.py"), run_name="__main__")
        self.assertIn(MIT, shown.getvalue())

    def test_a_library_has_a_name_a_version_a_licence_and_an_address(self) -> None:
        """Go names a module once for each of its packages, and the list names it once."""
        one, two = f"example.org/One\tv1.0.0\t{self.place}/one", f"example.org/two\tv2.1.0\t{self.place}/two"
        with self.said(two, one, "", one):
            found = go_libraries.packages(self.place)
        self.assertEqual([part["name"] for part in found], ["example.org/One", "example.org/two"])
        self.assertEqual([part["licenseDeclared"] for part in found], ["MIT", "BSD-3-Clause"])
        self.assertEqual(found[0]["SPDXID"], "SPDXRef-Go-example.org-One-v1.0.0")
        self.assertEqual(found[0]["downloadLocation"], "https://proxy.golang.org/example.org/!one/@v/v1.0.0.zip")
        self.assertEqual(found[0]["externalRefs"][0]["referenceLocator"], "pkg:golang/example.org/One@v1.0.0")

    def test_an_unknown_licence_stops_the_release(self) -> None:
        """A person has to read it first."""
        (self.place / "one/LICENSE").write_text("Ask me.", encoding="utf-8")
        with self.assertRaisesRegex(SystemExit, "no licence that we know in .*one"):
            go_libraries.licence(self.place / "one")

    def test_a_text_that_was_added_later_counts_for_its_version_only(self) -> None:
        """The next version brings its own."""
        (self.place / "none").mkdir()
        line = f"github.com/yeqown/reedsolomon\tv1.0.0\t{self.place}/none"
        self.assertEqual(go_libraries.package(line)["licenseDeclared"], "MIT")
        with self.assertRaises(SystemExit):
            go_libraries.package(line.replace("v1.0.0", "v1.0.1"))

    def test_the_list_says_that_the_program_needs_each_library(self) -> None:
        """The files stay in the list, and the program and its libraries stand beside them."""
        shown = io.StringIO()
        with self.said(f"example.org/two\tv2.1.0\t{self.place}/two"), redirect_stdout(shown), mock.patch.object(
            sbom, "list_tracked_files", return_value=[ROOT / "README.md"]
        ):
            self.assertEqual(sbom.main(["--libraries"]), 0)
        said = json.loads(shown.getvalue())
        self.assertEqual([part["name"] for part in said["packages"]], ["beonux-shell", "example.org/two"])
        self.assertIn("BSD-3-Clause AND ", said["packages"][0]["licenseDeclared"])
        self.assertEqual(said["fileCount"], 1)
        self.assertEqual(
            [(way["relationshipType"], way["relatedSpdxElement"]) for way in said["relationships"]],
            [("DESCRIBES", sbom.SHELL), ("DEPENDS_ON", "SPDXRef-Go-example.org-two-v2.1.0")],
        )

    def test_the_recipe_names_the_licences_of_our_files_and_no_library_that_left(self) -> None:
        """The pages named the GPL-3.0 for two days after its library had gone."""
        recipe = (ROOT / "pkg/arch/PKGBUILD").read_text(encoding="utf-8")
        said = set(re.findall(r"(?m)^license=\('(.+)'\)$", recipe)[0].split(" AND "))
        self.assertLessEqual(set(go_libraries.together(ROOT, []).split(" AND ")), said)
        self.assertNotIn("GPL-3.0-only", said)
        modules = (ROOT / "core/go.mod").read_text(encoding="utf-8")
        for page in ("README.md", "docs/packaging.md"):
            for name in re.findall(r"library `([^`]+)`", (ROOT / page).read_text(encoding="utf-8")):
                self.assertIn(f"/{name} ", modules, page)


if __name__ == "__main__":
    unittest.main()
