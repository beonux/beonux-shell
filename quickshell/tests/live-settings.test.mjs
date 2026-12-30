// System Settings reads and writes these through `settings values` and `settings set`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

test("what is saved for accessibility has a place of ours", () => {
    const theme = readFileSync(new URL("../Common/Theme.qml", import.meta.url), "utf8");
    assert.match(theme, /ceramicPreferences: Core\.Settings \{[^}]*location: Paths\.toFileUrl\(root\.configDir \+ "\/beonux\/accessibility\.conf"\)/);
});

test("a speaker that PipeWire makes up is no speaker", () => {
    const functions = own.match(/\n {4}function devices\([\s\S]*?\n {4}\}/)[0];
    const devices = vm.runInNewContext(`(${functions.trim()})`, { AudioService: { displayName: node => node.title } });
    const all = devices([{ name: "auto_null", title: "Dummy Output" }, { name: "hdmi", title: "HDMI" }], { name: "hdmi" });
    assert.deepEqual(JSON.parse(JSON.stringify(all)), [{ id: "hdmi", name: "HDMI", used: true }]);
});

const source = readFileSync(new URL("../DMSShellIPC.qml", import.meta.url), "utf8");
const own = readFileSync(new URL("../Services/LiveSettings.qml", import.meta.url), "utf8");
const table = own.match(/readonly property var table: (\(\{[\s\S]*?\n {8}\}\))/)[1];
const collector = {};
vm.runInNewContext(readFileSync(new URL("../Common/SettingsValues.js", import.meta.url), "utf8").replace(".pragma library", ""), collector);
const functions = [...own.matchAll(/\n {4}(function (\w+)\([\s\S]*?\n {4}\})/g)].map(match => ({ name: match[2], text: match[1] }));

const node = (name, isSink, more = {}) => ({ name, title: name.toUpperCase(), isSink, audio: {}, ...more });

// Everything the table asks for. Without `parts` the computer has no sound, no dock, no battery and no night light.
function live(parts = true) {
    const said = [];
    const tell = name => (...values) => said.push([name, ...values]) > 0;
    const sinks = parts ? [node("hdmi", true), node("headset", true)] : [];
    const sources = parts ? [node("mic", false), node("hdmi.monitor", false), node("call", false, { isStream: true })] : [];
    const muted = new Set(["chat"]);
    const world = {
        Theme: { isLightMode: false, setLightMode: light => tell("light")(light), ceramicPreferences: { increaseContrast: false } },
        SessionData: {
            doNotDisturb: false, setDoNotDisturb: tell("quiet"), nightModeEnabled: false, nightModeAutoEnabled: false, nightModeAutoMode: "time", nightModeTemperature: 4500,
            weatherLocation: "London", weatherCoordinates: "51.5074,-0.1278", wallpaperCyclingEnabled: false, wallpaperCyclingInterval: 300, wallpaperCyclingFolderPath: "",
            setNightModeTemperature: tell("warmth"), setNightModeUseIPLocation: tell("ip"), setLatitude: tell("latitude"), setLongitude: tell("longitude"),
            themeModeAutoEnabled: false, setThemeModeAutoMode: tell("schedule"), setThemeModeAutoEnabled(on) { this.themeModeAutoEnabled = on; tell("automatic")(on); },
            setNightModeAutoMode(mode) { this.nightModeAutoMode = mode; }, setNightModeAutoEnabled(on) { this.nightModeAutoEnabled = on; },
            setWeatherLocation(name, at) { this.weatherLocation = name; this.weatherCoordinates = at; },
            setWallpaperCyclingMode: tell("mode"), setWallpaperCyclingInterval(n) { this.wallpaperCyclingInterval = n; }, setWallpaperCyclingEnabled(on) { this.wallpaperCyclingEnabled = on; }
        },
        AudioService: {
            sink: sinks[0] ?? null, source: parts ? Object.assign(sources[0], { audio: { volume: 0.426 } }) : null, sinkVolumePercent: 43, pipewireNodes: sinks.concat(sources),
            availableSinks: () => sinks, displayName: device => device.title, setSink: tell("speaker"), setSource: tell("recorder"),
            setVolume: n => (!parts ? "No audio sink available" : isNaN(n) ? "Invalid percentage" : `Volume set to ${tell("volume")(n)}`),
            setMicVolume: n => (!parts ? "No audio source available" : `Microphone volume set to ${tell("microphone")(n)}`)
        },
        SettingsData: {
            dockConfigs: parts ? [{ id: "dock", autoHide: false, smartAutoHide: true, iconSize: 39, showRunningApps: true }] : [], updateDockConfig: (id, updates) => tell("dock")(updates),
            cursorSettings: { size: 24 }, setCursorSize: tell("pointer"), useAutoLocation: false, set: tell("set"),
            notificationRules: [{ field: "desktopEntry", pattern: "chat" }, { field: "appName", pattern: "Chat" }, { field: "desktopEntry", pattern: "mail" }],
            isAppMuted: (name, id) => muted.has(id || name), addMuteRuleForApp: tell("mute"), removeMuteRuleForApp: tell("allow")
        },
        NightModeService: { gammaControlAvailable: parts, enableNightMode: () => (world.SessionData.nightModeEnabled = true), disableNightMode: () => (world.SessionData.nightModeEnabled = false) },
        ClockPlaceService: { here: () => ({ city: "Sydney", latitude: -33.87, longitude: 151.21 }) },
        WallpaperCyclingService: { cycleFromFolder: tell("folder") },
        BatteryService: { batteryAvailable: parts, isPluggedIn: false },
        PowerProfiles: { profile: 1 },
        PowerProfileWatcher: { available: parts, availableProfiles: [0, 1], applyProfile: tell("power") }
    };
    const names = functions.map(entry => entry.name);
    const make = new Function(...Object.keys(world), `${functions.map(entry => entry.text).join("\n")}\nconst root = { ${names} };\nconst table = ${table};\nreturn table;`);
    return { settings: make(...Object.values(world)), said, world };
}

