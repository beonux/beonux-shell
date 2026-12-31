"""scripts/go_coverage.py: the tests may not reach less of the Go code than before."""
import importlib.util
import io
import runpy
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

PLACE = Path(__file__).resolve().parent.parent / "scripts" / "go_coverage.py"
SPEC = importlib.util.spec_from_file_location("go_coverage", PLACE)
gate = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(gate)
# Two packages name the first block, and only one of them runs it. The third block never runs.
PROFILE = "mode: atomic\na.go:1.1,2.2 3 0\na.go:1.1,2.2 3 7\na.go:3.1,4.2 1 0\n"


class GoCoverageTests(unittest.TestCase):
    """The gate, with a profile that a test writes."""

    def setUp(self):
        """A folder with the profile and the floor."""
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.profile, self.floor = Path(folder.name, "profile"), Path(folder.name, "floor")
        self.profile.write_text(PROFILE, encoding="utf-8")
        change = mock.patch.object(gate, "FLOOR", self.floor)
        change.start()
        self.addCleanup(change.stop)

    def run_gate(self, floor):
        """Its status and what it writes, with one floor."""
        self.floor.write_text(f"{floor}\n", encoding="utf-8")
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["gate", str(self.profile)]), redirect_stdout(out):
            return gate.main(), out.getvalue()

    def test_go_statements_count_once_however_many_packages_name_them(self):
        """Three of four ran."""
        self.assertEqual(self.run_gate(75), (0, "coverage of the Go code: 75.00 %, at least 75 % needed\n"))

    def test_less_go_code_reached_than_the_floor_stops_the_gate(self):
        """By however little."""
        self.assertEqual(self.run_gate(75.1)[0], 1)

    def test_an_empty_go_profile_is_no_success(self):
        """Tests that did not run reach nothing."""
        self.profile.write_text("mode: atomic\n", encoding="utf-8")
        with self.assertRaisesRegex(SystemExit, "names no code"):
            self.run_gate(0)

    def test_the_go_coverage_gate_runs_as_a_program(self):
        """It reads the floor of this repository, which this profile does not reach."""
        self.profile.write_text("mode: atomic\na.go:1.1,2.2 1 0\n", encoding="utf-8")
        with mock.patch.object(sys, "argv", ["gate", str(self.profile)]), redirect_stdout(io.StringIO()), \
                self.assertRaises(SystemExit):
            runpy.run_path(str(PLACE), run_name="__main__")


if __name__ == "__main__":
    unittest.main()
