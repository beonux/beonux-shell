import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(`../Modules/Notifications/${path}`, import.meta.url), "utf8");
const controller = read("Center/NotificationKeyboardController.qml");
const body = name => controller.match(new RegExp(`^    function ${name}\\([^)]*\\) \\{\\n[\\s\\S]*?^    \\}`, "m"))[0];
const Qt = Object.fromEntries(["Key_Delete", "Key_Backspace", "Key_Escape", "Key_Down", "Key_Up", "Key_N", "Key_P", "Key_J", "Key_K", "Key_Space", "Key_Return", "Key_Enter", "Key_E", "Key_1", "Key_9", "Key_F10", "Key_Question", "Key_Menu"].map((key, n) => [key, n + 1]));
Object.assign(Qt, { ShiftModifier: 1 << 25, ControlModifier: 1 << 26 });

function press(key, modifiers, active) {
    const did = [];
    const state = vm.createContext({
        Qt, keyboardNavigationActive: active, selectedFlatIndex: active ? 1 : 5, selectionVersion: 0, flatNavigation: [{}, {}], listView: { keyboardActive: active },
        rebuildFlatNavigation() {}, updateSelectedIdFromIndex() {}, ensureVisible: () => did.push("seen"), menuRequested: () => did.push("menu"), toggleKeyboardHints: () => did.push("help")
    });
    const event = { key, modifiers, accepted: false };
    vm.runInContext(`${body("openSelectedMenu")}\n${body("handleKey")}`, state);
    state.handleKey(event);
    return { did, accepted: event.accepted, chosen: state.selectedFlatIndex, active: state.keyboardNavigationActive && state.listView.keyboardActive };
}

test("the menu key and Shift+F10 open the menu of the chosen message, or of the first one", () => {
    for (const [key, modifiers] of [[Qt.Key_Menu, 0], [Qt.Key_F10, Qt.ShiftModifier]]) {
        assert.deepEqual(press(key, modifiers, true), { did: ["seen", "menu"], accepted: true, chosen: 1, active: true });
        assert.deepEqual(press(key, modifiers, false), { did: ["seen", "menu"], accepted: true, chosen: 0, active: true });
    }
    assert.deepEqual(press(Qt.Key_F10, 0, true).did, ["help"]);
});

test("only the chosen message answers, in the list and in an open group", () => {
    assert.match(read("NotificationCard.qml"), /function onMenuRequested\(\) \{\n\s+if \(root\.keyboardSelected\)\n\s+root\.openMenu\(root\);/);
    assert.equal(read("Center/NotificationCard.qml").match(/menuSource: root\.menuSource/g).length, 2);
    assert.match(read("Center/KeyboardNavigatedNotificationList.qml"), /menuSource: listView\.keyboardController/);
});

test("a screenshot is known by its title in every language the tool writes", () => {
    const words = readFileSync(new URL("../../core/internal/screenshot/text.go", import.meta.url), "utf8");
    const french = words.match(/"Screenshot captured":\s+"([^"]+)"/)[1];
    const known = read("NotificationCard.qml").match(/isScreenshot: (\[[^\]]+\])\.includes/)[1];
    assert.deepEqual(JSON.parse(known), ["Screenshot captured", french]);
});
