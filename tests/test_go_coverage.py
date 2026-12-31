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
        # On Linux every file of ours has to be in the profile, and this one is made up.
        for change in (mock.patch.object(gate, "FLOOR", self.floor), mock.patch.object(gate.sys, "platform", "test")):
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
        status, said = self.run_gate(75)
        self.assertEqual(status, 0)
        self.assertIn("coverage of the Go code: 75.00 %, at least 75 % needed\nevery statement of our own", said)

    def test_less_go_code_reached_than_the_floor_stops_the_gate(self):
        """By however little."""
        self.assertEqual(self.run_gate(75.1)[0], 1)

    def test_an_empty_go_profile_is_no_success(self):
        """Tests that did not run reach nothing."""
        self.profile.write_text("mode: atomic\n", encoding="utf-8")
        with self.assertRaisesRegex(SystemExit, "names no code"):
            self.run_gate(0)

    def test_every_statement_of_a_file_that_we_wrote_has_to_run(self):
        """Files of Dux Shell and tests are not asked for, and a file for Linux only where it is built."""
        entry = '[[annotations]]\npath = ["{}"]\nSPDX-License-Identifier = "{}"\n'
        record = "".join(entry.format(*of) for of in (
            ("core/ours.go", gate.OURS), ("core/ours_test.go", gate.OURS), ("core/linux.go", gate.OURS),
            ("scripts/ours.py", gate.OURS), ("core/theirs.go", "MIT")))
        files = gate.own_files(record)
        self.assertEqual(files, ["core/ours.go", "core/linux.go"])
        lines = ("x/core/ours.go:1.1,2.2 1 4", "x/core/ours.go:3.1,4.2 2 0", "x/core/theirs.go:1.1,2.2 1 0",
                 "x/core/not-ours.go:1.1,2.2 1 0")
        blocks = gate.read("\n".join(["mode: atomic", *lines]))
        self.assertEqual(gate.missing(blocks, files, False), ["core/ours.go:3.1,4.2 never ran"])
        self.assertEqual(gate.missing(blocks, files, True), ["core/linux.go is in no test", "core/ours.go:3.1,4.2 never ran"])

    def test_an_untested_statement_of_ours_stops_the_gate(self):
        """Also when all of the code is over its floor."""
        with mock.patch.object(gate, "missing", return_value=["core/a.go:1.1,2.2 never ran"]):
            self.assertEqual(self.run_gate(0)[0], 1)

    def test_the_go_coverage_gate_runs_as_a_program(self):
        """It reads the floor of this repository, which this profile does not reach."""
        self.profile.write_text("mode: atomic\na.go:1.1,2.2 1 0\n", encoding="utf-8")
        with mock.patch.object(sys, "argv", ["gate", str(self.profile)]), redirect_stdout(io.StringIO()), \
                self.assertRaises(SystemExit):
            runpy.run_path(str(PLACE), run_name="__main__")


if __name__ == "__main__":
    unittest.main()
