"""What the programs for translations are asked to do in the tests."""

from __future__ import annotations

import tempfile
from pathlib import Path

from translation_tree import MAIN, PLUGINS, Tree, term


def terms_for_purge(tree: Tree) -> None:
    """Alpha's terms were in the shell's own catalogue once."""
    owned = [
        {"term": "Rain", "context": "Rain", "tags": ["plugin-alpha"]},
        {"term": "Snow", "context": "sky", "tags": ["plugin-alpha", "plugin-beta"]},
        {"term": "Hail", "context": "", "tags": ["plugin-alpha"]},
        {"term": "Back", "context": "", "tags": ["plugin-alpha"]},
        {"term": "Fog", "context": "", "tags": ["plugin-alpha"]},
        {"term": "Close", "context": "", "tags": []},
        {"term": "Sun", "context": "", "tags": ["plugin-alpha", "shell"]},
    ]
    tree.write("quickshell/translations/en.json", owned)
    tree.commit()
    known = [term("Rain", "Rain", content="Pluie"), term("Snow", "sky", content="Neige"), term("Hail"), term("Back")]
    tree.service.terms[MAIN] = {None: known}
    tree.service.terms[PLUGINS] = {None: [term("Rain", "alpha:Rain", content="Pluie"), term("Snow", "alpha:sky", content="Neige")]}


def many_terms(tree: Tree, count: int) -> None:
    """More terms than a list shows."""
    lines = "".join(f'Text {{ text: I18n.tr("Term {n:02}") }}\n' for n in range(count))
    tree.write("quickshell/Many.qml", lines)


def exports(tree: Tree) -> None:
    """The service has translations for all."""
    tree.service.terms[MAIN] = {None: [term("Login", "", ("dms-greeter",)), term("Close")]}
    tree.service.exports[MAIN] = {
        "fr": {
            "Close": {"Close": "Fermer"},
            "a door": {"Open": "Ouvrir"},
            "Back": {"Back": "Retour"},
            "Login": {"Login": "Entrer"},
            "odd": 1,
        },
        "de": {"Close": {"Close": "Schließen"}},
    }
    tree.service.exports[PLUGINS] = {
        "fr": {"alpha:Rain": {"Rain": "Pluie"}, "alpha:sky": {"Snow": ""}, "gone:Rain": {"Rain": "Pluie"}},
        "de": {"beta:Rain": {"Rain": "Regen"}},
    }


def after_sync(tree: Tree, program: str) -> object:
    """The state that a first run leaves."""
    exports(tree)
    end = tree.run(program, "sync", *(["--no-pr"] if program.endswith("plugins") else []))
    tree.log.append(["now", "the second run"])
    return end


def case_shell_words(tree: Tree) -> list:
    """Calls without a command, with an unknown one, and without a key."""
    return [tree.run("i18nsync"), tree.run("i18nsync", "dance"), tree.run("i18nsync", "sync", POEDITOR_API_TOKEN="")]


def case_shell_test(tree: Tree) -> list:
    """Extraction only."""
    return [tree.run("i18nsync", "test")]


def case_shell_test_without_contexts(tree: Tree) -> list:
    """No term has a context of its own."""
    tree.write("quickshell/Main.qml", 'Text { text: I18n.tr("Close") }\n')
    return [tree.run("i18nsync", "test")]


def case_shell_local(tree: Tree) -> list:
    """Terms that come, stay and go, more than are shown."""
    many_terms(tree, 25)
    ends = [tree.run("i18nsync", "local"), tree.run("i18nsync", "local")]
    many_terms(tree, 2)
    return [*ends, tree.run("i18nsync", "local")]


def case_shell_local_few(tree: Tree) -> list:
    """Few enough to show each, and a list that is no list."""
    ends = [tree.run("i18nsync", "local")]
    many_terms(tree, 20)
    ends.append(tree.run("i18nsync", "local"))
    tree.write("quickshell/translations/en.json", {"no": "list"})
    return [*ends, tree.run("i18nsync", "local")]


def case_shell_sync(tree: Tree) -> list:
    """The first run, one without a change, and one that removes terms."""
    return [after_sync(tree, "i18nsync"), tree.run("i18nsync", "sync"), tree.run("i18nsync", "sync", "--prune")]


