# SPDX-FileCopyrightText: 2026 Sebastien Rousseau
# SPDX-License-Identifier: MIT OR Apache-2.0
"""The manual page says what the program says, and the installer writes only where it is told."""
import contextlib
import io
import os
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
PROGRAM = """#!/bin/sh
test "$1" != greeter || exit 1
test "$1" != help || shift
case $1 in
completion) echo "completion of $2" ;;
greeter) printf 'Signs in\\n' ;;
run) printf 'Start the shell\\n\\nUsage:\\n  dms run [flags]\\n\\nFlags:\\n  -d, --daemon   Keep running\\\\now\\n' ;;
*) printf '.dms is a shell\\n\\nUsage:\\n  dms [command]\\n\\nAvailable Commands:\\n  run         Start the shell\\n  greeter     Handed on\\n\\nUse "dms [command] --help".\\n' ;;
esac
"""


class InstallTests(unittest.TestCase):
    """With a small program in place of the real one."""

    def setUp(self):
        """The program, an empty home and a folder for the package."""
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        for name in ("bin", "home"):
            (self.folder / name).mkdir()
        self.tool("dms", PROGRAM)

    def tool(self, name, text):
        """A program that can be run."""
        (self.folder / "bin" / name).write_text(text, encoding="utf-8")
        (self.folder / "bin" / name).chmod(0o755)

    def make(self, *words, **more):
        """Run make as somebody who builds a package on Linux."""
        env = {**os.environ, "HOME": str(self.folder / "home"), "PATH": f"{self.folder / 'bin'}:{os.environ['PATH']}", **more}
        done = subprocess.run(["make", *words, f"BUILD_DIR={self.folder / 'bin'}", f"DESTDIR={self.folder / 'stage'}", "PREFIX=/usr",
                               "QTRUNTIME=0"], cwd=ROOT, env=env, capture_output=True, text=True, check=False)
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_the_manual_page_lists_each_command_and_option(self):
        """With signs that roff would read as orders made safe."""
        with contextlib.redirect_stdout(io.StringIO()) as out, mock.patch.object(sys, "argv", ["", str(self.folder / "bin/dms")]):
            runpy.run_path(str(ROOT / "scripts/manpage.py"), run_name="__main__")
        page = out.getvalue()
        for text in ('.TH DMS 1', "\\&.dms is a shell", ".SH SYNOPSIS\ndms [command]", ".TP\n.B run\nStart the shell", '.SS "dms run"',
                     ".I Options\n.br\n.TP\n.B \\-d, \\-\\-daemon\nKeep running\\enow"):
            self.assertIn(text, page)
        self.assertNotIn('Use "dms', page)
        self.assertIn('.SS "dms greeter"\nSigns in', page)

    def test_a_package_is_installed_without_touching_a_home(self):
        """The service went into the home of whoever built the package, over their own one."""
        self.tool("uname", "#!/bin/sh\necho Linux\n")
        self.make("install-systemd", "install-man", "install-completions", SUDO_USER="root")
        self.assertEqual(list((self.folder / "home").rglob("*")), [])
        stage = self.folder / "stage/usr"
        self.assertIn("ExecStart=/usr/bin/dms run", (stage / "lib/systemd/user/dms.service").read_text(encoding="utf-8"))
        self.assertIn(".TH DMS 1", (stage / "share/man/man1/dms.1").read_text(encoding="utf-8"))
        self.assertEqual((stage / "share/zsh/site-functions/_dms").read_text(encoding="utf-8"), "completion of zsh\n")


if __name__ == "__main__":
    unittest.main()
