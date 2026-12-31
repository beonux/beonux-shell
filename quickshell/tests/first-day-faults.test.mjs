// Small faults that a person met on the first day with an image. Each was seen on a screen before it was repaired.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const block = (text, start, end) => text.slice(text.indexOf(start), text.indexOf(end, text.indexOf(start) + 1));

test("the launcher moves an unseen window to the screen in use before it compares the two", () => {
    const open = block(read("Modals/DLauncherV2/DLauncherV2ModalHost.qml"), "function _openFloating", "function _finishShow");
    const moved = open.search(/if \(focusedScreen && !contentWindow\.visible\)\s+contentWindow\.screen = focusedScreen;/);
    assert.ok(moved > 0 && moved < open.indexOf("contentWindow.screen !== focusedScreen"));
});

test("Notepad gives the keyboard back to the text after a question about a changed file", () => {
    const notepad = read("Modules/Notepad/Notepad.qml");
    for (const [start, end] of [["function resolveConflictKeepEdits", "function resolveConflictReload"], ["function resolveConflictReload", "function dismissConflictBanner"]])
        assert.match(block(notepad, start, end), /textArea\.forceActiveFocus\(\);\s+}\s*$/);
});

test("a helper of the launcher that is an app already is not listed twice", () => {
    const items = block(read("Modals/DLauncherV2/Controller.qml"), "function pluginBrowseItems", "return items;");
    assert.match(items, /if \(builtInLaunchers\[pluginId\]\.action\)\s+continue;/);
});

test("a helper of the launcher says what it does, not that it has no trigger", () => {
    const source = block(read("Modals/DLauncherV2/ItemTransformers.js"), "function createPluginBrowseItem", "\nfunction ");
    const make = vm.runInNewContext(`${source}; createPluginBrowseItem`, { Utils: {} });
    const vpn = { name: "VPN", comment: "Connect to a private network" };
    assert.equal(make("vpn", vpn, "", true, true, "", "Trigger: %1", "No trigger").subtitle, vpn.comment);
    assert.equal(make("qr", vpn, "qr", true, true, "", "Trigger: %1", "No trigger").subtitle, "Trigger: qr");
    assert.equal(make("other", {}, "", true, true, "", "Trigger: %1", "No trigger").subtitle, "No trigger");
});

test("the card says about before a rounded answer, and copies the number alone", () => {
    const card = read("Modules/DDash/Overview/CalculatorCard.qml");
    const shown = vm.runInNewContext(`(root => ${card.match(/text: (root\.answer === "" [^\n]+)/)[1]})`);
    assert.equal(shown({ answer: "≈ 0.67", fault: "" }), "≈ 0.67");
    assert.equal(shown({ answer: "4", fault: "" }), "= 4");
    assert.equal(shown({ answer: "", fault: "No" }), "No");
    const copied = vm.runInNewContext(`(answer => ${card.match(/"copy", ([^\]]+)\]/)[1]})`);
    assert.equal(copied("≈ 0.67"), "0.67");
});