test("the values are the ones in use", () => {
    const { settings } = live();
    const read = Object.fromEntries(Object.entries(settings).map(([key, entry]) => [key, entry.read()]));
    assert.deepEqual(read, {
        appearance: "dark", doNotDisturb: false, volume: 43, microphone: 43, dockHides: "covered", dockIconSize: 39, dockShowsOpenApps: true,
        nightLight: "never", nightWarmth: 31, weatherPlace: "London", increaseContrast: false, pointerSize: 24, pictureChanges: 0, pictureFolder: "",
        speaker: [{ id: "hdmi", name: "HDMI", used: true }, { id: "headset", name: "HEADSET", used: false }],
        recorder: [{ id: "mic", name: "MIC", used: true }], powerMode: 1, quietApps: ["chat"]
    });
});

test("a value that fits is written, and nothing else", () => {
    const { settings, said, world } = live();
    const written = [];
    const change = (key, value, ...expected) => {
        assert.equal(settings[key].write(value), true, key);
        assert.deepEqual(said, written.concat(expected), key);
        written.push(...expected);
    };
    change("appearance", "light", ["automatic", false], ["light", true]);
    change("doNotDisturb", "true", ["quiet", true]);
    change("volume", "55", ["volume", 55]);
    change("microphone", "34", ["microphone", 34]);
    change("dockHides", "always", ["dock", { autoHide: true, smartAutoHide: false }]);
    change("dockIconSize", "55", ["dock", { iconSize: 55 }]);
    change("dockShowsOpenApps", "false", ["dock", { showRunningApps: false }]);
    change("nightWarmth", "100", ["warmth", 1200]);
    change("nightWarmth", "0", ["warmth", 6000]);
    for (const wrong of ["101", "-1", "1.5", ""])
        assert.equal(settings.nightWarmth.write(wrong), false, wrong);
    change("increaseContrast", "true");
    assert.equal(world.Theme.ceramicPreferences.increaseContrast, true);
    change("pointerSize", "48", ["pointer", 48]);
    change("pictureChanges", "3600", ["mode", "interval"]);
    assert.equal(settings.pictureChanges.read(), 3600);
    change("pictureChanges", "0");
    assert.equal(settings.pictureChanges.read(), 0);
    change("pictureFolder", "/home/ada/Pictures", ["folder", "", "/home/ada/Pictures"]);
    change("speaker", "headset", ["speaker", world.AudioService.pipewireNodes[1]]);
    change("recorder", "mic", ["recorder", world.AudioService.pipewireNodes[2]]);
    change("powerMode", "0", ["set", "batteryProfileName", "0"], ["power", 0]);
    change("quietApps", "+mail,Mail, at work", ["mute", "", "mail", 0], ["mute", "Mail, at work", "", 0]);
    change("quietApps", "-chat,Chat", ["allow", "", "chat"], ["allow", "Chat", ""]);
    for (const key of Object.keys(settings))
        assert.equal(settings[key].write("purple"), false, key);
    assert.equal(settings.powerMode.write("2"), false, "a mode this computer lacks");
    assert.equal(settings.recorder.write("hdmi.monitor"), false, "what a speaker plays is not a microphone");
    assert.deepEqual(said, written);
});

