#!/usr/bin/env python3
"""Proofs without a gap, actions fixed by their commit, and a sentence for every Python function."""

from __future__ import annotations

import ast
import glob
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class TestQualityAssurance(unittest.TestCase):
    """Rules that hold for the repository as a whole."""

    def test_lean4_proofs_complete_and_sorry_free(self):
        """Verify Lean 4 project structure, theorems, zero sorry/admit/axiom, and CI workflow."""
        self.assertRegex((ROOT / "proofs/lean-toolchain").read_text(encoding="utf-8").strip(), r"^leanprover/lean4:v\d+\.\d+\.\d+$")
        lean_files = sorted(glob.glob(str(ROOT / "proofs/**/*.lean"), recursive=True))
        self.assertGreaterEqual(len(lean_files), 4)
        theorems = 0
        for lf in lean_files:
            src = Path(lf).read_text(encoding="utf-8")
            self.assertNotRegex(src, r"\b(sorry|admit|axiom)\b", f"forbidden escape in {lf}")
            theorems += len(re.findall(r"^\s*theorem\s+\w+", src, re.MULTILINE))
        self.assertGreaterEqual(theorems, 8)
        wf = (ROOT / ".github/workflows/lean.yml").read_text(encoding="utf-8")
        self.assertIn("leanprover/lean-action@", wf)

    def test_github_workflows_sha_pinned_and_codeql_present(self):
        """Verify every GitHub Action in .github/workflows uses a 40-char commit SHA."""
        self.assertTrue((ROOT / ".github/workflows/codeql.yml").is_file())
        uses_re = re.compile(r"uses:\s+([^\s#]+)")
        sha_re = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_./-]+)?@[0-9a-f]{40}$")
        for wf in sorted(glob.glob(str(ROOT / ".github/workflows/*.yml"))):
            body = Path(wf).read_text(encoding="utf-8")
            self.assertIn("permissions:", body, wf)
            for m in uses_re.finditer(body):
                self.assertRegex(m.group(1), sha_re, f"unpinned action {m.group(1)} in {wf}")

    def test_python_100_percent_docstring_coverage(self):
        """Verify every module, class, and public function in scripts/ and tests/ has a docstring."""
        missing = []
        for folder in ("scripts", "tests"):
            d = ROOT / folder
            if not d.is_dir():
                continue
            for p in sorted(d.glob("*.py")):
                rel = p.relative_to(ROOT).as_posix()
                tree = ast.parse(p.read_text(encoding="utf-8"), filename=rel)
                if not ast.get_docstring(tree):
                    missing.append(f"{rel}:<module>")
                for node in ast.walk(tree):
                    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                        if not node.name.startswith("_") and not ast.get_docstring(node):
                            missing.append(f"{rel}:{node.name}")
        self.assertEqual(missing, [], f"Missing Python docstrings: {missing}")


if __name__ == "__main__":
    unittest.main()
