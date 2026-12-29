import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const session = readFileSync(new URL("../Common/SessionData.qml", import.meta.url), "utf8");
const service = readFileSync(new URL("../Services/WallpaperCyclingService.qml", import.meta.url), "utf8");
const body = session.match(/ {4}function setWallpaperPair\(dark, light\) \{\n([\s\S]*?)\n {4}\}/)[1];

// The function of the shell itself, with a session that stands in for the real one.
function pair(before) {
    const state = { wallpaperPathDark: "old", wallpaperPathLight: "old", wallpaperCyclingFolderPath: "/turns", shown: "", ...before };
    state.setPerMonitorWallpaper = on => state.perMonitorWallpaper = on;
    state.setPerModeWallpaper = on => state.perModeWallpaper = on;
    state.setWallpaper = path => state.shown = path;
    new Function("state", "dark", "light", `with (state) { ${body} }`)(state, "/dark.jpg", "/light.jpg");
    return state;
}

test("a pair sets both looks and shows the one that is on", () => {
    for (const isLightMode of [false, true]) {
        const now = pair({ isLightMode, perModeWallpaper: false, perMonitorWallpaper: true });
        assert.equal(now.wallpaperPathDark, "/dark.jpg");
        assert.equal(now.wallpaperPathLight, "/light.jpg");
        assert.equal(now.shown, isLightMode ? "/light.jpg" : "/dark.jpg");
        assert.equal(now.perModeWallpaper, true);
        assert.equal(now.perMonitorWallpaper, false);
        assert.equal(now.wallpaperCyclingFolderPath, "", "pictures no longer take turns");
    }
});

test("the command takes two absolute paths and nothing else", () => {
    const code = service.match(/function setPair\(dark: string, light: string\): string \{\n([\s\S]*?)\n {8}\}/)[1];
    const set = [];
    const command = new Function("SessionData", "dark", "light", code).bind(null, { setWallpaperPair: (...both) => set.push(both) });
    assert.match(command("a.jpg", "/b.jpg"), /^ERROR/);
    assert.match(command("/a.jpg", ""), /^ERROR/);
    assert.deepEqual(set, []);
    assert.match(command("/a.jpg", "/b.jpg"), /^SUCCESS/);
    assert.deepEqual(set, [["/a.jpg", "/b.jpg"]]);
});
