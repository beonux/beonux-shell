import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const found = read("../Services/NiriService.qml").match(/^    function privateRules\(\) \{\n[\s\S]*?^    \}/m);
assert.ok(found, "privateRules not found in NiriService.qml");

const rules = hide => vm.runInNewContext(`${found[0]}\nprivateRules();`, { SettingsData: { notificationHideFromScreenShare: hide } });

test("each private panel is named plainly, as the window manager of Beonux needs it", () => {
    assert.equal(rules(false), "");
    const names = Array.from(rules(true).matchAll(/^    match namespace="\^([a-z:-]+)\$"$/gm), match => match[1]);
    assert.deepEqual(names, ["dms:notification-popup", "dms:notification-center-modal", "dms:clipboard", "dms:popout-private"]);
    assert.match(rules(true), /^layer-rule \{\n[\s\S]*\n    block-out-from "screencast"\n\}\n$/);
});

test("the panels in the rules exist", () => {
    assert.match(read("../Modals/NotificationModal.qml"), /layerNamespace: "dms:notification-center-modal"/);
    assert.match(read("../Modals/Clipboard/ClipboardHistoryModal.qml"), /layerNamespace: "dms:clipboard"/);
    assert.match(read("../DMSShell.qml"), /kind: "popout-private"/);
    for (const popout of ["../Modals/Clipboard/ClipboardHistoryPopout.qml", "../Modules/Notifications/Center/NotificationCenterPopout.qml"])
        assert.match(read(popout), /privateContent: true/);
});
