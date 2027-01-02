import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../DMSShellIPC.qml", import.meta.url), "utf8");
const block = source.slice(source.indexOf('        target: "dock"'));
const bodies = ["pin", "unpin", "isPinned"].map(name => block.match(new RegExp(`function ${name}\\(appId: string\\): string (\\{\\n[\\s\\S]*?^ {8}\\})`, "m"))[1].replace(/^/, `function ${name}(appId) `));
const pins = readFileSync(new URL("../Common/settings/DockPins.js", import.meta.url), "utf8").replace(/^\.(pragma|import).*$/gm, "");

function shell(config) {
    const kept = { dock: ["org.beonux.Files"] };
    const calls = [];
    const context = vm.createContext({
        AppFolders: { folderForApp: () => null, removeApp: list => list },
        root: { dockConfigFor: () => config },
        DesktopEntries: { byId: id => ["org.beonux.Files", "org.gnome.Loupe"].includes(id) ? { id } : null },
        SettingsData: { ensureDockApps: id => calls.push(id) }
    });
    vm.runInContext(pins, context);
    context.SessionData = {
        isDockAppPinned: (id, app) => context.contains(kept[id], app),
        setDockAppPinned: (id, app, on) => kept[id] = on ? context.add(kept[id], app) : context.remove(kept[id], app)
    };
    for (const body of bodies)
        vm.runInContext(body, context);
    return { context, kept, calls };
}

test("an app that is installed stays in the dock until it is taken out", () => {
    const { context, kept, calls } = shell({ id: "dock" });
    assert.equal(context.isPinned("org.gnome.Loupe"), "unpinned");
    assert.equal(context.pin("org.gnome.Loupe"), "DOCK_PIN_SUCCESS");
    assert.equal(context.pin("org.gnome.Loupe"), "DOCK_PIN_SUCCESS");
    assert.deepEqual([...kept.dock], ["org.beonux.Files", "org.gnome.Loupe"]);
    assert.equal(context.isPinned("org.gnome.Loupe"), "pinned");
    assert.deepEqual(calls, ["dock", "dock"], "a dock that showed no apps shows them now");
    assert.equal(context.unpin("org.gnome.Loupe"), "DOCK_UNPIN_SUCCESS");
    assert.deepEqual([...kept.dock], ["org.beonux.Files"]);
});

test("an app that nobody installed never gets a place in the dock", () => {
    const { context, kept } = shell({ id: "dock" });
    assert.equal(context.pin("org.example.Nothing"), "DOCK_APP_NOT_FOUND");
    assert.equal(context.pin(""), "DOCK_APP_NOT_FOUND");
    assert.deepEqual([...kept.dock], ["org.beonux.Files"]);
});

test("without a dock nothing is kept and the answer says so", () => {
    const { context, kept } = shell(null);
    for (const ask of ["pin", "unpin", "isPinned"])
        assert.equal(context[ask]("org.gnome.Loupe"), "DOCK_NOT_FOUND", ask);
    assert.deepEqual([...kept.dock], ["org.beonux.Files"]);
});
