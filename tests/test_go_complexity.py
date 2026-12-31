"""scripts/go_complexity.py: our own Go code may not get harder to read."""
import importlib.util
import io
import json
import runpy
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

PLACE = Path(__file__).resolve().parent.parent / "scripts" / "go_complexity.py"
SPEC = importlib.util.spec_from_file_location("go_complexity", PLACE)
go = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(go)


class GoComplexityTests(unittest.TestCase):
    """The gate, with golangci-lint and git saying what a test wants."""

    def setUp(self):
        """A folder with one file of ours and one that is the same as Dux Shell's."""
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name).resolve()
        (self.root / "core").mkdir()
        (self.root / "upstream.lock").write_text("abc\n", encoding="utf-8")
        for name in ("ours.go", "theirs.go"):
            (self.root / "core" / name).write_text("package x\n", encoding="utf-8")
        self.found, self.calls, self.absent = [], [], 0
        for owner, name, value in ((go, "ROOT", self.root), (go.gate, "ROOT", self.root),
                                   (go, "BASELINE", self.root / "known.txt"), (go.gate, "BASELINE", None),
                                   (go.gate, "said_by", self.git), (go.subprocess, "run", self.tool)):
            change = mock.patch.object(owner, name, value)
            change.start()
            self.addCleanup(change.stop)

    def git(self, *call):
        """One file differs from the revision that upstream.lock names."""
        self.assertIn("abc", call)
        return "core/ours.go\0"

    def tool(self, call, **how):
        """Git says whether the revision is here, and golangci-lint writes what was found."""
        if "cat-file" in call:
            return subprocess.CompletedProcess(call, self.absent)
        self.calls.append((call, how["env"]))
        if "run" in call:
            Path(call[call.index("--output.json.path") + 1]).write_text(json.dumps({"Issues": self.found}), encoding="utf-8")
        return None

    def finds(self, text, name="ours.go"):
        """One more finding in a file."""
        self.found.append({"Text": text, "Pos": {"Filename": str(self.root / "core" / name)}})

    def run_gate(self, *words):
        """Its status and what it writes."""
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["gate", *words]), redirect_stdout(out):
            return go.main(), out.getvalue()

    def test_a_clone_without_the_revision_says_what_to_do(self):
        """A stranger reads one sentence and no traceback."""
        self.absent = 128
        with self.assertRaisesRegex(SystemExit, "make verify-upstream"):
            self.run_gate()

    def test_go_code_below_every_limit_passes(self):
        """The tool is built for this computer and reads the files of Linux."""
        self.found = None
        self.assertEqual(self.run_gate(), (0, "complexity: 1 files, 0 known places over a limit\n"))
        self.assertEqual(self.calls[1][1]["GOOS"], "linux")

    def test_each_go_metric_over_its_limit_stops_the_gate(self):
        """A method counts under its own name, and of two with one name the harder one."""
        self.finds("cyclomatic complexity 11 of func `(*Picker).Run` is high (> 10)")
        self.finds("cyclomatic complexity 14 of func `(*Other).Run` is high (> 10)")
        self.finds("cognitive complexity 16 of func `work` is high (> 15)")
        self.finds("Function 'work' is too long (61 > 60)")
        status, said = self.run_gate()
        self.assertEqual(status, 1)
        self.assertEqual(said.splitlines(), ["core/ours.go::Run: cyclomatic=14 (limit 10)",
                                             "core/ours.go::work: cognitive=16 (limit 15)", "core/ours.go::work: sloc=61 (limit 60)"])

    def test_a_go_file_of_dux_shell_is_not_measured(self):
        """It is the same as in the revision that we took."""
        self.finds("cognitive complexity 99 of func `work` is high (> 15)", "theirs.go")
        self.assertEqual(self.run_gate()[0], 0)

    def test_known_go_places_pass_and_may_not_grow(self):
        """The baseline takes them once."""
        self.finds("cognitive complexity 16 of func `work` is high (> 15)")
        self.assertEqual(self.run_gate("--update"), (0, "baseline: 1 places\n"))
        self.assertEqual(self.run_gate()[0], 0)
        self.found[0]["Text"] = "cognitive complexity 17 of func `work` is high (> 15)"
        with self.assertRaisesRegex(SystemExit, "may not grow"):
            self.run_gate("--update")

    def test_words_that_the_go_gate_does_not_know_end_the_run(self):
        """A new version of the tool may say it in another way."""
        self.finds("this is hard")
        with self.assertRaisesRegex(SystemExit, "not understood: this is hard"):
            self.run_gate()

    def test_the_go_gate_runs_as_a_program(self):
        """It ends with the status of the check."""
        with mock.patch.dict(sys.modules, {"complexity_check": go.gate}), mock.patch.object(sys, "argv", ["gate"]), \
                redirect_stdout(io.StringIO()), self.assertRaises(SystemExit) as end:
            runpy.run_path(str(PLACE), run_name="__main__")
        self.assertEqual(end.exception.code, 0)


if __name__ == "__main__":
    unittest.main()
