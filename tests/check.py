# SPDX-License-Identifier: Apache-2.0 OR MIT
"""Check the generated shell against the exact Linux theme file names."""
import hashlib
import itertools
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

icons = Path(sys.argv.pop(1))
shell = Path("build/shell")


OPTICAL_STYLE = """pragma Singleton
import QtQuick
QtObject {
    enum TextRenderType { Native, Qt, Curve }
    enum TextRenderQuality { Default, Low, Normal, High, VeryHigh }
    property int textRenderType: 0
    property int textRenderQuality: 0
    property color surfaceText: "black"
    property bool reduceMotion: true
    property var expressiveDurations: ({ expressiveSlowEffects: 0 })
    property var expressiveCurves: ({ expressiveSlowEffects: [0, 0, 1, 1, 1, 1] })
    function fontFor(token) { return token === "mono" ? "Beonux Sans Mono" : "Beonux Sans" }
    function fontWeightFor(token) { return 400 }
    function isUiFontToken(token) { return token === "ui" }
}
"""
OPTICAL_TEST = """import QtQuick
import QtTest
TestCase {
    name: "Optical"
    property int size: 13
    StyledText { id: shown; font.pixelSize: size }
    StyledText { id: title; font.pixelSize: 29; font.weight: 700 }
    StyledText { id: code; font.pixelSize: 29; isMonospace: true }
    StyledText { id: other; font.pixelSize: 29; font.family: "Beonux Edition" }
    StyledText { id: chosen; font.pixelSize: 29; font.variableAxes: ({ "wdth": 90 }) }
    StyledTextMetrics { id: measured; font.pixelSize: 29 }
    function test_axes() {
        for (const step of [[13, undefined], [18, undefined], [21, 21], [29, 32], [55, 32], [13, undefined]]) {
            size = step[0];
            compare(shown.font.variableAxes.opsz, step[1], "at " + step[0]);
        }
        compare(title.font.variableAxes.opsz, 32);
        compare(measured.font.variableAxes.opsz, 32);
        compare(code.font.variableAxes.opsz, undefined);
        compare(other.font.variableAxes.opsz, undefined);
        compare(chosen.font.variableAxes.wdth, 90);
    }
}
"""


