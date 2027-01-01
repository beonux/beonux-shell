// The camera's sign speaks of a camera, and of nothing else.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Services/PrivacyService.qml", import.meta.url), "utf8");
const method = name => source.match(new RegExp(`^    function ${name}\\([\\s\\S]*?^    \\}`, "m"))[0];
const camera = source.match(/^    readonly property bool cameraActive: (\{[\s\S]*?^    \})/m)[1];

function signOf(...nodes) {
    const state = vm.createContext({ watching: true, AudioService: { pipewireReady: true, pipewireNodes: nodes } });
    return vm.runInContext(`${method("readsScreencast")}\n${method("looksLikeScreencast")}\n(() => ${camera})()`, state);
}

const node = (id, name, properties) => ({ id, name, ready: true, properties });
const screen = node(61, "xdg-desktop-portal-wlr", { "media.class": "Video/Source", "object.serial": "70" });
const lens = node(40, "v4l2_input.screen-top", { "media.class": "Video/Source", "media.role": "Camera" });
const reader = more => node(65, "gst-launch-1.0", { "media.class": "Stream/Input/Video", "stream.is-live": "true", ...more });

test("who receives a shared screen has no camera on", () => {
    assert.equal(signOf(screen, reader({ "node.target": "61" })), false);
    assert.equal(signOf(screen, reader({ "target.object": "70" })), false);
    assert.equal(signOf(screen, reader({ "target.object": "xdg-desktop-portal-wlr" })), false);
    assert.equal(signOf(screen, reader({ "media.role": "Screen" })), false);
});

test("a camera has its sign, also beside a shared screen and with the word screen in its name", () => {
    assert.equal(signOf(reader({})), true);
    assert.equal(signOf(screen, lens, reader({ "node.target": "40" })), true);
    assert.equal(signOf(screen, reader({ "node.target": "61" }), reader({ "target.object": "40" })), true);
});
