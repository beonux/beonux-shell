#!/usr/bin/env python3
"""The list of files with their checksums."""

from __future__ import annotations

import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import sbom  # noqa: E402


class ListOfFiles(unittest.TestCase):
    """The list says the same for the same files."""

    def test_sbom_determinism_and_cli_branches(self) -> None:
        """Cover 100% of scripts/sbom.py including fallback scan and failure branch."""
        with tempfile.TemporaryDirectory() as td:
            tmp = Path(td)
            (tmp / "sample.txt").write_text("beonux\n", encoding="utf-8")
            ok, count, digest = sbom.verify_determinism(tmp)
            self.assertTrue(ok)
            self.assertEqual(count, 1)
            self.assertEqual(len(digest), 64)
            out_path = tmp / "sub/sbom.spdx.json"
            self.assertEqual(sbom.main(["--output", str(out_path)]), 0)
            loaded = json.loads(out_path.read_text(encoding="utf-8"))
            self.assertEqual(loaded["spdxVersion"], "SPDX-2.3")

        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            self.assertEqual(sbom.main(["--verify"]), 0)
        self.assertIn("PASS", buf.getvalue())

        buf_std = io.StringIO()
        with contextlib.redirect_stdout(buf_std):
            self.assertEqual(sbom.main([]), 0)
        self.assertEqual(json.loads(buf_std.getvalue())["spdxVersion"], "SPDX-2.3")

        err_buf = io.StringIO()
        with (
            mock.patch.object(sbom, "verify_determinism", return_value=(False, 0, "")),
            contextlib.redirect_stderr(err_buf),
        ):
            self.assertEqual(sbom.main(["--verify"]), 1)
        self.assertIn("FAIL", err_buf.getvalue())

    def test_without_git_every_file_of_the_folder_is_listed(self) -> None:
        """The files of git itself and links are left out."""
        with tempfile.TemporaryDirectory() as td, mock.patch.object(sbom.shutil, "which", return_value=None):
            tmp = Path(td)
            (tmp / ".git").mkdir()
            (tmp / ".git/config").write_text("", encoding="utf-8")
            (tmp / "b").write_text("", encoding="utf-8")
            (tmp / "a").write_text("", encoding="utf-8")
            (tmp / "link").symlink_to(tmp / "a")
            self.assertEqual(sbom.list_tracked_files(tmp), [tmp / "a", tmp / "b"])


if __name__ == "__main__":
    unittest.main()
