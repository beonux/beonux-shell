# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""The text beside a release has one layout."""

from __future__ import annotations

import io
import runpy
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import release_text  # noqa: E402

TITLE = "# beonux shell 0.0.2"
LINES = "* **One**: the first.\n* **Two**: the second.\n"
GITHUB = """<!-- made by GitHub -->

## What's Changed
* A change by @someone in https://example.org/1

**Full Changelog**: https://example.org/compare/v0.0.1...v0.0.2
"""


class ReleaseText(unittest.TestCase):
    """A release, and a trial of one."""

    def setUp(self) -> None:
        """A folder with a changelog and the checksums of two files."""
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        (self.folder / "dist").mkdir()
        (self.folder / "dist/SHA256SUMS").write_text("ab  one\ncd  two\n", encoding="utf-8")
        self.write(TITLE)

    def write(self, title: str, lines: str = LINES) -> None:
        """A changelog with older versions behind the new one."""
        old = "# 1.5.0\n\n## Highlights\n\n* **Old**: long ago.\n"
        said = f"{title}\n\n## Highlights\n\n{lines}\n## Changes\n\n- More\n\n{old}"
        (self.folder / "CHANGELOG.MD").write_text(said, encoding="utf-8")

    def test_a_release_has_its_four_parts_in_order(self) -> None:
        """Highlights, changes, checksums and the link, and no remark of a program."""
        self.assertEqual(
            release_text.text("0.0.2", GITHUB, self.folder),
            "## Highlights ⭐️\n\n* **One**: the first.\n* **Two**: the second.\n\n"
            "## What's Changed\n* A change by @someone in https://example.org/1\n\n"
            "## Checksums\n\nSHA-256 of every asset attached to this release:\n\n```text\nab  one\ncd  two\n```\n\n"
            "**Full Changelog**: https://example.org/compare/v0.0.1...v0.0.2\n",
        )

    def test_only_a_trial_takes_an_unreleased_version(self) -> None:
        """A release whose changelog was not finished stops."""
        self.write(TITLE + " (unreleased)")
        said = release_text.text("0.0.2", None, self.folder)
        self.assertIn("GitHub fills this in for a signed tag.", said)
        self.assertTrue(said.endswith("a trial of beonux-shell 0.0.2\n"))
        with self.assertRaisesRegex(SystemExit, "unreleased"):
            release_text.text("0.0.2", GITHUB, self.folder)

    def test_a_release_has_two_to_four_highlights(self) -> None:
        """Those of an older version do not count."""
        for lines, number in (("", 0), ("* **One**: alone.\n", 1), ("* **One**: again.\n" * 5, 5)):
            self.write(TITLE, lines)
            with self.assertRaisesRegex(SystemExit, f"has {number} highlights"):
                release_text.text("0.0.2", GITHUB, self.folder)

    def test_the_next_release_of_this_shell_has_its_highlights(self) -> None:
        """The real changelog, as the trial on GitHub reads it."""
        version = (ROOT / "quickshell/VERSION").read_text(encoding="utf-8").strip()
        self.assertTrue(release_text.highlights((ROOT / "CHANGELOG.MD").read_text(encoding="utf-8"), version, trial=True))

    def test_the_program_reads_what_github_wrote(self) -> None:
        """With a file it is a release, and without one a trial."""
        self.write(TITLE)
        (self.folder / "github.md").write_text(GITHUB, encoding="utf-8")
        for words, seen in ((["0.0.2", "github.md"], "@someone"), (["0.0.2"], "a trial of")):
            shown = io.StringIO()
            with self.subTest(words), mock.patch.object(sys, "argv", ["release_text.py", *words]), redirect_stdout(shown):
                with mock.patch.object(Path, "read_text", self.reads(Path.read_text)):
                    runpy.run_path(str(ROOT / "scripts/release_text.py"), run_name="__main__")
            self.assertIn(seen, shown.getvalue())

    def reads(self, real):  # noqa: ANN001, ANN201
        """Read from the folder of this test what the program asks for by a short name."""
        return lambda path, **how: real(path if path.is_absolute() else self.folder / path, **how)


if __name__ == "__main__":
    unittest.main()
