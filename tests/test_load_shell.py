# SPDX-License-Identifier: Apache-2.0 OR MIT
"""The check that lets Qt load each file of the shell, with a stand-in for Quickshell."""
import contextlib
import io
import runpy
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import load_shell  # noqa: E402


class LoadShellTests(unittest.TestCase):
    """What is loaded, and what is said when a file is refused."""

    def setUp(self):
        """A small shell with a first file, a folder, a file at the top and a test."""
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.shell = self.folder / "shell"
        for name in ("shell.qml", "Top.qml", "Modules/Bar/Bar.qml", "tests/Mock.qml"):
            (self.shell / name).parent.mkdir(parents=True, exist_ok=True)
            (self.shell / name).write_text("Item {\n    inputOnly: true\n    clip: true\n}\n")

    def test_each_file_but_the_first_and_the_tests_is_loaded(self):
        """The first file imports each folder, and only the copy changes."""
        place = self.folder / "copy"
        self.assertEqual(load_shell.prepare(self.shell, place), 2)
        self.assertEqual((place / "parts.txt").read_text(), "Modules/Bar/Bar.qml\nTop.qml")
        self.assertIn("import qs.Modules.Bar as Part0\n", (place / "shell.qml").read_text())
        self.assertEqual((place / "Top.qml").read_text(), "Item {\n    clip: true\n}\n")
        self.assertIn("inputOnly", (self.shell / "Top.qml").read_text())

    def run_with(self, *lines):
        """Run the check with a program that says these lines in place of Quickshell."""
        programs = self.folder / "bin"
        programs.mkdir()
        (programs / "timeout").write_text("#!/bin/sh\n" + "".join(f"echo '{line}'\n" for line in lines))
        (programs / "timeout").chmod(0o755)
        said = io.StringIO()
        with (mock.patch.object(load_shell, "SHELL", self.shell), contextlib.redirect_stdout(said),
              mock.patch.dict(load_shell.os.environ, {"PATH": f"{programs}:/usr/bin:/bin"})):
            load_shell.main()
        return said.getvalue()

    def test_a_shell_that_loads_whole_passes(self):
        """The number of files is said."""
        self.assertEqual(self.run_with("WARN qml: LOADED 2 of 2", "later"), "shell: Qt loads all 2 files\n")

    def test_a_refused_file_fails_with_its_name(self):
        """What came before the first refused file is left out."""
        with self.assertRaises(SystemExit) as end:
            self.run_with("INFO begins", "WARN qml: REFUSED Top.qml Cannot override FINAL property", "LOADED 1 of 2")
        self.assertTrue(end.exception.code.startswith("REFUSED Top.qml"))

    def test_the_check_runs_when_it_is_called_as_a_program(self):
        """Without a built shell it stops with an error, and loads nothing."""
        with mock.patch("shutil.copytree", side_effect=FileNotFoundError), self.assertRaises(FileNotFoundError):
            runpy.run_path(load_shell.__file__, run_name="__main__")

    def test_a_quickshell_that_ends_early_fails(self):
        """All that it said is shown."""
        with self.assertRaises(SystemExit) as end:
            self.run_with("cannot open a screen")
        self.assertEqual(end.exception.code, "cannot open a screen\n")


if __name__ == "__main__":
    unittest.main()
