#!/usr/bin/env python3
"""The programs for translations and the settings search do what they did.

They came with Dux Shell. Each case below runs one of them in a small copy of
the tree, with a translation service that is not real, and compares every
line, every request and every file with `translation_tools.json`. That file
was written by the code as Dux Shell had it, with
`python3 tests/test_translation_tools.py --record`.
"""

from __future__ import annotations

import contextlib
import copy
import importlib
import json
import sys
import tempfile
import unittest
from collections.abc import Iterator
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent))

from translation_cases import CASES, told_by  # noqa: E402
from translation_tree import ROOT, Voice, end_of, fresh_modules  # noqa: E402

RECORDED = Path(__file__).with_name("translation_tools.json")


@contextlib.contextmanager
def translations() -> Iterator[None]:
    """The programs beside the real translations can be imported."""
    with fresh_modules(), mock.patch.object(sys, "path", [str(ROOT / "quickshell/translations"), *sys.path]):
        yield


NAMES = ("isNiri", "isHyprland", "isMango", "isUmbriel")
SERVICES = (
    *(f"CompositorService.{name}" for name in NAMES),
    *(
        f"CompositorService.supports{name}"
        for name in (
            "SmartDock", "NativeOverview", "WorkspaceFollowFocus", "WindowRules", "BarAutoHideReveal",
            "LayoutConfig", "AnimationsConfig", "PointerConfig", "InputConfig", "CursorConfig",
        )
    ),
    "KeybindsService.available", "MultimediaService.unavailable", "CupsService.cupsAvailable", "NetworkService.networkAvailable",
    "DMSService.isConnected", "SessionData.wallpaperFolders", "Theme.matugenAvailable", "dock.config.enabled", "selectedBarHasNotch",
    "selectedIslandHasNotch", 'selectedIslandHasNotch !== "below"', "selectedIslandDocked", "!root.selectedIslandFree",
    "selectedIslandFree", "!dankBarTab.selectedIslandFree", "!Theme.reduceMotion", "nothing",
)  # fmt: skip


def conditions(index) -> dict:
    """What each condition is called, and each pair of two."""
    alone = {name: index.visibility_condition(name) for name in SERVICES}
    pairs = {f"{one} && {two}": index.visibility_condition(f"{one} && {two}") for one in SERVICES for two in SERVICES if one < two}
    three = {
        f"without {name}": index.visibility_condition(" || ".join(f"CompositorService.{n}" for n in NAMES if n != name)) for name in NAMES
    }
    return alone | pairs | three


CARDS = """
SettingsDeferred {
    when: CompositorService.isNiri
    SettingsCard {
        settingKey: "first"
        title: I18n.tr("First Card")
        iconName: "star"
        tags: ["one", "wallpaper"]
        SettingsToggleRow { settingKey: "row"; text: I18n.tr("Row") }
        SettingsToggleRow {
            settingKey: "frameRow"
            text: I18n.tr("Frame/Row")
            description: I18n.tr("Up to %1 of %2").arg("three").arg(root.x)
            visible: !SettingsData.frameEnabled
        }
    }
}
SettingsCard {
    visible: CompositorService.isHyprland
    SettingsToggleRow {
        settingKey: "islandRow"
        text: "Plain"
        iconName: root.on ? "a" : "b"
        description: root.on ? I18n.tr("On") : ""
    }
}
SettingsCard {
    settingKey: "bare"
    SettingsToggleRow { description: I18n.tr("Borrowed words") }
}
SettingsToggleRow { settingKey: root.key }
SettingsToggleRow { settingKey: "silent" }
SettingsToggleRow { settingKey: "frameTop"; text: I18n.tr("Frame") }
SettingsToggleRow {
    settingKey: "islandTop"
    text: I18n.tr("Island")
}
SettingsToggleRow {
    settingKey: "frameNext"
    text: I18n.tr("Frame")
}
SettingsToggleRow {
    settingKey: "islandCut"
    text: I18n.tr("Island")
    visible: !SettingsData.frameEnabled
}
SettingsToggleRow {
    settingKey: "KEY"
    text: I18n.tr("Ruled")
    visible: root.other
}
SettingsToggleRow {
    settingKey: "KEY"
    text: I18n.tr("Special")
    visible: !SettingsData.frameEnabled && root.other
    description: I18n.tr("Up to %1").arg("five")
}
component Mine: SettingsToggleRow {
    settingKey: "mine"
    text: I18n.tr("Mine")
}
Mine { }
SettingsToggleRow {
"""


