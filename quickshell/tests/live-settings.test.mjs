// System Settings reads and writes these through `settings values` and `settings set`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../DMSShellIPC.qml", import.meta.url), "utf8");
const table = source.match(/readonly property var liveSettings: (\(\{[\s\S]*?\n {8}\}\))/);

function live(audio = true) {
    const said = [];
    const Theme = { isLightMode: false, setLightMode: light => said.push(["light", light]) };
    const SessionData = { doNotDisturb: false, setDoNotDisturb: on => said.push(["quiet", on]) };
    const AudioService = {
        sink: audio ? { audio: {} } : null,
        source: audio ? { audio: { volume: 0.426 } } : null,
        sinkVolumePercent: 43,
        setVolume: n => (!audio ? "No audio sink available" : isNaN(n) ? "Invalid percentage" : `Volume set to ${said.push(["volume", n]) && n}%`),
        setMicVolume: n => (!audio ? "No audio source available" : `Microphone volume set to ${said.push(["microphone", n]) && n}%`)
    };
    const SettingsData = { dockConfigs: audio ? [{ id: "dock", autoHide: false, smartAutoHide: true, iconSize: 44, showRunningApps: true }] : [] };
    const root = { changeDock: updates => audio && Boolean(said.push(["dock", updates])) };
    const settings = new Function("Theme", "SessionData", "AudioService", "SettingsData", "root", `return ${table[1]}`)(Theme, SessionData, AudioService, SettingsData, root);
    return { settings, said };
}

test("the values are the ones in use", () => {
    const { settings } = live();
    const read = Object.fromEntries(Object.entries(settings).map(([key, entry]) => [key, entry.read()]));
    assert.deepEqual(read, { appearance: "dark", doNotDisturb: false, volume: 43, microphone: 43, dockHides: "covered", dockIconSize: 44, dockShowsOpenApps: true });
});

test("a value that fits is written, and nothing else", () => {
    const { settings, said } = live();
    for (const [key, value] of [["appearance", "light"], ["doNotDisturb", "true"], ["volume", "55"], ["microphone", "34"], ["dockHides", "always"], ["dockIconSize", "55"], ["dockShowsOpenApps", "false"]])
        assert.equal(settings[key].write(value), true, key);
    const written = [["light", true], ["quiet", true], ["volume", 55], ["microphone", 34], ["dock", { autoHide: true, smartAutoHide: false }], ["dock", { iconSize: 55 }], ["dock", { showRunningApps: false }]];
    assert.deepEqual(said, written);
    for (const key of Object.keys(settings))
        assert.equal(settings[key].write("purple"), false, key);
    assert.deepEqual(said, written);
});

test("without a speaker, a microphone or a dock there is no value", () => {
    const { settings, said } = live(false);
    for (const key of ["volume", "microphone", "dockHides", "dockIconSize", "dockShowsOpenApps"]) {
        assert.equal(settings[key].read(), undefined);
        for (const value of ["55", "always", "true"])
            assert.equal(settings[key].write(value), false, key);
    }
    assert.deepEqual(said, []);
});

test("the command keeps the administrator's switch and refuses other names", () => {
    const { settings, said } = live();
    const command = name => source.match(new RegExp(`\n {8}(function ${name}\\([\\s\\S]*?\n {8}\\})`))[1].replace(/: string/g, "");
    const context = vm.createContext({
        AdminPolicy: { disableSettingsIpcSet: false },
        SettingsData: { isManaged: () => false, hasSetting: key => key === "fontScale", fontScale: 1 },
        root: { liveSettings: settings },
        log: { warn() {} }
    });
    vm.runInContext(command("values"), context);
    vm.runInContext(command("set"), context);
    assert.deepEqual(JSON.parse(context.values("fontScale,volume,constructor,nothing")), { fontScale: 1, volume: 43 });
    assert.equal(context.set("volume", "55"), "SETTINGS_SET_SUCCESS");
    assert.equal(context.set("volume", "loud"), "SETTINGS_SET_FAILURE");
    assert.equal(context.set("constructor", "1"), "SETTINGS_INVALID_KEY");
    context.AdminPolicy.disableSettingsIpcSet = true;
    assert.equal(context.set("volume", "34"), "SETTINGS_SET_DISABLED");
    assert.deepEqual(said, [["volume", 55]]);
});