test("the night light is off, on, by the clock or by the sun", () => {
    const { settings, said } = live();
    for (const when of ["always", "evening", "sunset", "never"]) {
        assert.equal(settings.nightLight.write(when), true);
        assert.equal(settings.nightLight.read(), when);
    }
    assert.deepEqual(said, [["ip", false], ["latitude", 51.5074], ["longitude", -0.1278]]);
});

test("light and dark follow the sun until a person chooses one", () => {
    const { settings, said } = live();
    const london = [["ip", false], ["latitude", 51.5074], ["longitude", -0.1278]];
    assert.equal(settings.appearance.write("sun"), true);
    assert.equal(settings.appearance.read(), "sun");
    assert.deepEqual(said, [...london, ["schedule", "location"], ["automatic", true]]);
    said.length = 0;
    settings.weatherPlace.write("48.85,2.35,Paris, France");
    assert.deepEqual(said.slice(1), [["ip", false], ["latitude", 48.85], ["longitude", 2.35]]);
    settings.appearance.write("dark");
    assert.equal(settings.appearance.read(), "dark");
});

test("without a chosen place the sun is that of the time zone", () => {
    const { settings, said, world } = live();
    world.SettingsData.useAutoLocation = true;
    settings.nightLight.write("sunset");
    assert.deepEqual(said, [["ip", false], ["latitude", -33.87], ["longitude", 151.21]]);
    world.ClockPlaceService.here = () => null;
    world.SessionData.weatherCoordinates = "nowhere";
    assert.equal(settings.appearance.write("sun"), false);
    assert.equal(settings.appearance.read(), "dark");
});

test("a new place needs real coordinates, and the night light moves with it", () => {
    const { settings, said, world } = live();
    for (const wrong of ["Paris", "91,2,Paris", "48,181,Paris", ",,Paris", "48.85,2.35,", "48.85", "x,2,Paris"])
        assert.equal(settings.weatherPlace.write(wrong), false, wrong);
    settings.nightLight.write("sunset");
    said.length = 0;
    assert.equal(settings.weatherPlace.write("48.85,2.35,Paris, France"), true);
    assert.equal(world.SessionData.weatherLocation, "Paris, France");
    assert.equal(world.SessionData.weatherCoordinates, "48.85,2.35");
    assert.deepEqual(said, [["set", "useAutoLocation", false], ["ip", false], ["latitude", 48.85], ["longitude", 2.35]]);
});

test("what the computer lacks has no value, and nothing is written", () => {
    const { settings, said } = live(false);
    for (const key of ["volume", "microphone", "dockHides", "dockIconSize", "dockShowsOpenApps", "nightLight", "nightWarmth", "powerMode"])
        assert.equal(settings[key].read(), undefined, key);
    assert.deepEqual([settings.speaker.read(), settings.recorder.read()], [[], []]);
    for (const [key, value] of [["volume", "55"], ["microphone", "55"], ["dockHides", "always"], ["dockShowsOpenApps", "true"], ["nightLight", "always"], ["speaker", "hdmi"], ["recorder", "mic"]])
        assert.equal(settings[key].write(value), false, key);
    assert.deepEqual(said, []);
});

test("the command keeps the administrator's switch and refuses other names", () => {
    const { settings, said } = live();
    const command = name => source.match(new RegExp(`\n {8}(function ${name}\\([\\s\\S]*?\n {8}\\})`))[1].replace(/: string/g, "");
    const context = vm.createContext({
        SettingsValues: collector,
        AdminPolicy: { disableSettingsIpcSet: false },
        SettingsData: { isManaged: () => false, hasSetting: key => key === "fontScale", fontScale: 1 },
        LiveSettings: { table: settings },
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
