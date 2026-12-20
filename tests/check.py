# SPDX-License-Identifier: Apache-2.0 OR MIT
"""Check the generated shell against the exact Linux theme file names."""
import json
from pathlib import Path
import subprocess
import sys
import unittest

icons = Path(sys.argv.pop(1))
shell = Path("build/shell")


class ShellTests(unittest.TestCase):
    def test_icons(self):
        tree = subprocess.check_output(
            ["git", "-C", icons, "ls-tree", "-r", "--name-only", "HEAD"], text=True
        ).splitlines()
        revision = subprocess.check_output(["git", "-C", icons, "rev-parse", "HEAD"], text=True)
        self.assertEqual(revision.strip(), Path("icons.lock").read_text().strip())
        paths = set(tree)
        for path in json.loads(Path("overlay/symbols.json").read_text()).values():
            self.assertIn("themes/beonux/" + path, paths)
        for path in ["16/places/start-here-symbolic.svg", "scalable/places/start-here.svg"]:
            self.assertIn("themes/beonux/" + path, paths)
        self.assertIn("themes/beonux-dark/index.theme", paths)

    def test_contrast(self):
        def luminance(rgb):
            values = [int(rgb[i:i + 2], 16) / 255 for i in (1, 3, 5)]
            linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values]
            return sum(v * w for v, w in zip(linear, (.2126, .7152, .0722)))

        tokens = json.loads((shell / "Common/Beonux.js").read_text().split("var tokens = ")[1].strip().rstrip(";"))
        for mode in ("dark", "light"):
            for ink in ("text_primary", "text_secondary", "accent"):
                for base in ("surface_page", "surface_card", "surface_raised"):
                    lo, hi = sorted(luminance(tokens[mode][k]) for k in (ink, base))
                    self.assertGreaterEqual((hi + .05) / (lo + .05), 4.5, (mode, ink, base))

    def test_settings(self):
        index = json.loads((shell / "translations/settings_search_index.json").read_text())
        sections = {item["section"] for item in index}
        self.assertTrue({"ceramicPreferences", "themeColor"} <= sections)
        self.assertNotIn("materialSeedHue", sections)
        self.assertFalse((shell / "DCommon").is_symlink())

    def test_qml(self):
        patch = Path("overlay/shell.patch").read_text().splitlines()
        files = [shell / line[6:] for line in patch if line.startswith("+++ b/") and line.endswith(".qml")]
        for path in files + [shell / "Modules/Settings" / name for name in ("Finish.qml", "ThemeColorsTab.qml")]:
            subprocess.run(["qmlformat", path], stdout=subprocess.DEVNULL, check=True)


if __name__ == "__main__":
    unittest.main()