def rows(index) -> dict:
    """The entries that a page gives, for each kind of page."""
    tabs = {number: (f"Tab {number}", "Parent" if number % 2 else None, "tabOn" if number % 3 == 0 else None) for number in range(-1, 90)}
    hubs = {
        page: (f"Hub {page}", None, "hubOn" if place % 2 else None) for place, page in enumerate(sorted(set(index.FILE_PAGE_MAP.values())))
    }
    wrappers = {
        "Wrapped": {
            "settingKey": '"wrapped"',
            "text": 'I18n.tr("Wrapped")',
            "iconName": '"box"',
            "tags": '["w"]',
            "description": "I18n.tr('W')",
        }
    }
    special = ("workspaceFollowFocus", "compositorAnimationPopups", "dotEnabled", "other")
    page = CARDS + "Wrapped { }\n}\n"
    ruled = {"WorkspacesTab.qml", "CompositorAnimationsTab.qml", "DDotTab.qml", "Unknown.qml", *index.BAR_TAB_FILES}
    names = sorted({*ruled, next(iter(index.TAB_INDEX_MAP)), next(iter(index.FILE_PAGE_MAP))})
    found = {}
    # A page has a rule of its own also when it has no number any more.
    for number in (3, 4):
        with mock.patch.dict(index.TAB_INDEX_MAP, dict.fromkeys(ruled - {"Unknown.qml"}, number)):
            for name in names:
                for key in special:
                    entries = index.find_settings_components(page.replace("KEY", key), name, wrappers, tabs, hubs)
                    found[f"{name} {number} {key}"] = entries
    return found


def keywords(index) -> list:
    """The words that lead to a setting."""
    given = [
        ("Wi-Fi & VPN/Network", "Turn the Wi-Fi off, or on", "Network", ["a", "net"], None),
        ("Bar", None, "", [], "Appearance"),
        ("Do Not Disturb", "", "Nowhere at_all", ["the"], "Dock"),
    ]
    return [index.enrich_keywords(*each) for each in given]


def leaf(name: str, tab: int, children: tuple = ()) -> dict:
    """A page of the settings."""
    return {"id": name, "tabIndex": tab, "children": list(children)}


FAULTS = [
    {"section": "a", "tabIndex": -1, "category": "Nobody's"},
    {"section": "b", "tabIndex": 999, "page": "nowhere", "parentLabel": "Nobody's", "conditionKey": "never"},
    {"section": "c", "tabIndex": 0},
]


def judged(index) -> list:
    """What `validate` finds wrong, in a tree without pages and in the real one."""
    log: list = []
    voices = mock.patch.multiple(sys, stdout=Voice("out", log), stderr=Voice("err", log))
    hubs = [{"id": "one", "own": '"hubHeader": "Missing", "aliases": ["two", "zero"]'}, {"id": "two", "own": ""}]
    leaves = [leaf("zero", 0), leaf("three", 0), leaf("four", 998), leaf("zero", 997, ("x",))]
    shell = ROOT / "quickshell"
    sidebar = shell / "Common/SettingsTabs.qml"
    structure = index.parse_structure(sidebar)
    real = (index.flatten_leaves(structure), index.hubs_of(structure), sidebar, shell)
    with voices, mock.patch.dict(index.TAB_INDEX_MAP, {"Gone.qml": 996}):
        ends = [end_of(index.validate, FAULTS, leaves, hubs, sidebar, shell)]
        ends += [end_of(index.validate, entries, *real) for entries in (FAULTS, [])]
        index.TAB_INDEX_MAP.pop(next(iter(index.TAB_INDEX_MAP)))
        ends.append(end_of(index.validate, [], *real))
    return [ends, log]


