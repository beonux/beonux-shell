import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { loadScript } from "./qml-script.mjs";

const tokens = loadScript(new URL("../Common/Beonux.js", import.meta.url)).tokens;
const source = readFileSync(new URL("../Services/NiriService.qml", import.meta.url), "utf8");
const found = source.match(/^    function generateNiriColorConfig\(\) \{\n[\s\S]*?^    \}/m);
assert.ok(found, "generateNiriColorConfig not found in NiriService.qml");

function writer(mode, running = false) {
    const scope = vm.createContext({
        CompositorService: { isNiri: true },
        Theme: { ceramic: tokens[mode] },
        StandardPaths: { ConfigLocation: 0, writableLocation: () => "/config" },
        Paths: { strip: path => path },
        replaceFileCommand: (path, content) => [path, content],
        writeColorProcess: { running, colorContent: "" }
    });
    vm.runInContext(found[0] + "\ngenerateNiriColorConfig();", scope);
    return scope;
}

test("the shadow of windows and the desktop behind them take the colours of the mode", () => {
    for (const mode of ["dark", "light"]) {
        const process = writer(mode).writeColorProcess;
        const [path, content] = process.command;
        assert.equal(path, "/config/niri/dms/colors.kdl");
        assert.match(content, new RegExp(`overview \\{ backdrop-color "${tokens[mode].surface_page}"`));
        // The window manager draws the rings in colours of its own, and calls such a line useless.
        assert.doesNotMatch(content, /focus-ring/);
        assert.match(content, new RegExp(`shadow \\{ on; color "${tokens[mode].window_shadow}"`));
        assert.equal(process.running, true);
    }
    assert.notEqual(tokens.dark.window_shadow, tokens.light.window_shadow);
});

test("a change of mode during a write is written afterwards", () => {
    assert.equal(writer("light", true).writeColorProcess.command, undefined);
    const exited = source.slice(source.indexOf("id: writeColorProcess")).match(/onExited:[\s\S]*?\n        \}/)[0];
    assert.match(exited, /generateNiriColorConfig\(\)/);
});

test("the mode is written on start and on every change", () => {
    assert.match(source, /Component\.onCompleted: \{[^}]*generateNiriColorConfig\(\)/);
    assert.match(source, /function onIsNiriChanged\(\) \{[\s\S]*?generateNiriColorConfig\(\)/);
    assert.match(source, /function onCeramicChanged\(\) \{\s*root\.generateNiriColorConfig\(\)/);
});
