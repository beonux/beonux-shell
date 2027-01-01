import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Found = loadScript(new URL("../Common/FoundFiles.js", import.meta.url));
const plain = value => JSON.parse(JSON.stringify(value));
const answer = (allowed, ...paths) => JSON.stringify({ files_allowed: allowed, results: paths.map(path => ({ kind: "file", title: "x", path })) });

test("files keep the order of the search, the best first", () => {
    assert.deepEqual(plain(Found.read(answer(true, "/home/a/one", "/home/a/two"), 0)), {
        files: [{ path: "/home/a/one", score: 2, is_dir: false }, { path: "/home/a/two", score: 1, is_dir: false }],
        allowed: true,
        error: false
    });
});

test("a closed permission is told apart from nothing found", () => {
    assert.deepEqual(plain(Found.read(answer(false), 0)), { files: [], allowed: false, error: false });
    assert.equal(Found.read(answer(true), 0).allowed, true);
});

test("a search that failed finds nothing and allows nothing", () => {
    for (const [text, code] of [[answer(true, "/a"), 1], ["", 0], ["{}", 0], ["no", 0]])
        assert.deepEqual(plain(Found.read(text, code)), { files: [], allowed: false, error: true }, text);
});

test("the launcher asks our own search, and what is typed is never an option", () => {
    const service = readFileSync(new URL("../Services/DSearchService.qml", import.meta.url), "utf8");
    assert.match(service, /"beonux-search", "--scope", "files", "--json", "--limit", String\(wanted\.limit\), "--", wanted\.query\]/);
    const spec = readFileSync(new URL("../Common/settings/SettingsSpec.js", import.meta.url), "utf8");
    assert.match(spec, /dankLauncherV2IncludeFilesInAll: \{\s*def: true/);
});

test("a search that found nothing offers to look in files, where a person searches", () => {
    for (const [mode, query, available, allowed, offered] of [
        ["all", "tax", true, false, true],
        ["files", "tax", true, false, true],
        ["all", "tax", true, true, false],
        ["all", " t ", true, false, false],
        ["apps", "tax", true, false, false],
        ["all", "tax", false, false, false]
    ])
        assert.equal(Found.offers(mode, query, available, allowed), offered, `${mode} ${query}`);
    const list = readFileSync(new URL("../Modals/DLauncherV2/ResultsList.qml", import.meta.url), "utf8");
    assert.match(list, /visible: emptyColumn\.offersFiles[\s\S]{0,200}SystemSettings\.open\("ai"\)/);
});

test("a question to Beonux AI leaves nothing in the history of the launcher", () => {
    for (const [query, plugin, trigger, asked] of [
        ["? how do i lock", "beonuxAI", "?", true],
        ["  ?how do i lock", "", "?", true],
        ["how do i lock", "beonuxAI", null, true],
        ["how do i lock", "", "?", false],
        ["is it on?", "", "?", false],
        ["? how", "", null, false],
        ["", "", "?", false]
    ])
        assert.equal(Found.isQuestion(query, plugin, trigger), asked, `${query} ${plugin}`);
    const controller = readFileSync(new URL("../Modals/DLauncherV2/Controller.qml", import.meta.url), "utf8");
    assert.equal(controller.split("SessionData.addLauncherHistory(").length, 2, "one place writes the history");
    assert.match(controller, /function remember\(\) \{\s+if \(!Found\.isQuestion\(searchQuery, activePluginId, PluginService\.pluginTrigger\("beonuxAI"\)\) && !Found\.isCodeText\(searchQuery, activePluginId, AppSearchService\.builtInPluginTrigger\("dms_qr_generator"\)\)\)\s+SessionData\.addLauncherHistory/);
});

test("the text of a QR code leaves nothing in the history of the launcher", () => {
    for (const [query, plugin, trigger, code] of [
        ["secret", "dms_qr_generator", "qr", true],
        ["qr secret", "", "qr", true],
        ["qrc", "", "qr", false],
        ["qr secret", "", "", false]
    ])
        assert.equal(Found.isCodeText(query, plugin, trigger), code, `${query} ${plugin}`);
});

test("what the launcher does not find is asked with Enter or a touch", () => {
    for (const [mode, query, trigger, asked] of [
        ["all", " how do i lock ", "?", "? how do i lock"],
        ["all", "? how", "?", ""],
        ["all", "x", "?", ""],
        ["apps", "how do i lock", "?", ""],
        ["all", "how do i lock", null, ""]
    ])
        assert.equal(Found.question(mode, query, trigger), asked, `${mode} ${query}`);
    const controller = readFileSync(new URL("../Modals/DLauncherV2/Controller.qml", import.meta.url), "utf8");
    assert.match(controller, /else if \(!isSearching && !isFileSearching\) \{\s+askAssistant\(\);/);
    const list = readFileSync(new URL("../Modals/DLauncherV2/ResultsList.qml", import.meta.url), "utf8");
    for (const name of ["LauncherContent", "SpotlightLauncherContent"])
        assert.match(readFileSync(new URL(`../Modals/DLauncherV2/${name}.qml`, import.meta.url), "utf8"), /PluginAnswer \{[\s\S]+ResultsList \{[\s\S]{0,450}pluginAnswer\.height/, "an answer stands there in full");
    assert.match(list, /pluginInstances\[root\.controller\.activePluginId\]\?\.waiting \|\| /);
    const { SPEC } = loadScript(new URL("../Common/settings/SettingsSpec.js", import.meta.url));
    assert.equal(SPEC.launcherPluginVisibility.def.beonuxAI.allowWithoutTrigger, false, "a model is not asked about every word");
    assert.match(list, /question[\s\S]{0,200}onClicked: root\.controller\.askAssistant\(\)/);
});

test("a long search says so, and does not say that files are left out", () => {
    const service = readFileSync(new URL("../Services/DSearchService.qml", import.meta.url), "utf8");
    assert.match(service, /slow: _busy && _late/);
    const list = readFileSync(new URL("../Modals/DLauncherV2/ResultsList.qml", import.meta.url), "utf8");
    assert.match(list, /offersFiles: !DSearchService\.slow && /);
    assert.match(list, /if \(DSearchService\.slow\)\s+return I18n\.tr\("Searching\. The first time takes a little longer\."\)/);
});

test("a QR code is made when asked, and not from every word", () => {
    const { SPEC } = loadScript(new URL("../Common/settings/SettingsSpec.js", import.meta.url));
    assert.equal(SPEC.launcherPluginVisibility.def.dms_qr_generator.allowWithoutTrigger, false);
    const service = readFileSync(new URL("../Services/AppSearchService.qml", import.meta.url), "utf8");
    assert.equal(service.slice(service.indexOf('"dms_qr_generator": {')).match(/defaultTrigger: "(.*)"/)[1], "qr");
});

test("the welcome goes when a person opens an app", () => {
    const welcome = readFileSync(new URL("../Modals/Greeter/GreeterModal.qml", import.meta.url), "utf8");
    assert.match(welcome, /enabled: root\.visible && !root\.checking\s+function onAppOpened\(\)/);
    const service = readFileSync(new URL("../Services/FirstLaunchService.qml", import.meta.url), "utf8");
    assert.match(service, /onObjectInsertedPost\(toplevel\) \{\s+if \(toplevel\.appId && !Paths\.isDmsAppId\(toplevel\.appId\)\)\s+root\.appOpened\(\)/);
});