def entry_of(name: str, **known: object) -> dict:
    """An entry of the sidebar, with nothing but what is `known`."""
    empty = {"label": name.title(), "tabIndex": None, "children": [], "own": "", "hint": None, "icon": "i", "conditionKey": None}
    more = {"id": name, "parentLabel": None, "dynamicTitle": False, "runtimeLabel": False, "separator": False}
    return empty | more | known


def generated(index) -> dict:
    """The entries for pages and for groups of pages, with each reason to leave one out."""
    hidden = '"searchable": false'
    unsearchable = next(iter(index.UNSEARCHABLE_TABS), None)
    leaves = [
        entry_of("bar", tabIndex=1, hint="Bars and docks", parentLabel="Look", conditionKey="on"),
        entry_of("bar", tabIndex=2),
        entry_of("bar", tabIndex=3, own=hidden),
        entry_of("seen", tabIndex=4),
        entry_of("title", tabIndex=5, dynamicTitle=True),
        entry_of("group", tabIndex=6, children=["x"]),
        entry_of("late", tabIndex=7, label=None, runtimeLabel=True, parentLabel="Look"),
        entry_of("later", tabIndex=8, label=None, runtimeLabel=True),
        entry_of("none", tabIndex=9, label=None),
        entry_of("closed", tabIndex=unsearchable),
    ]
    known = [{"section": "x", "tabIndex": 4, "label": "Seen"}, {"section": "_tab_1", "tabIndex": 1, "label": "Look: Bar"}]
    children = [entry_of("wi-fi at home"), entry_of("vpn", conditionKey="connectionEditorAvailable"), entry_of("no", own=hidden)]
    hubs = [
        entry_of("net", children=[*children, entry_of("x", label=None)], hint="All nets", conditionKey="on"),
        entry_of("one", tabIndex=1),
    ]
    return {"tabs": index.generate_tab_entries(leaves, known), "hubs": index.generate_hub_entries(hubs)}


def collected(index) -> list:
    """The entries of a tree with two pages and with a part of a page."""
    row = 'SettingsToggleRow {\n settingKey: "KEY"\n text: I18n.tr("Label KEY")\n visible: CompositorService.isNiri\n}\n'
    told = []
    with tempfile.TemporaryDirectory() as folder:
        pages = Path(folder) / "Modules/Settings"
        (pages / "Widgets").mkdir(parents=True)
        tab, hub = next(iter(index.TAB_INDEX_MAP)), next(iter(index.FILE_PAGE_MAP))
        rows = {tab: ("one", "two"), hub: ("two", "three"), "Part.qml": ("three", "four"), "Unknown.qml": ("five",)}
        for more in ((), ("windowRules", "islandHomeLayout")):
            for name, keys in rows.items():
                (pages / name).write_text("".join(row.replace("KEY", key) for key in (*keys, *more)), encoding="utf-8")
            for condition in (None, "partOn"):
                with mock.patch.dict(index.PAGE_PART_FILES, {"Part.qml": (tab, condition)}, clear=True):
                    told.append(index.extract_settings_index(Path(folder), {}, {}))
    return told


def written_by(index) -> str:
    """The index that the program writes for the real pages, in a folder of its own."""
    with tempfile.TemporaryDirectory() as folder:
        shell = Path(folder) / "quickshell"
        (shell / "translations").mkdir(parents=True)
        for name in ("Common", "Modules", "Services", "translations/en.json"):
            (shell / name).symlink_to(ROOT / "quickshell" / name)
        quiet = mock.patch.object(sys, "stdout", Voice("out", []))
        with quiet, mock.patch.object(index, "__file__", str(shell / "translations/extract_settings_index.py")):
            index.main()
        return (shell / "translations/settings_search_index.json").read_text(encoding="utf-8")


