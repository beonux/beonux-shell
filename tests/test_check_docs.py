# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
"""A broken link is found, and a part from other people without a reason."""

import contextlib
import importlib.util
import io
import runpy
import subprocess
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"


def load(name):
    """A script of this repository as a module."""
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


links, parts = load("check_links"), load("check_dependencies")

PAGE = """# One page

## One page

[here](#one-page-1) [there](other.md#Part) ![a picture](gone.png) [no part](other.md#none)
[code](a.py#L2) [too far](a.py#L1-L9) `[not a link](nowhere.md)` [mail](mailto:a@example.org)
<https://example.org/good> <https://example.org/busy> <https://example.org/gone> <https://example.org/off>
[root](/other.md) [folder](sub) <a href="other.md">same</a> http://127.0.0.1/ [own](http://127.0.0.1:1/x)
```sh
[inside code](nowhere.md)
```
[ref]: nowhere.md
"""
OTHER = '# Other\n\n<a id="Part"></a>\n'


class Folder(unittest.TestCase):
    """A small repository made for the test."""

    def setUp(self):
        """A small repository with files of every kind."""
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name).resolve()
        (self.root / "sub").mkdir()
        for name, text in {"page.md": PAGE, "other.md": OTHER, "a.py": "1\n2\n", "sub/bad.md": "[x](y.md)\n"}.items():
            (self.root / name).write_text(text)

    def run_check(self, module, *words):
        """The answer of a check, and what it says."""
        said = io.StringIO()
        with mock.patch.object(sys, "argv", [module.__name__, *words]), contextlib.redirect_stdout(said):
            return module.main(), said.getvalue()


class TestLinks(Folder):
    """Links that lead nowhere."""

    def test_every_broken_link_is_named_with_its_line(self):
        """Links in code, to mail and to pages outside are left alone."""
        code, said = self.run_check(links, "--root", str(self.root), "--except", "sub/bad.md")
        self.assertEqual(code, 1)
        self.assertEqual(
            said.splitlines()[:-1],
            [
                "page.md:5: gone.png is not in the repository",
                "page.md:5: other.md#none has no such heading",
                "page.md:6: a.py#L1-L9 has 2 lines",
                "page.md:12: nowhere.md is not in the repository",
            ],
        )
        self.assertIn("4 outside (not asked for), 4 broken", said)

    def test_a_page_outside_that_is_gone_counts_as_broken(self):
        """One that only refuses a program is unknown."""

        def answer(request, timeout):
            """What each address says."""
            self.assertEqual(timeout, 20)
            end = request.full_url.rsplit("/", 1)[1]
            if end == "off":
                raise OSError("no network")
            if end != "good":
                raise urllib.error.HTTPError(request.full_url, {"busy": 429, "gone": 404}[end], "", None, io.BytesIO())
            return contextlib.nullcontext()

        with mock.patch("urllib.request.urlopen", answer):
            code, said = self.run_check(links, "--root", str(self.root), "--network")
        self.assertEqual(code, 1)
        for line in (
            "unknown: https://example.org/busy answers 429",
            "https://example.org/gone answers 404",
            "https://example.org/off cannot be reached: no network",
            "sub/bad.md:1: y.md is not",
        ):
            self.assertIn(line, said)
        self.assertNotIn("example.org/good", said)

    def test_links_count_only_files_that_git_knows(self):
        """A file that Git ignores is not there for anybody else."""
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        (self.root / ".gitignore").write_text("other.md\n")
        self.assertNotIn(self.root / "other.md", links.files_in(self.root))
        self.assertIn(self.root / "page.md", links.files_in(self.root))


class TestDependencies(Folder):
    """Parts from other people."""

    def test_a_part_without_a_reason_is_named(self):
        """And one that left, one too many, and a number that is too high."""
        (self.root / "docs").mkdir()
        (self.root / "docs/DEPENDENCIES.md").write_text("| `example.org/used` | why |\n| `gone` | why |\n")
        (self.root / "go.mod").write_text("require (\n\texample.org/used v1.0.0\n\texample.org/along v1.0.0 // indirect\n)\n")
        (self.root / "tools.txt").write_text("ruff==1.0\n")
        (self.root / "ci").mkdir()
        (self.root / "ci/a.yml").write_text("- uses: some/action@v1\n- uses: some/action@v1\n- uses: ./own@x\n")
        (self.root / "dependency-baseline.json").write_text('{"go.mod": 1, "tools.txt": 2, "ci": 1}')
        self.assertEqual(parts.faults_in(self.root), [
            "go.mod: 2, 1 allowed. A new one needs the owner's yes by name.",
            "tools.txt: 1, 2 allowed. Write the smaller number down.",
            "docs/DEPENDENCIES.md gives no reason for ruff",
            "docs/DEPENDENCIES.md gives no reason for some/action",
            "docs/DEPENDENCIES.md explains gone, which is not used",
        ])

    def test_each_part_of_this_repository_has_its_reason(self):
        """The check as the gate calls it."""
        with contextlib.redirect_stdout(io.StringIO()) as said, self.assertRaises(SystemExit) as end:
            runpy.run_path(str(SCRIPTS / "check_dependencies.py"), run_name="__main__")
        self.assertEqual(end.exception.code, 0, said.getvalue())

    def test_the_link_check_runs_as_a_program(self):
        """As the gate calls it."""
        asked = mock.patch.object(sys, "argv", ["check_links", "--help"])
        with asked, contextlib.redirect_stdout(io.StringIO()), self.assertRaises(SystemExit) as end:
            runpy.run_path(str(SCRIPTS / "check_links.py"), run_name="__main__")
        self.assertEqual(end.exception.code, 0)


if __name__ == "__main__":
    unittest.main()
