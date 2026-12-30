"""The names of a patch from Dux Shell become ours, and no doubt is hidden."""
import importlib.util
import io
import re
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPT = Path(__file__).resolve().parent.parent / "scripts/translate-upstream.py"
spec = importlib.util.spec_from_file_location("translate_upstream", SCRIPT)
translate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(translate)

TABLE = "old\tnew\tfile\ngetIcon\ticonFor\ta.qml\ngetState\tfetchState\tcups.qml\nGetAll\tReadAll\ta.go\nGetAll\tEverything\tb.go\ngetMode\tsunMode\tsun.js\n"
FILES = {
    "docs/renamed.tsv": TABLE,
    "a.qml": "function iconFor(id) {}\n",
    "cups.qml": 'function fetchState() { ask("cups.getState") }\n',
    "a.go": "func ReadAll() {}\n",
    "b.go": "func Everything() {}\n",
    "command.qml": "function getMode() {}\n",
}


class TestTranslation(unittest.TestCase):
    """A small repository with names old and new."""

    def setUp(self):
        """Write the files and let Git list them."""
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        for name, text in FILES.items():
            (self.root / name).parent.mkdir(exist_ok=True)
            (self.root / name).write_text(text, encoding="utf-8")
        subprocess.run(["git", "init", "-q", self.root], check=True)
        subprocess.run(["git", "-C", self.root, "add", "-A"], check=True)

    def translated(self, path, line):
        """What becomes of one new line in a patch of this file, with the status and the doubts."""
        head = f"Subject: about getIcon\n\ndiff --git a/{path} b/{path}\n--- a/{path}\n+++ b/{path}\n@@ -1 +1 @@ getIcon\n"
        target, errors = io.StringIO(), io.StringIO()
        status = translate.main(self.root, io.StringIO(f"{head}+{line}\n-- \n2.51\n"), target, errors)
        self.assertTrue(target.getvalue().startswith(head) and target.getvalue().endswith("\n-- \n2.51\n"))
        return target.getvalue()[len(head) + 1:].split("\n")[0], status, errors.getvalue()

    def test_a_name_that_is_certain_becomes_ours(self):
        """The file knows its own new name; a new file takes the only one there is."""
        for path, line, ours in (
            ("a.qml", "x = getIcon(1) + forgetIcon", "x = iconFor(1) + forgetIcon"),
            ("new.qml", "x = getIcon(1)", "x = iconFor(1)"),
            ("cups.qml", 'getState(); ask("cups.getState")', 'fetchState(); ask("cups.getState")'),
            ("a.go", "GetAll()", "ReadAll()"),
            ("b.go", "GetAll()", "Everything()"),
        ):
            with self.subTest(path=path):
                self.assertEqual(self.translated(path, line), (ours, 0, ""))

    def test_a_name_that_somebody_asks_for_stays(self):
        """The command line still calls getMode."""
        self.assertEqual(self.translated("command.qml", "getMode()"), ("getMode()", 0, ""))

    def test_a_file_with_both_names_is_a_doubt(self):
        """A command keeps the old name while the function that it calls has a new one."""
        (self.root / "a.qml").write_text("function getIcon() { return iconFor() }\n", encoding="utf-8")
        self.assertEqual(self.translated("a.qml", "getIcon()"), ("getIcon()", 2, "a.qml: getIcon is now one of iconFor\n"))

    def test_a_doubt_is_told_and_not_guessed(self):
        """Two new names, or an old one that is still used elsewhere."""
        self.assertEqual(self.translated("c.go", "GetAll()"), ("GetAll()", 2, "c.go: GetAll is now one of Everything, ReadAll\n"))
        self.assertEqual(self.translated("c.qml", "getMode()"), ("getMode()", 2, "c.qml: getMode is now one of sunMode\n"))

    def test_the_program_reads_and_writes_a_patch(self):
        """Text that is no patch passes through unchanged."""
        with mock.patch.multiple(sys, stdin=io.StringIO("no patch\n"), stdout=io.StringIO()), self.assertRaises(SystemExit) as end:
            runpy.run_path(str(SCRIPT), run_name="__main__")
        self.assertEqual(end.exception.code, 0)


class TestCommands(unittest.TestCase):
    """What a person or a program calls with `dms ipc call`."""

    def test_no_command_has_been_renamed(self):
        """docs/renamed.tsv has no new name that is a command in the same file."""
        root, renamed = SCRIPT.parent.parent, []
        for line in (root / "docs/renamed.tsv").read_text(encoding="utf-8").splitlines()[1:]:
            old, new, path = line.split("\t")
            place = root / path
            text = place.read_text(encoding="utf-8") if place.suffix == ".qml" and place.is_file() else ""
            blocks = re.findall(r"^( *)IpcHandler \{\n(.*?)^\1\}", text, re.M | re.S)
            renamed += [(old, new) for _, block in blocks if re.search(rf"function {new}\(", block)]
        self.assertEqual(renamed, [])


if __name__ == "__main__":
    unittest.main()
