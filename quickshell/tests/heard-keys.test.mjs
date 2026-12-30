import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const body = (source, name) => source.match(new RegExp(`^( *)function ${name}\\([^)]*\\) \\{\\n[\\s\\S]*?^\\1\\}`, "m"))[0];

// Dux Shell issue 3007.
test("the key that turns the screen on is no letter of the password", () => {
    const idle = read("Services/IdleService.qml");
    const state = vm.createContext({ Date: { now: () => state.time }, time: 1000, monitorsOff: true, _screensWokeAt: 0 });
    vm.runInContext(body(idle, "isWaking"), state);
    assert.equal(state.isWaking(), true, "the key comes before the news");
    Object.assign(state, { monitorsOff: false, _screensWokeAt: 1000 });
    assert.equal(state.isWaking(), true, "the key comes with the news");
    state.time = 1100;
    assert.equal(state.isWaking(), false, "the next key is typed");
    assert.match(idle, /onMonitorsOffChanged: \{\n\s+if \(!monitorsOff\)\n\s+_screensWokeAt = Date\.now\(\);/);

    const keys = body(read("Modules/Lock/Widgets/LockAuthWidget.qml"), "handleKey");
    for (const waking of [true, false]) {
        const event = { key: 1, modifiers: 0, accepted: false };
        const lock = vm.createContext({ Qt: {}, event, IdleService: { isWaking: () => waking }, root: { demoMode: false, unlocking: true, pam: { retryFprintOnActivity() {} } } });
        let went = false;
        Object.defineProperty(lock.root, "unlocking", { get: () => went = true });
        vm.runInContext(`${keys}\nhandleKey(event);`, lock);
        assert.deepEqual([event.accepted, went], [true, !waking]);
    }
});

// Dux Shell issue 1938.
test("a volume key at the end of the scale is answered", () => {
    const heard = [];
    const audio = { muted: false };
    const root = { sink: { audio }, sinkMaxVolume: 100, sinkVolumeWrites: [], nodeVolume: () => 1, setNodeVolume: (_, value) => heard.push(value), sinkVolumeHeld: () => heard.push("held") };
    const state = vm.createContext({ root, outputVolumeStep: step => step });
    vm.runInContext(body(read("Services/AudioService.qml"), "adjustDefaultSinkVolume"), state);
    assert.equal(state.adjustDefaultSinkVolume(5, 1), 100);
    assert.equal(state.adjustDefaultSinkVolume(5, -1), 95);
    assert.deepEqual(heard, ["held", 0.95]);
    assert.match(read("Modules/OSD/VolumeOSD.qml"), /function onSinkVolumeHeld\(\) \{\n\s+root\.show\(\);/);
});

// Dux Shell issue 4811.
test("Down goes down in every launcher, also in the island", () => {
    for (const path of ["Modals/DLauncherV2/Controller.qml", "Modules/DIsland/IslandBarHost.qml"])
        assert.doesNotMatch(read(path), /forceLinearNavigation/);
});

// Dux Shell pull request 4868.
test("an album that is not found by its name is looked for by its songs, once", () => {
    const asked = [];
    const stored = [];
    const state = vm.createContext({
        encodeURIComponent, _artist: "A", _album: "B", _serial: 1, _fetchCmd: [], log: { warn() {} }, _looseMatch: () => false, _store: (...words) => stored.push(words),
        Proc: { runCommand: (_, command, done) => { asked.push(command[0]); done('{"results": []}', 0); } }
    });
    vm.runInContext(`${body(read("Services/AppleMusicArtService.qml"), "_search")}\n_search("key", 1);`, state);
    assert.deepEqual(asked.map(url => url.includes("entity=album")), [true, false]);
    assert.deepEqual(stored, [["key", 1, ""]]);
});
