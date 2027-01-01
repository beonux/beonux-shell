// The launcher's line that leads to the list of everything Beonux is made of.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const body = (file, name) => read(file).match(new RegExp(`^    function ${name}\\([^)]*\\)[^{]*\\{\\n[\\s\\S]*?^    \\}`, "m"))[0].replace(/(\(|, )(\w+): \w+/g, "$1$2").replace(/\): \w+ \{/, ") {");

// The service, with a program that writes down what it is asked.
function parts() {
    const told = { asked: [], times: 0 };
    const state = vm.createContext({
        question: "", found: 0, wanted: "", missing: false,
        answered: () => told.times++,
        rest: { restart() {} },
        helper: { running: false, stdinEnabled: false, write: line => told.asked.push(line) }
    });
    for (const name of ["count", "start", "take"])
        vm.runInContext(body("Services/PartsSearch.qml", name), state);
    return { state, told };
}

test("the list of parts is asked once for the same words, and says how many it found", () => {
    const { state, told } = parts();
    assert.equal(state.count(" libheif "), 0);
    assert.equal(state.helper.running, true);
    assert.equal(state.wanted, "libheif");
    state.take('{"question":"libheif","found":2,"parts":[]}');
    assert.equal(told.times, 1);
    assert.equal(state.count("libheif"), 2);
    assert.deepEqual(told.asked, []);
    assert.equal(state.count("libhei"), 0);
    assert.deepEqual(told.asked, ["libhei\n"]);
});

test("an answer to words that were typed over is not shown", () => {
    const { state, told } = parts();
    state.count("lib");
    state.count("libh");
    state.take('{"question":"lib","found":90,"parts":[]}');
    state.take("no JSON");
    assert.equal(told.times, 0);
    assert.equal(state.count("libh"), 0);
});

test("short words and a computer without the list of parts start nothing", () => {
    const { state } = parts();
    state.count("li");
    assert.equal(state.helper.running, false);
    state.missing = true;
    state.count("libheif");
    assert.equal(state.helper.running, false);
});

test("the line about parts opens the list in System Settings with the same words", () => {
    let count = 0;
    const calls = [];
    const state = vm.createContext({
        PartsSearch: { count: words => words === "a: b" ? count : 0 },
        I18n: { tr: text => ({ toString: () => text, arg: word => text.replace("%1", word) }) },
        SystemSettings: { openParts: words => calls.push(words), openFound() {} }
    });
    for (const name of ["partsItems", "executeBuiltInLauncherItem"])
        vm.runInContext(body("Services/AppSearchService.qml", name), state);
    assert.equal(state.partsItems(" a: b").length, 0);
    count = 1;
    const [line] = state.partsItems(" a: b");
    assert.equal(line.name, "Find “a: b” in all parts");
    assert.equal(line.hasBadge, false, "it is a search and not a setting");
    assert.match(read("Modals/DLauncherV2/ItemTransformers.js"), /hasBadge: item\.hasBadge !== false/);
    assert.match(read("Modals/DLauncherV2/Components/LauncherRow.qml"), /visible: [^\n]*root\.item\.hasBadge !== false/);
    assert.equal(state.executeBuiltInLauncherItem(line), true);
    assert.deepEqual(calls, ["a: b"]);
    const opens = vm.createContext({ app: "beonux-system-settings", Quickshell: { execDetached: words => calls.push(Array.from(words)) } });
    vm.runInContext(body("Services/SystemSettings.qml", "openParts"), opens);
    opens.openParts("a: b");
    assert.deepEqual(calls[1], ["beonux-system-settings", "about", "Attributions", "find=a: b"]);
});

test("the line that searches all parts stands below the apps, settings and files that have the same name", () => {
    const controller = read("Modals/DLauncherV2/Controller.qml");
    const priority = id => Number(controller.match(new RegExp(`id: "${id}",[\\s\\S]*?priority: ([\\d.]+)`))[1]);
    for (const other of ["apps", "settings", "files"])
        assert.ok(priority("parts") > priority(other), other);
    assert.ok(priority("parts") < priority("fallback"));
    assert.match(read("Services/AppSearchService.qml"), /in all parts[^\n]*\n\s+type: "setting",\n\s+section: "parts"/);
});
