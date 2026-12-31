"""scripts/complexity_check.py: a function that gets harder to read is found, and a file that was not measured too."""
import importlib.util
import io
import json
import os
import runpy
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

PLACE = Path(__file__).resolve().parent.parent / "scripts" / "complexity_check.py"
SPEC = importlib.util.spec_from_file_location("complexity_check", PLACE)
gate = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(gate)


def page(name, cyclomatic=1):
    """What the tool says of a file with one function in one class."""
    metrics = {"cyclomatic": {"sum": cyclomatic}, "cognitive": {"sum": 0}, "halstead": {"difficulty": None}, "loc": {"sloc": 3}}
    function = {"kind": "function", "name": "work", "metrics": metrics, "spaces": []}
    return json.dumps({"name": name, "spaces": [{"kind": "class", "spaces": [function]}]})


class ComplexityTests(unittest.TestCase):
    """The gate, with a tool that says what a test wants."""

    def setUp(self):
        """A folder with one short file, and no baseline."""
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        (self.root / "a.py").write_text("x = 1\n", encoding="utf-8")
        (self.root / "empty.py").write_text("", encoding="utf-8")
        self.said = page("a.py")
        for name, value in {"ROOT": self.root, "BASELINE": self.root / "known.txt", "said_by": self.answer}.items():
            change = mock.patch.object(gate, name, value)
            change.start()
            self.addCleanup(change.stop)

    def answer(self, *call):
        """git names three files, one of which is gone. The tool answers what was set."""
        return "a.py\0empty.py\0gone.py\0" if call[0] == "git" else self.said

    def run_gate(self, *words):
        """Its status and what it writes."""
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["gate", *words]), redirect_stdout(out):
            return gate.main(), out.getvalue()

    def test_simple_functions_pass_the_gate(self):
        """Nothing is over a limit."""
        self.assertEqual(self.run_gate(), (0, "complexity: 2 files, 0 known places over a limit\n"))

    def test_a_new_function_over_a_limit_stops_the_gate(self):
        """It is named with its value and the limit."""
        self.said = page("a.py", 11)
        self.assertEqual(self.run_gate(), (1, "a.py::work: cyclomatic=11 (limit 10)\n"))

    def test_a_known_function_may_stay_and_may_not_get_worse(self):
        """The baseline is written once, keeps its first lines, and never grows."""
        gate.BASELINE.write_text("# What was there before.\n", encoding="utf-8")
        self.said = page("a.py", 12)
        self.assertEqual(self.run_gate("--update"), (0, "baseline: 1 places\n"))
        self.assertEqual(gate.BASELINE.read_text(encoding="utf-8"), "# What was there before.\na.py::work cyclomatic=12\n")
        self.assertEqual(self.run_gate()[0], 0)
        self.said = page("a.py", 13)
        self.assertEqual(self.run_gate()[0], 1)
        with self.assertRaisesRegex(SystemExit, "may not grow"):
            self.run_gate("--update")

    def test_a_file_that_is_too_long_stops_the_gate(self):
        """More than 500 lines."""
        (self.root / "a.py").write_text("x = 1\n" * 501, encoding="utf-8")
        self.assertEqual(self.run_gate(), (1, "a.py: lines=501 (limit 500)\n"))

    def test_a_file_that_was_not_measured_stops_the_gate(self):
        """A gate that forgets a folder says that all is right."""
        self.said = ""
        with self.assertRaisesRegex(SystemExit, "not measured: a.py"):
            self.run_gate()


class ToolTests(unittest.TestCase):
    """The programs that it calls."""

    def test_a_tool_that_is_not_there_says_how_to_get_it(self):
        """Not a page of Python."""
        self.assertEqual(gate.said_by("echo", "yes"), "yes\n")
        with self.assertRaisesRegex(SystemExit, "cargo install"):
            gate.said_by("no-such-tool-of-ours")

    def test_the_command_itself_ends_with_a_reason(self):
        """Run as a program, on a computer with none of the tools."""
        with mock.patch.dict(os.environ, {"PATH": ""}), self.assertRaisesRegex(SystemExit, "git not found"):
            runpy.run_path(str(PLACE), run_name="__main__")


if __name__ == "__main__":
    unittest.main()
