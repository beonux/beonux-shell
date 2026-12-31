import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const service = read("../Services/NiriService.qml");

// What the rules say is tested in unit/tst_NiriPrivateRules.qml.
test("the rules are written at every change of theirs, and wait for nothing", () => {
    assert.match(service, /NiriPrivateRules \{\n        id: privateRules\n        hideMessages: [^\n]*SettingsData\.notificationHideFromScreenShare\n        passwordTitle: I18n\.tr\("Authentication", "noun, polkit dialog title and settings section title"\)\n        onContentChanged: root\.writePrivateRules\(\)\n    \}/);
    const write = service.match(/^    function writePrivateRules\(\) \{\n([\s\S]*?)^    \}/m)[1];
    assert.deepEqual(write.match(/\bif \(.*\)/g), ["if (!CompositorService.isNiri)"]);
    assert.match(write, /replaceFileCommand\(path, privateRules\.content\)/);
    assert.equal(service.match(/^ +writePrivateRules\(\);$/gm).length, 2, "at the start, and once the window manager is known");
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
    for (const popout of ["../Modals/Clipboard/ClipboardHistoryPopout.qml", "../Modules/Notifications/Center/NotificationCenterPopout.qml", "../Modules/DDash/DDashPopout.qml"])
        assert.match(read(popout), /privateContent: true/);
});

test("the launcher lists nothing that was copied while the screen is shared", () => {
    const search = read("../Services/AppSearchService.qml");
    const found = search.match(/^    function builtInLauncherItems\([\s\S]*?^    \}/m)[0];
    const listed = (hide, shared) => vm.runInNewContext(`${found}\nbuiltInLauncherItems("dms_clipboard_search", "tea").length`, {
        ClipboardService: { cachedLauncherSearchEntries: () => [{ id: 1, pinned: false, preview: "tea" }], getEntryPreview: () => "tea" },
        I18n: { tr: text => text },
        PrivacyService: { screensharingActive: shared },
        SettingsData: { notificationHideFromScreenShare: hide },
        builtInPlugins: { dms_clipboard_search: { isLauncher: true } }
    });
    assert.equal(listed(true, true), 0);
    assert.equal(listed(true, false), 1);
    assert.equal(listed(false, true), 1, "the person switched it off");
});

test("somebody looks for a shared screen as long as the switch is on", () => {
    assert.match(read("../Services/PrivacyService.qml"), /readonly property bool watching: [^\n]*SettingsData\.notificationHideFromScreenShare/);
});