def luminance(rgb):
    """How light a colour is, from 0 to 1, as WCAG counts it."""
    values = [int(rgb[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values]
    return sum(v * w for v, w in zip(linear, (.2126, .7152, .0722)))


def ids_within(lines, depth):
    """The names of the items that stand at least `depth` deep, up to the end of their block."""
    for line in lines:
        deep = len(line) - len(line.lstrip())
        if line.strip() and deep < depth:
            return
        named = re.fullmatch(r"\s*id: (\w+)", line)
        if named and deep > depth:
            yield named[1]


def waiting_for_a_child(text):
    """The lines of a QML file where an item is seen only while a child of it is."""
    lines = text.split("\n")
    found = []
    for number, line in enumerate(lines, 1):
        rule = re.match(r"(\s*)visible: (.*)", line)
        asked = set(re.findall(r"\b([a-z]\w*)\.visible\b", rule[2])) if rule else set()
        if asked and asked.intersection(ids_within(lines[number:], len(rule[1]))):
            found.append(number)
    return found


class ShellTests(unittest.TestCase):
    """Class `ShellTests`."""
    def test_the_first_settings_have_the_colours_of_the_theme(self):
        """The first settings of the image take their colours from the theme."""
        settings = json.loads(Path("dms/settings.json").read_text())
        session = json.loads(Path("dms/session.json").read_text())
        themes = json.loads(Path("theme/tokens.json").read_text())
        for mode, name in (("dark", "dms-theme.json"), ("light", "dms-theme-light.json")):
            palette = json.loads((Path("theme") / name).read_text())
            self.assertEqual(palette["primary"], themes[mode]["accent"])
            icon_theme = {"dark": "dark", "light": "default"}[mode]
            self.assertEqual(settings["iconTheme" + mode.title()], themes["icon_themes"][icon_theme])
        self.assertEqual(set(session["dockPins"]), {dock["id"] for dock in settings["dockConfigs"]})
        service = Path("systemd/dms.service.d/beonux.conf").read_text().splitlines()
        version = (shell / "VERSION").read_text().strip()
        self.assertIn("Environment=BEONUX_VERSION=" + version, service)

    def test_sizes_and_names_that_the_image_relies_on(self):
        """These were checked in beonux-core against an old copy; this is the shell that ships."""
        for name, *wanted in (
            ("Common/IconFolders.js", '"Beonux Icons"'),
            ("Common/Theme.qml", 'defaultFontFamily: "Beonux Sans"', 'defaultMonoFontFamily: "Beonux Sans Mono"',
             'defaultDisplayFontFamily: "Beonux Display"', "osdHeight: 36", "osdLevelWidth: 220", "barHeight: 41",
             "launcherWidthWide: 640"),
            ("Common/settings/SettingsSpec.js", 'iconThemeDark: {\n        def: "beonux-dark",',
             'iconThemeLight: {\n        def: "beonux",', "iconThemePerMode: {\n        def: true,",
             "osdPosition: {\n        def: 4"),
            ("Modals/DLauncherV2/Components/LauncherMetrics.qml", "rowHeight: Math.max(55, ", "iconSize: 28",
             "spotlightTopFraction: 0.28"),
            ("Services/SessionService.qml", '"Lock"', '"Sleep"', '"Restart"', '"Shut down"', '"Sign out"'),
            ("Modules/Notifications/NotificationMetrics.qml", "popupWidth: 360"),
            ("CODENAME", "Prodigy"),
        ):
            text = (shell / name).read_text(encoding="utf-8")
            for part in wanted:
                self.assertIn(part, text, name)
        self.assertNotIn('"Dux Icons"', (shell / "Common/IconFolders.js").read_text(encoding="utf-8"))

    def test_each_symbol_is_a_file_of_beonux_icons(self):
        """Each symbol that the shell names is a file of the pinned beonux-icons."""
        tree = subprocess.check_output(
            ["git", "-C", icons, "ls-tree", "-r", "--name-only", "HEAD"], text=True
        ).splitlines()
        revision = subprocess.check_output(["git", "-C", icons, "rev-parse", "HEAD"], text=True)
        self.assertEqual(revision.strip(), Path("icons.lock").read_text().strip())
        paths = set(tree)
        for path in json.loads(Path("overlay/symbols.json").read_text()).values():
            self.assertIn("themes/beonux/" + path, paths)
        self.assertIn("themes/beonux-dark/index.theme", paths)

    def test_no_item_waits_for_its_own_child_to_be_seen(self):
        """A child of a hidden item counts as hidden, so the two would keep each other hidden for good."""
        for path in shell.rglob("*.qml"):
            self.assertEqual(waiting_for_a_child(path.read_text(encoding="utf-8")), [], path)
        trap = "Row {\n    visible: one.visible\n    Text {\n        id: one\n    }\n}\nText {\n    id: two\n}\n"
        self.assertEqual(waiting_for_a_child(trap), [2])
        self.assertEqual(waiting_for_a_child(trap.replace("one.visible", "two.visible")), [])

    def test_every_icon_has_a_drawing(self):
        """Names left without a Beonux drawing are view states and compositors, never icons."""
        review = json.loads(Path("build/review.json").read_text())
        states = {"center", "editor", "hidden", "hidden_horizontal", "hidden_vertical", "left", "right"}
        compositors = {"hyprland", "kwin", "labwc", "mango", "miracle", "niri", "sway", "umbriel"}
        drawn_by_the_shell = {"gpu"}
        left = {name for entry in review.values() for name in entry["candidates"]}
        self.assertEqual(left - states - compositors - drawn_by_the_shell, set())

    def test_all_weather_has_a_drawing(self):
        """These names come from a table, so the review above does not see them. A missing one shows a plug."""
        service = (shell / "Services/WeatherService.qml").read_text()
        start = service.index("weatherIcons: ({")
        names = set(re.findall(r'"\d+": "(\w+)"', service[start:service.index("function weatherIcon")]))
        self.assertGreater(len(names), 8)
        self.assertEqual(names - json.loads(Path("overlay/symbols.json").read_text()).keys(), set())

    def test_places_have_names_in_the_language_of_the_person(self):
        """One of the services that name a place was asked for Chinese names, whatever the language was."""
        service = (shell / "Services/WeatherService.qml").read_text()
        asked = re.findall(r"&(?:accept-language|lang|language|localityLanguage)=(.*)", service)
        self.assertEqual(len(asked), 4)
        for rest in asked:
            self.assertRegex(rest, r'^" \+ placeLanguage\(\)')

    def test_nobody_is_asked_for_the_weather_at_first(self):
        """The privacy text says so: the weather is off until a person turns it on."""
        spec = (shell / "DCommon/Common/settings/SharedSettingsSpec.js").read_text()
        self.assertRegex(spec, r"weatherEnabled: \{\s*def: false\n")
        service = (shell / "Services/WeatherService.qml").read_text()
        for name in ("addRef", "fetchWeather", "receiveWeather"):
            body = service.split(f"    function {name}(")[1].split("\n    }\n")[0]
            self.assertIn("SettingsData.weatherEnabled", body, name)

    def test_weather_starts_in_london(self):
        """The defaults come from the shared submodule, which starts in New York."""
        spec = (shell / "DCommon/Common/settings/SharedSessionSpec.js").read_text()
        self.assertIn('def: "London"', spec)
        self.assertIn('def: "51.5074,-0.1278"', spec)
        self.assertNotIn("New York", spec)

    def test_sizes_are_golden(self):
        """The shell and the shared widgets take their text and spaces from the tokens, on the golden scale."""
        scale = {2, 3, 5, 8, 11, 13, 18, 21, 29, 34, 47, 55, 76, 89}
        sizes = json.loads(Path("theme/tokens.json").read_text())["sizes"]
        wanted = sorted([*sizes["text_px"].values(), *sizes["space_px"].values()])
        self.assertLessEqual(set(wanted), scale)
        style = (shell / "DCommon/Common/Style.qml").read_text()
        found = re.findall(r"property real (?:fontSize|spacing)\w*: theme\?\.\w+ \?\? ([\d.]+)$", style, re.M)
        self.assertEqual(sorted(map(int, found)), wanted)
        theme = (shell / "Common/Theme.qml").read_text()
        self.assertNotRegex(theme, r"property real spacing\w+: \d|property real fontSize\w+: Math.round\(fontScale \* \d")
        shape = (shell / "DCommon/Common/Shape.js").read_text().split("}", 1)[0]
        self.assertLessEqual(set(map(int, re.findall(r": (\d+)", shape))), scale)

    def test_bold_text_is_the_real_bold(self):
        """From 700 on Qt adds a bold of its own to that of a variable font: 31% more ink, and the x closes."""
        for path in ("Common/Theme.qml", "DCommon/Common/Style.qml"):
            self.assertIn("Math.min(699, weight + fontWeight", (shell / path).read_text(), path)
        found = [f"{path.relative_to(shell)}: {weight}" for path in sorted(shell.rglob("*.qml"))
                 for weight in re.findall(r"font\.(?:weight: *(?:Font\.(?:Bold|ExtraBold|Black)|[7-9]\d\d)|bold: *true)",
                                          path.read_text())]
        self.assertEqual(found, [])

    def test_no_text_size_is_written_by_hand(self):
        """A number after font.pixelSize ignores the golden steps and the text size a person chose."""
        found = [f"{path.relative_to(shell)}: {size}" for path in sorted(shell.rglob("*.qml"))
                 for size in re.findall(r"font\.pixelSize: *([\d.]+)", path.read_text())]
        self.assertEqual(found, [])

    def test_a_new_account_is_safe_and_told_in_time(self):
        """A computer that wakes or stands alone asks for the password, and warns before the battery is nearly empty."""
        settings = json.loads(Path("dms/settings.json").read_text())
        self.assertEqual({key: settings.get(key) for key in
                          ("lockBeforeSuspend", "batteryLockTimeout", "acLockTimeout", "batteryNotifyLow")},
                         {"lockBeforeSuspend": True, "batteryLockTimeout": 300, "acLockTimeout": 900,
                          "batteryNotifyLow": True})

    def test_the_dock_has_a_size_that_settings_offers(self):
        """System Settings says "Other" for a size it does not know."""
        dock = json.loads(Path("dms/settings.json").read_text())["dockConfigs"][0]
        live = (shell / "Services/LiveSettings.qml").read_text()
        sizes = re.search(r"write: value => \[([^]]*)\][^\n]*\n\s*iconSize:", live)[1]
        self.assertIn(dock["iconSize"], json.loads(f"[{sizes}]".replace('"', "")))

    def test_the_symbol_stands_bare_in_the_bar(self):
        """It is never on a tile or in a circle, and other items of the bar have a patch behind them."""
        button = (shell / "Modules/DBar/Widgets/LauncherButton.qml").read_text()
        self.assertRegex(button, r"(?m)^    widgetBackground: false$")

    def test_the_bar_is_a_golden_step(self):
        """The bar follows from its padding through two formulas; CI measured 38 where 34 was meant."""
        theme = (shell / "Common/Theme.qml").read_text()
        inner = json.loads(Path("dms/settings.json").read_text())["barConfigs"][0]["innerPadding"]
        height = int(re.search(r"property real barHeight: (\d+)", theme)[1])
        base = int(re.search(r"Math\.max\(20, (\d+) \+ innerPadding \* 0\.6\)", theme)[1])

        def even(value):
            """The way snapEven rounds at scale 1: halves go up."""
            return 2 * int(value / 2 + 0.5)
        widget = even(max(20, base + inner * 0.6))
        self.assertEqual(even(max(widget + inner + 4, height - 4 - (8 - inner))), 34)

    def test_our_name_is_written_as_on_the_website(self):
        """Text that a person reads says Beonux. Lower case is for commands, packages and addresses."""
        found = [f"{path.relative_to(shell)}: {text}" for path in sorted(shell.rglob("*.qml"))
                 for text in re.findall(r'I18n\.tr\("([^"]*)"', path.read_text())
                 if re.search(r"(?<![\w./-])beonux(?![\w./-])", text)]
        self.assertEqual(found, [])

    def test_no_examples_are_shipped(self):
        """The example plugins are for developers; nothing loads them."""
        self.assertFalse((shell / "PLUGINS").exists())

    def test_tokens_are_embedded_whole(self):
        """The shell reads the tokens from a script, which must hold the same values as the file."""
        script = (shell / "Common/Beonux.js").read_text().split("var tokens = ", 1)[1].rstrip().removesuffix(";")
        self.assertEqual(json.loads(script), json.loads(Path("theme/tokens.json").read_text()))

    def test_the_shell_has_no_font_but_ours(self):
        """The built shell carries Beonux text fonts and no other typeface."""
        fonts = {path.parent.name for path in shell.rglob("*.ttf")}
        self.assertEqual(fonts, {"beonux-sans", "beonux-sans-mono"})
        for path in shell.rglob("*.qml"):
            self.assertNotRegex(path.read_text(), r"Google Sans|DM Serif|gochiHand|notableFont|JetBrains|Nerd Font|Material Symbols Rounded")

    def test_effects_come_with_qt(self):
        """The image has no Qt5Compat package; one import of it stops the whole shell."""
        users = [str(path) for path in shell.rglob("*.qml") if "Qt5Compat" in path.read_text()]
        self.assertEqual(users, [])

    def test_links_are_ours(self):
        """Pages on Dux's site do not exist on ours, so no link adds a path to our addresses."""
        for path in shell.rglob("*.qml"):
            text = path.read_text()
            self.assertNotRegex(text, r"Site\.(web|docs|plugins) \+ \"/", str(path))
            self.assertNotIn("sebastienrousseau/beonux", text, str(path))

    def test_whats_new_is_about_beonux(self):
        """The window for our release must not announce a Dux release."""
        for path in (shell / "Modals/Changelog").glob("Changelog[CH]*.qml"):
            self.assertNotRegex(path.read_text(), r"\b(DMS|Dux|dux|quickshell|v2-2)\b", str(path))

    def test_a_new_account_is_welcomed(self):
        """Every new account gets a settings file from us, so that file is no sign of an earlier sign-in."""
        first = (shell / "Services/FirstLaunchService.qml").read_text()
        self.assertNotIn("settings.json", first)
        self.assertIn("root._finishCheck(error === FileViewError.FileNotFound)", first)
        window = (shell / "Modals/Greeter/GreeterModal.qml").read_text()
        self.assertIn("onClosed: finish()", window)
        welcome = (shell / "Modals/Greeter/GreeterWelcomePage.qml").read_text()
        self.assertIn('.arg("Beonux")', welcome)
        self.assertNotRegex(window + welcome, r"\b(DMS|Dux|Wayland|quickshell)\b")
        self.assertEqual(re.findall(r"ChromeService\.install\(\)", welcome), ["ChromeService.install()"])

    def test_a_usb_key_offers_to_install(self):
        """Only a key has the installer among its apps, and only a click opens it."""
        welcome = (shell / "Modals/Greeter/GreeterWelcomePage.qml").read_text()
        self.assertIn("visible: InstallService.entry !== null", welcome)
        self.assertEqual(re.findall(r"InstallService\.open\(\)", welcome), ["InstallService.open()"])
        # It makes the French page longer than the window, so the symbol is smaller there.
        self.assertIn("isLow: height < (InstallService.entry !== null ? 640 : 590)", welcome)

    def test_a_french_person_reads_where_the_language_is(self):
        """Only the stick starts in English for everybody. The line leaves with its reason, and no list translates it."""
        welcome = (shell / "Modals/Greeter/GreeterWelcomePage.qml").read_text()
        line = 'text: "En français\\u00a0: System Settings, General, Language."'
        self.assertIn('visible: InstallService.entry !== null && I18n._lang !== "fr"\n                    ' + line, welcome)
        for path in (shell / "translations").rglob("*.json"):
            self.assertNotIn("En français", path.read_text(encoding="utf-8"), str(path))

    def test_the_first_start_asks_for_the_clock(self):
        """The image starts in world time. The welcome asks where the computer is, and changes nothing by itself."""
        self.assertIn("GreeterClock {", (shell / "Modals/Greeter/GreeterWelcomePage.qml").read_text())
        clock = (shell / "Modals/Greeter/GreeterClock.qml").read_text()
        self.assertEqual(re.findall(r"ClockPlaceService\.choose\(.*\)", clock), ["ClockPlaceService.choose(zone)"])
        service = (shell / "Services/ClockPlaceService.qml").read_text()
        # The bar shows the new time at once, not at the next full minute.
        self.assertRegex(service, r"Date\.timeZoneUpdated\(\);\n\s+SessionService\.zoneMoved\(\);")
        self.assertRegex((shell / "Widgets/ClockContent.qml").read_text(), r"function onZoneMoved\(\) \{\n\s+root\.restartClock\(\);")
        # The bar must not load the service of the question only to hear that.
        self.assertNotIn("ClockPlaceService", (shell / "Widgets/ClockContent.qml").read_text())
        # The weather follows a second answer too, and Enter takes the best match of a menu that starts empty.
        self.assertIn("SessionData.weatherLocation === ourWeather", service)
        menu = (shell / "DCommon/Widgets/DDropdown.qml").read_text()
        self.assertEqual(menu.count("Pressed: take()"), 2)
        self.assertRegex(menu, r"root\.resetTypeaheadQuery\(\);\n\s+root\.resetSearch\(\);")
        self.assertIn('["timedatectl", "set-timezone", chosen]', service)
        self.assertNotRegex(service, "https?://|curl")

    def test_whats_new_follows_every_update(self):
        """Versions go up by 0.0.1, so the first two numbers alone would never announce one."""
        news = (shell / "Services/ChangelogService.qml").read_text()
        pattern = re.search(r"v\.match\(/(.*?)/\)", news)[1]
        self.assertEqual([re.match(pattern, version)[0] for version in ("0.0.1", "0.0.2-3")], ["0.0.1", "0.0.2"])
        self.assertIn("!FirstLaunchService.isFirstLaunch && !markerSeen", news)

    def test_the_symbol_is_the_one_of_the_brand(self):
        """The symbol is that of the brand kit, unchanged."""
        url = "https://cloudcdn.pro/beonux-icons/v1/logos/beonux-icons.svg"
        self.assertIn(f'<img src="{url}"', Path("README.md").read_text())
        # The files of the brand kit, unchanged. The symbol never sits on a tile or in a circle.
        for name, digest in (("black", "558db545a82c8a7769105fede5d21432c466228133bf027a38b1292d695f4fe8"),
                             ("white", "36eb13b6910dd57e71ecc4f8774f18a9c0ffaba0b30a50106d07989d59ae8df6")):
            logo = (shell / f"assets/beonux-symbol-{name}.svg").read_bytes()
            self.assertEqual(hashlib.sha256(logo).hexdigest(), digest)
            self.assertNotRegex(logo, b"<(circle|rect)")
        self.assertFalse((shell / "assets/beonux.svg").exists())
        for path in shell.rglob("*.qml"):
            self.assertNotIn("assets/beonux.svg", path.read_text(), path)
        person = (shell / "DCommon/Widgets/DCircularImage.qml").read_text()
        self.assertIn('color: showsSymbol ? "transparent"', person)
        shape = (shell / "DCommon/Widgets/DLogoShape.js").read_text()
        curves = json.loads(shape.split("var cubics = ")[1].strip().rstrip(";"))
        self.assertEqual(curves[0][:2], [320.07 / 1024, 276.72 / 1024])
        self.assertTrue(all(len(c) == 8 and min(c) >= 0 and max(c) <= 1 for c in curves))
        self.assertIn('mode: "beonux"', (shell / "Modules/Dock/DockLauncherButton.qml").read_text())
        # The bar is too low for the round logo, so it shows the b alone, in the colour of its text.
        button = (shell / "Modules/DBar/Widgets/LauncherButton.qml").read_text()
        self.assertIn('name: "beonux"', button)
        self.assertNotIn("LauncherLogo", button)
        symbols = json.loads(Path("overlay/symbols.json").read_text())
        self.assertEqual(symbols["beonux"], "symbolic/places/start-here-symbolic.svg")

    def stands_out(self, colours, inks, grounds, mode):
        """Each ink has a contrast of 7 to 1 or more on each ground."""
        for ink, ground in itertools.product(inks, grounds):
            lo, hi = sorted(luminance(colours[k]) for k in (ink, ground))
            self.assertGreaterEqual((hi + .05) / (lo + .05), 7, (mode, ink, ground))

    def test_text_stands_out_from_its_ground(self):
        """Text has enough contrast on each ground, dark and light."""
        tokens = json.loads((shell / "Common/Beonux.js").read_text().split("var tokens = ")[1].strip().rstrip(";"))
        for mode in ("dark", "light"):
            self.stands_out(tokens[mode], ("text_primary", "text_secondary", "text_tertiary", "accent"),
                            ("surface_page", "surface_card", "surface_raised"), mode)
        for mode in ("", "-light"):
            theme = json.loads(Path(f"theme/dms-theme{mode}.json").read_text())
            grounds = [k for k in theme if k.startswith("surfaceContainer") or k in ("surface", "background")]
            self.stands_out(theme, ("surfaceText", "surfaceVariantText", "primary"), grounds, mode)
        # Text that is only less important is no fainter: a share of the ink fell to 3.9 on light surfaces.
        for file in (shell / "Common/Theme.qml", shell / "DCommon/Common/Style.qml"):
            for name in ("surfaceTextSecondary", "surfaceTextMedium"):
                self.assertNotRegex(file.read_text(), rf"property color {name}:.*withAlpha", (file, name))

    def test_the_old_settings_window_is_left_out(self):
        """The settings window of upstream is not installed: System Settings is an app of its own."""
        self.assertFalse((shell / "Modals/Settings/SettingsModal.qml").exists())
        self.assertFalse((shell / "Services/SettingsSearchService.qml").exists())
        self.assertIn('"beonux-system-settings"', (shell / "Services/SystemSettings.qml").read_text())
        self.assertFalse((shell / "DCommon").is_symlink())

    def test_text_takes_the_drawing_for_its_size(self):
        """Large text uses the large drawing of Beonux Sans, also after a change, and other fonts are left alone."""
        with tempfile.TemporaryDirectory() as folder:
            common = Path(folder) / "qs/DCommon/Common"
            common.mkdir(parents=True)
            fonts = (shell / "DCommon/Common/Fonts.qml").read_text()
            fonts = fonts.replace("import Quickshell\n", "").replace("\nSingleton {", "\nItem {")
            (common / "Fonts.qml").write_text(fonts)
            (common / "Style.qml").write_text(OPTICAL_STYLE)
            (common / "Appearance.qml").write_text(
                "pragma Singleton\nimport QtQuick\nQtObject { property var fontSize: ({ normal: 13 }) }\n")
            (common / "qmldir").write_text("module qs.DCommon.Common\n" + "".join(
                f"singleton {name} 1.0 {name}.qml\n" for name in ("Fonts", "Style", "Appearance")))
            for name in ("StyledText.qml", "StyledTextMetrics.qml"):
                shutil.copy(shell / "DCommon/Widgets" / name, folder)
            (Path(folder) / "tst_Optical.qml").write_text(OPTICAL_TEST)
            done = subprocess.run([os.environ.get("QMLTESTRUNNER", "qmltestrunner"), "-import", folder, "-input", folder],
                                  env={**os.environ, "QT_QPA_PLATFORM": "offscreen", "QT_QUICK_BACKEND": "software"},
                                  capture_output=True, text=True, check=False)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        self.assertNotIn("Binding loop", done.stdout + done.stderr)

    def test_no_line_of_the_patch_ends_in_a_space(self):
        """git diff writes an empty line as a space. The hook on GitHub takes it away, and is red because it had to."""
        patch = Path("overlay/shell.patch").read_text().splitlines()
        self.assertEqual([number for number, line in enumerate(patch, 1) if line != line.rstrip()], [])

    def test_each_patched_file_is_valid_qml(self):
        """Each QML file that the patch changes can be read."""
        patch = Path("overlay/shell.patch").read_text().splitlines()
        files = [shell / line[6:] for line in patch if line.startswith("+++ b/") and line.endswith(".qml")]
        for path in files + [shell / "Modules/Settings" / name for name in ("Finish.qml",)]:
            subprocess.run(["qmlformat", path], stdout=subprocess.DEVNULL, check=True)

    def test_shared_controls_move_as_long_as_the_shell(self):
        """The overlay gives the shared controls the lengths of the shell, and a timer that waits reads them."""
        def lengths(path):
            """The table of lengths in one file, in milliseconds."""
            table = (shell / path).read_text().split("property var expressiveDurations:")[1].split("})")[0]
            return dict(re.findall(r'"(\w+)": \D*(\d+)', table))

        shared = lengths("DCommon/Common/Style.qml")
        self.assertEqual(shared, lengths("Common/Theme.qml"))
        self.assertLessEqual(max(map(int, shared.values())), 300)
        self.assertIn("interval: Style.reduceMotion ? 0 : Style.expressiveDurations.expressiveFastSpatial",
                      (shell / "DCommon/Widgets/DButtonGroup.qml").read_text())

    def test_the_bar_blurs_by_the_colour_it_is_painted_with(self):
        """Test the bar asks for blur by the colour it is painted with."""
        body = Path("quickshell/Modules/DBar/DBarBody.qml").read_text()
        rule = next(line for line in body.splitlines() if "bool barHasTransparency:" in line)
        self.assertIn("_bgColor.a > 0", rule)
        self.assertIn("_bgColor.a < 1", rule)
        self.assertNotIn("_backgroundAlpha", rule)


if __name__ == "__main__":
    unittest.main()