def index_told() -> dict:
    """All that the functions of the settings index give."""
    with translations():
        index = importlib.import_module("extract_settings_index")
        told = {"conditions": conditions(index), "rows": rows(index), "keywords": keywords(index), "judged": judged(index)}
        told |= {"generated": generated(index), "collected": collected(index)}
        return json.loads(json.dumps(told).replace(str(ROOT), "TREE"))


def places(*files: str) -> dict:
    """Where a term is used."""
    return {"occurrences": [{"file": name, "line": number} for number, name in enumerate(files, 1)]}


TERMS = {
    "Signal": places("a.qml", "b.qml", "c.qml", "d.qml"), "Signal:": places("a.qml"), "signal": places("dms-plugins-external/x.qml"),
    "Wait": places("a.qml"), "Wait...": places("a.qml"), "wait…": places("a.qml"), "PIN": places("a.qml"), "Pin": places("a.qml"),
    "Reset?": places("a.qml"), "reset": places("b.qml"),
}  # fmt: skip


def variants_told() -> list:
    """What the check of terms says, about faults and about none."""
    log: list = []
    with translations():
        check = importlib.import_module("check_term_variants")
        for terms in (TERMS, {name: TERMS[name] for name in ("Signal", "signal", "Wait", "Wait...", "PIN", "Pin")}, {}):
            voices = mock.patch.multiple(sys, stdout=Voice("out", log), stderr=Voice("err", log))
            with voices, mock.patch.object(check, "extract_qstr_strings", return_value=copy.deepcopy(terms)):
                log.append(["end", check.main()])
    return log


def recorded() -> dict:
    """What the code as Dux Shell had it did."""
    known: dict = {"cases": {}, "index": {}}
    for key, value in json.loads(RECORDED.read_text(encoding="utf-8")).items():
        part, _, name = key.partition(" ")
        if name:
            known[part][name] = value
        else:
            known[part] = value
    return known


class TranslationTools(unittest.TestCase):
    """Each program does what it did before it was written more simply."""

    maxDiff = 4000

    def test_a_sync_says_asks_and_writes_what_it_did(self) -> None:
        """Every line, request and file, for each call."""
        known = recorded()["cases"]
        self.assertEqual(sorted(known), sorted(CASES))
        for name in CASES:
            with self.subTest(name):
                self.assertEqual(told_by(name), known[name])

    def test_the_settings_index_finds_what_it_found(self) -> None:
        """Conditions, rows, keywords and faults."""
        known = recorded()["index"]
        for name, told in index_told().items():
            with self.subTest(name):
                self.assertEqual(told, known[name])

    def test_the_index_in_the_repository_is_the_one_that_the_pages_give(self) -> None:
        """Every letter of it."""
        with translations():
            written = written_by(importlib.import_module("extract_settings_index"))
        self.assertEqual(written, (ROOT / "quickshell/translations/settings_search_index.json").read_text(encoding="utf-8"))

    def test_the_check_of_terms_names_the_variants_that_it_named(self) -> None:
        """With variants, with allowed ones, and with no term."""
        self.assertEqual(json.loads(json.dumps(variants_told())), recorded()["variants"])


def record() -> None:
    """Write down what the programs do now."""
    told = {"cases": {name: told_by(name) for name in CASES}, "index": index_told(), "variants": variants_told()}
    # One line for each case, so that a change shows where it is.
    parts = {f"{part} {name}": value for part in ("cases", "index") for name, value in told[part].items()}
    lines = [
        f"{json.dumps(name)}: {json.dumps(value, ensure_ascii=False)}" for name, value in (parts | {"variants": told["variants"]}).items()
    ]
    RECORDED.write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")


if __name__ == "__main__":
    record() if "--record" in sys.argv else unittest.main()
