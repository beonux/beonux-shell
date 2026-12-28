import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";

const service = readFileSync(new URL("../Services/NiriService.qml", import.meta.url), "utf8");

test("the window manager hears who wants no movement", () => {
    const sent = [];
    const context = vm.createContext({ Theme: { reduceMotion: true }, send: request => sent.push(request) });
    vm.runInContext(service.match(/^    function tellMotion\(\) \{\n[\s\S]*?^    \}/m)[0], context);
    context.tellMotion();
    context.Theme.reduceMotion = false;
    context.tellMotion();
    assert.deepEqual(JSON.parse(JSON.stringify(sent)), [{ Action: { ReduceMotion: { on: true } } }, { Action: { ReduceMotion: { on: false } } }]);
    // At the start, and at each change.
    assert.match(service, /id: requestSocket[\s\S]{0,160}onConnectionStateChanged: root\.tellMotion\(\)/);
    assert.match(service, /function onReduceMotionChanged\(\) \{\s+root\.tellMotion\(\);/);
});
