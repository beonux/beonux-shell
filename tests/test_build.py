# SPDX-License-Identifier: Apache-2.0 OR MIT
"""The build makes the whole shell, and stops with a reason when upstream has moved something."""

import contextlib
import importlib.util
import io
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]


spec = importlib.util.spec_from_file_location("build", ROOT / "scripts/build.py")
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)


class BuildTests(unittest.TestCase):
    """Each test has a folder of its own."""

    def setUp(self):
        """What the programs print is not shown."""
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.said = io.StringIO()
        self.enterContext(contextlib.redirect_stdout(self.said))

    def main(self):
        """Build as `make` does."""
        with mock.patch.object(sys, "argv", ["build.py"]):
            build.main()

    def write(self, name, text=""):
        """A small file."""
        path = self.folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        return path

    def test_the_whole_shell_twice(self):
        """The second takes the place of the first, and has the list of what is still upstream's."""
        with mock.patch.object(build, "BUILD", self.folder / "build"):
            self.main()
            first = (self.folder / "build/shell").stat().st_ino
            self.main()
        self.assertNotEqual((self.folder / "build/shell").stat().st_ino, first)
        self.assertEqual([path.name for path in (self.folder / "build").iterdir() if path.is_dir()], ["shell"])
        self.assertTrue((self.folder / "build/review.json").is_file())
        self.assertFalse((self.folder / "build/shell/PLUGINS").exists())

    def test_a_shell_to_put_into_the_program(self):
        """It has no such list."""
        shutil.copytree(ROOT / "quickshell", self.folder / "shell")
        subprocess.run([sys.executable, build.__file__, "--embed", self.folder / "shell"], check=True, capture_output=True)
        self.assertIn("var symbols = ", (self.folder / "shell/DCommon/Widgets/Symbols.js").read_text())
        # Qt gives a finger to a handler of the right button too, so a tap on a row opened its menu.
        found = [(path.name, tap) for path in (self.folder / "shell").rglob("*.qml")
                 for tap in re.findall(r"TapHandler \{[^{}]*", path.read_text()) if re.search("(Right|Middle)Button", tap)]
        self.assertGreater(len(found), 9)
        self.assertEqual([name for name, tap in found if "acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad" not in tap], [])

    def test_the_shared_part_must_be_there_and_be_a_copy(self):
        """The submodule of upstream is never written to."""
        (self.folder / "DCommon").symlink_to(self.folder)
        with self.assertRaisesRegex(SystemExit, "Assemble a copy first"):
            build.assemble(self.folder)
        with mock.patch.object(build, "ROOT", self.folder), mock.patch.object(build, "BUILD", self.folder / "build"):
            with self.assertRaisesRegex(SystemExit, "Run make fetch first"):
                self.main()

    def test_the_letter_of_the_logo(self):
        """Lines and curves become curves; anything else is refused."""
        svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20"><path d="{}"/></svg>'
        path = self.write("b.svg", svg.format("M0 0 L10 0 C10 10 5 20 0 20 L0 20 Z"))
        self.assertIn("[[0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 1.0, 0.0], [1.0, 0.0, 1.0, 0.5, 0.5, 1.0, 0.0, 1.0], "
                      "[0.0, 1.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0]]", build.logo_shape(path))
        with self.assertRaisesRegex(ValueError, "path command Q"):
            build.logo_shape(self.write("b.svg", svg.format("M0 0 Q1 1 2 2")))

    def test_what_upstream_moved_is_named(self):
        """Each change that finds nothing to change says so."""
        with self.assertRaisesRegex(SystemExit, "no longer starts the weather at New York"):
            build.start_in_london(self.write("spec.js"))
        self.write("Common/Theme.qml")
        with self.assertRaisesRegex(SystemExit, "Theme.qml no longer limits"):
            build.real_bold(self.folder)
        with self.assertRaisesRegex(SystemExit, "expected one match for .size., found 0"):
            build.replace_numbers(self.write("Style.qml"), {"(size)": 1})

    def test_the_interface_has_no_picture_made_of_points(self):
        """Every symbol and control is an SVG, none hides points inside, and a photograph has a folder of its own."""
        self.write("assets/logo.svg", '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>')
        build.only_vectors(self.folder)
        self.write("pictures/sky-light.jpg")
        build.only_vectors(self.folder)
        self.write("assets/old.PNG")
        self.write("assets/sky.jpg")
        self.write("pictures/button.png")
        self.write("assets/trick.svg", '<svg><image href="data:image/png;base64,AA"/></svg>')
        with self.assertRaisesRegex(SystemExit, "but not: assets/old.PNG, assets/sky.jpg, pictures/button.png, assets/trick.svg"):
            build.only_vectors(self.folder)

    def test_a_window_of_the_desktop_has_no_buttons_of_its_own(self):
        """Its handle closes it and sets its size. Escape closes it too."""
        shutil.copytree(ROOT / "quickshell", self.folder / "shell")
        build.assemble(self.folder / "shell", inventory_enabled=False)
        header = (self.folder / "shell/DCommon/Widgets/DWindowHeader.qml").read_text()
        self.assertIn("property bool closeVisible: controls === null", header)
        for name in "minimizeWindow", "maximizeWindow":
            self.assertRegex(header, rf'objectName: "{name}"\n +visible: false\n')
        for name in "Modals/SystemUpdateModal", "Modals/KeybindsModalWindow", "Modules/Notepad/NotepadPopoutWindow":
            self.assertIn("sequences: [StandardKey.Cancel]", (self.folder / f"shell/{name}.qml").read_text())

    def test_the_old_settings_window(self):
        """It must be where it was, and nothing may still open it."""
        with self.assertRaisesRegex(SystemExit, "has moved"):
            build.drop_old_settings(self.folder)
        self.write("Modals/Settings/SettingsModal.qml")
        self.write("shell.qml", "SettingsModal {}")
        with self.assertRaisesRegex(SystemExit, "still opens"):
            build.drop_old_settings(self.folder)

    def test_the_benchmark_takes_the_middle_of_five(self):
        """One round to warm up, and the middle of five."""
        with mock.patch("subprocess.run") as run:
            runpy.run_path(str(ROOT / "scripts/benchmark-shell.py"), run_name="__main__")
        self.assertEqual(run.call_count, 6)
        self.assertRegex(self.said.getvalue(), r"Seconds( \d\.\d{3}){5}\nMedian \d")


if __name__ == "__main__":
    unittest.main()
