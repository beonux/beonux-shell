# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""Every file names the people who made it."""
import contextlib
import importlib.util
import io
import runpy
import subprocess
import sys
import tempfile
import tomllib
import unittest
from pathlib import Path
from unittest import mock

PROGRAM = Path(__file__).resolve().parents[1] / "scripts/licences.py"
SPEC = importlib.util.spec_from_file_location("licences", PROGRAM)
licences = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(licences)
LONG = "".join(f"line {number}\n" for number in range(40))
PROTOCOL = """// demo Protocol Copyright:
//
// Copyright © 2017 Drew   DeVault
// Copyright (c) 2018 Simon Ser
//
// Permission to use, copy, modify, distribute, and
// sell this software is granted.
package demo
"""


class LicenceTests(unittest.TestCase):
    """A small repository with a revision of Dux Shell in it."""

    def setUp(self):
        """Dux Shell's files, then ours on top of them, staged as before a commit."""
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(mock.patch.object(licences, "ROOT", self.root))
        self.git("init", "-q")
        self.write("same.qml", "same\n")
        self.write("changed.qml", LONG)
        self.write("gone.qml", "gone\n")
        self.write("core/internal/proto/demo.go", PROTOCOL)
        self.write("core/internal/proto/query.go", "package demo\n")
        self.git("add", ".")
        self.git("-c", "user.name=a", "-c", "user.email=a@b", "-c", "commit.gpgsign=false", "commit", "-q", "--no-verify", "-m", "dux")
        self.write("upstream.lock", self.git("rev-parse", "HEAD"))
        self.write("changed.qml", LONG + "ours\n")
        self.write("split.qml", LONG + "a part of it\n")
        self.write("new é.qml", "new\n")
        self.git("rm", "-q", "--cached", "gone.qml")
        self.git("add", "upstream.lock", "changed.qml", "split.qml", "new é.qml")

    def git(self, *words):
        """Run git in the small repository."""
        return subprocess.run(["git", *words], cwd=self.root, check=True, capture_output=True, text=True).stdout

    def write(self, name, text):
        """One file of it."""
        (self.root / name).parent.mkdir(parents=True, exist_ok=True)
        (self.root / name).write_text(text, encoding="utf-8")

    def order(self, word):
        """What the program answers."""
        with contextlib.redirect_stdout(io.StringIO()) as out:
            licences.main(word)
        return out.getvalue()

    def test_only_a_file_that_is_new_here_is_ours_alone(self):
        """A changed file, and one that was split from another, name its first authors too."""
        self.assertEqual(licences.changed("HEAD"), (["changed.qml", "split.qml"], ["new é.qml", "upstream.lock"]))

    def test_everything_else_belongs_to_dux_shell(self):
        """The first entry fits every file, and a later one goes before it."""
        first, second, third, *_ = tomllib.loads(licences.record())["annotations"]
        self.assertEqual((first["path"], first["SPDX-FileCopyrightText"], first["SPDX-License-Identifier"]),
                         (["**"], [licences.DUX], "MIT"))
        self.assertEqual(second["SPDX-FileCopyrightText"], [licences.DUX, licences.OURS])
        self.assertEqual((third["SPDX-FileCopyrightText"], third["SPDX-License-Identifier"]), ([licences.OURS], licences.BOTH))

    def test_a_wayland_protocol_keeps_its_own_notice(self):
        """Also when it breaks a line in the middle of a sentence. A file without one is Dux Shell's."""
        self.assertEqual(list(licences.protocols()),
                         [("core/internal/proto/demo.go", ("2017 Drew DeVault", "2018 Simon Ser"), "HPND-sell-variant")])
        self.assertIsNone(licences.notice("Permission is hereby granted, free of charge"))

    def test_an_old_record_stops_the_check(self):
        """Until somebody writes it again."""
        self.write("REUSE.toml", "version = 1\n")
        with self.assertRaisesRegex(SystemExit, "licences.py write"):
            self.order("check")
        self.order("write")
        self.assertRegex(self.order("check"), r"licences: \d+ entries")

    def test_the_record_of_this_repository_says_whose_each_file_is(self):
        """The program answers for the real one when the revision of Dux Shell is there."""
        with mock.patch.object(sys, "argv", ["licences.py"]), self.assertRaises(TypeError):
            runpy.run_path(str(PROGRAM), run_name="__main__")


if __name__ == "__main__":
    unittest.main()