def case_shell_sync_common(tree: Tree) -> list:
    """Only a term of the common part is new."""
    ends = [after_sync(tree, "i18nsync")]
    tree.write("dux-qml-common/translations/en.json", [{"term": "Forward"}])
    return [*ends, tree.run("i18nsync", "sync")]


def case_shell_sync_renames(tree: Tree) -> list:
    """Translations go with a term that has a new name."""
    exports(tree)
    tree.write("quickshell/translations/term_renames.json", {"Shut": "Close", "Same": "Same", "odd": 1})
    tree.service.exports[MAIN]["de"] = {"Shut": {"Shut": "Schließen"}}
    return [tree.run("i18nsync", "sync")]


def case_shell_sync_renames_unused(tree: Tree) -> list:
    """Without a new text the renames wait."""
    ends = [after_sync(tree, "i18nsync")]
    tree.write("quickshell/translations/term_renames.json", {"Shut": "Close"})
    return [*ends, tree.run("i18nsync", "sync")]


def case_shell_check(tree: Tree) -> list:
    """Before a sync, after it, and with another translation in the service."""
    exports(tree)
    ends = [tree.run("i18nsync", "check"), after_sync(tree, "i18nsync"), tree.run("i18nsync", "check")]
    tree.service.exports[MAIN]["fr"]["Close"]["Close"] = "Clore"
    ends.append(tree.run("i18nsync", "check"))
    tree.service.exports[MAIN]["fr"] = {"Close": {"Close": "Fermer"}, "a door": {"Open": "Ouvrir"}, "Back": {"Back": "Arrière"}}
    ends.append(tree.run("i18nsync", "check"))
    del tree.service.exports[MAIN]["fr"]["a door"]
    ends.append(tree.run("i18nsync", "check"))
    tree.service.refuses = {"projects/export"}
    return [*ends, tree.run("i18nsync", "check")]


def case_shell_check_files(tree: Tree) -> list:
    """Each file that may differ from the last sync."""
    ends = [after_sync(tree, "i18nsync")]
    for name in (
        "quickshell/translations/poexports/fr.json",
        "dux-qml-common/DCommon/translations/poexports/fr.json",
        "dux-qml-common/translations/en.json",
        "quickshell/Main.qml",
    ):
        before = (tree.folder / name).read_text(encoding="utf-8")
        tree.write(name, 'Text { text: I18n.tr("New") }\n' if name.endswith(".qml") else [{"term": "New"}])
        ends.append(tree.run("i18nsync", "check"))
        tree.write(name, before)
    tree.write("quickshell/.git/i18n_sync_state.json", "no JSON")
    return [*ends, tree.run("i18nsync", "check")]


def case_plugin_words(tree: Tree) -> list:
    """Calls that are not whole."""
    calls = ([], ["dance"], ["migrate"], ["migrate", "--dry-run"], ["purge-main", "--yes"], ["migrate", "nobody"], ["pr"])
    return [tree.run("i18nsync_plugins", *words) for words in calls]


def case_plugin_sync(tree: Tree) -> list:
    """Try it, do it, do it again, and look whether all is equal."""
    exports(tree)
    ends = [tree.run("i18nsync_plugins", "sync", "--dry-run", "--prune"), after_sync(tree, "i18nsync_plugins")]
    return [*ends, tree.run("i18nsync_plugins", "sync", "--no-pr"), tree.run("i18nsync_plugins", "check")]


def case_plugin_check(tree: Tree) -> list:
    """Without a sync before, and with a newer translation."""
    ends = [tree.run("i18nsync_plugins", "check"), after_sync(tree, "i18nsync_plugins")]
    tree.service.exports[PLUGINS]["fr"]["alpha:Rain"]["Rain"] = "Averse"
    return [*ends, tree.run("i18nsync_plugins", "check")]


