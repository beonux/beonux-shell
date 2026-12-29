import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const found = read("../Services/NiriService.qml").match(/^    function privateRules\(\) \{\n[\s\S]*?^    \}/m);
assert.ok(found, "privateRules not found in NiriService.qml");

const rules = (hide, title = "Authentication") => vm.runInNewContext(`${found[0]}\nprivateRules();`, {
    SettingsData: { notificationHideFromScreenShare: hide },
    I18n: { tr: () => title }
});
const panels = hide => Array.from(rules(hide).matchAll(/^    match namespace="\^dms:([a-z-]+)\$"$/gm), match => match[1]);
const secret = ["polkit-auth-surface", "wifi-password", "wifi-qrcode", "bluetooth-pairing"];

test("what asks for a password or shows one is never shared, whatever the switch says", () => {
    assert.deepEqual(panels(false), secret);
    assert.deepEqual(panels(true), [...secret, "notification-popup", "notification-center-modal", "clipboard", "popout-private"]);
    for (const hide of [true, false])
        assert.match(rules(hide), /^window-rule \{\n    match app-id="\^dev\\\\\.duxlabs\\\\\.shell\$" title="\^Authentication\$"\n    block-out-from "screencast"\n\}\nlayer-rule \{\n[\s\S]*\n    block-out-from "screencast"\n\}\n$/);
});

test("the title of the password window is plain in every language, as the window manager needs it", () => {
    const context = "noun, polkit dialog title and settings section title";
    assert.ok(read("../Modals/PolkitAuthModal.qml").includes(`title: I18n.tr("Authentication", "${context}")`));
    assert.ok(read("../shell.qml").includes("//@ pragma AppId dev.duxlabs.shell\n"));
    const folder = new URL("../translations/poexports/", import.meta.url);
    const titles = readdirSync(folder).filter(name => name.endsWith(".json")).map(name => JSON.parse(readFileSync(new URL(name, folder), "utf8")).Authentication?.Authentication);
    assert.ok(titles.filter(Boolean).length > 20);
    for (const title of titles.filter(Boolean))
        assert.match(title, /^[\p{L}\p{N} .:_'’-]+$/u);
});

test("the panels in the rules exist", () => {
    for (const [file, name] of [["PolkitAuthSurfaceModal", "polkit-auth-surface"], ["WifiPasswordModal", "wifi-password"], ["WifiQRCodeModal", "wifi-qrcode"], ["BluetoothPairingModal", "bluetooth-pairing"]])
        assert.match(read(`../Modals/${file}.qml`), new RegExp(`layerNamespace: "dms:${name}"`));
    assert.match(read("../Modals/NotificationModal.qml"), /layerNamespace: "dms:notification-center-modal"/);
    assert.match(read("../Modals/Clipboard/ClipboardHistoryModal.qml"), /layerNamespace: "dms:clipboard"/);
    assert.match(read("../DMSShell.qml"), /kind: "popout-private"/);
    for (const popout of ["../Modals/Clipboard/ClipboardHistoryPopout.qml", "../Modules/Notifications/Center/NotificationCenterPopout.qml"])
        assert.match(read(popout), /privateContent: true/);
});
