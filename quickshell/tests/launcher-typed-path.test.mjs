import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { loadScript } from "./qml-script.mjs";

const Utils = loadScript(new URL("../Modals/DLauncherV2/ControllerUtils.js", import.meta.url));
const source = readFileSync(new URL("../Modals/DLauncherV2/Controller.qml", import.meta.url), "utf8");
const body = name => source.match(new RegExp(`^    function ${name}\\([^)]*\\) \\{\\n[\\s\\S]*?^    \\}`, "m"))[0];
const HOME = "/home/ada";

// Dux Shell pull request 4819.
test("a path is told from words to search for", () => {
    for (const [typed, path] of [["~/Notes/a b.txt", `${HOME}/Notes/a b.txt`], ["~/", ""], ["/etc//hosts ", "/etc/hosts"], ["/usr/share/", "/usr/share"], ["/dev", "/dev"],
        ["/", ""], ["/d photos", ""], ["/f", ""], ["photos", ""], ["", ""]])
        assert.equal(Utils.typedPath(typed, HOME), path, typed);
});

function launcher(query, answer, index) {
    const shown = [];
    const asked = [];
    const state = vm.createContext({
        Utils, active: true, searchMode: "files", searchQuery: query, _searchVersion: 1, isFileSearching: true,
        SettingsData: {}, Paths: { home: HOME, strip: path => path },
        Proc: { runCommand: (_, command, done) => { asked.push(command.at(-1)); done(answer, 0); } },
        DSearchService: { dsearchAvailable: index !== undefined, search: (words, _, done) => { asked.push(words); done(index.map(path => ({ path }))); } },
        transformFileResult: file => ({ id: file.path, dir: !!file.is_dir }),
        _applyFileSearchResults: (items, kind) => shown.push([items.map(item => item.id), kind])
    });
    state.root = state;
    for (const name of ["performFileSearch", "_typedPath", "_searchFilesByName"])
        vm.runInContext(body(name), state);
    state.performFileSearch();
    return JSON.parse(JSON.stringify({ shown, asked, searching: state.isFileSearching }));
}

test("a typed path that exists is shown without the index of files", () => {
    assert.deepEqual(launcher("~/Notes", "dir\n"), { shown: [[[`${HOME}/Notes`], "dir"]], asked: [`${HOME}/Notes`], searching: false });
    assert.deepEqual(launcher("/etc/none", ""), { shown: [], asked: ["/etc/none"], searching: false });
});

test("with the index the exact file stays on top and is there once", () => {
    const { shown, asked } = launcher("/etc/hosts", "file\n", ["/srv/etc/hosts", "/etc/hosts"]);
    assert.deepEqual(asked, ["/etc/hosts", "etc/hosts"]);
    assert.deepEqual(shown, [[["/etc/hosts"], "file"], [["/etc/hosts", "/srv/etc/hosts"], "file"]]);
    assert.equal(launcher("/etc/hosts", "file\n", ["/etc/hosts"]).shown.length, 1);
    assert.deepEqual(launcher("hosts", "", ["/etc/hosts"]), { shown: [[["/etc/hosts"], "file"]], asked: ["hosts"], searching: false });
});