def with_translations(tree: Tree) -> None:
    """Alpha brings a translation that the service does not have."""
    tree.write("quickshell/dms-plugins/alpha/translations/fr.json", {"sky": {"Snow": "Neige"}, "Rain": {"Rain": "Ondée"}})
    tree.write("quickshell/dms-plugins/alpha/translations/de.json", "no JSON")
    tree.commit()
    tree.write("quickshell/dms-plugins/alpha/translations/de.json", {})


def case_plugin_seed(tree: Tree) -> list:
    """Translations of a plugin are offered, taken, taken without effect, and refused."""
    exports(tree)
    with_translations(tree)
    ends = [tree.run("i18nsync_plugins", "sync", "--no-pr"), tree.run("i18nsync_plugins", "sync", "--no-pr", "--seed")]
    tree.service.uploaded = {"translations": {}}
    ends.append(tree.run("i18nsync_plugins", "sync", "--no-pr", "--seed"))
    tree.service.refuses = {"projects/upload"}
    return [*ends, tree.run("i18nsync_plugins", "sync", "--no-pr", "--seed")]


def case_plugin_migrate(tree: Tree) -> list:
    """Translations go from the shell and from the plugin to the plugins."""
    exports(tree)
    with_translations(tree)
    tree.service.terms[MAIN] = {"fr": [term("Rain", "Rain", content="Pluie"), {"term": "Snow", "context": "sky"}], "de": []}
    ends = [tree.run("i18nsync_plugins", "migrate", "alpha beta", "--dry-run"), tree.run("i18nsync_plugins", "migrate", "beta", "alpha")]
    tree.service.refuses = {"projects/upload"}
    return [*ends, tree.run("i18nsync_plugins", "migrate", "alpha")]


def case_plugin_migrate_refused(tree: Tree) -> list:
    """A translation that is refused does not end the others."""
    tree.service.terms[MAIN] = {None: [term("Rain", "Rain", content="Pluie")]}
    tree.service.uploaded = {"terms": {"added": 1}}
    return [tree.run("i18nsync_plugins", "migrate", "alpha")]


def case_plugin_purge(tree: Tree) -> list:
    """Try it, forget to agree, agree, and be refused."""
    terms_for_purge(tree)
    ends = [tree.run("i18nsync_plugins", "purge-main", "alpha", "beta", *flags) for flags in (["--dry-run"], [], ["--yes"])]
    tree.service.refuses = {"terms/delete"}
    return [*ends, tree.run("i18nsync_plugins", "purge-main", "alpha", "beta", "--yes")]


def case_plugin_purge_one(tree: Tree) -> list:
    """A term that another plugin uses too stays."""
    terms_for_purge(tree)
    return [tree.run("i18nsync_plugins", "purge-main", "alpha", "--yes")]


def case_plugin_purge_too_early(tree: Tree) -> list:
    """No term, a term that is not there yet, and a translation that would be lost."""
    ends = [tree.run("i18nsync_plugins", "purge-main", "alpha")]
    terms_for_purge(tree)
    ends.append(tree.run("i18nsync_plugins", "purge-main", "beta"))
    here = tree.service.terms[PLUGINS][None]
    tree.service.terms[PLUGINS] = {None: here[:1]}
    ends.append(tree.run("i18nsync_plugins", "purge-main", "alpha", "beta", "--yes"))
    tree.service.terms[PLUGINS] = {None: here, "de": here[:1]}
    return [*ends, tree.run("i18nsync_plugins", "purge-main", "alpha", "beta", "--yes")]


def case_plugin_purge_many(tree: Tree) -> list:
    """More terms than one call deletes, and more than a list shows."""
    owned = [{"term": f"Old {n:03}", "context": "", "tags": ["plugin-alpha"]} for n in range(120)]
    tree.write("quickshell/translations/en.json", owned)
    tree.commit()
    tree.service.terms[MAIN] = {None: [term(entry["term"]) for entry in owned]}
    return [tree.run("i18nsync_plugins", "purge-main", "alpha", "--yes")]


CASES = {name.removeprefix("case_"): work for name, work in list(globals().items()) if name.startswith("case_")}


def told_by(name: str) -> dict:
    """Run one case in a tree of its own."""
    with tempfile.TemporaryDirectory() as folder:
        tree = Tree(Path(folder).resolve())
        return tree.told(CASES[name](tree))
