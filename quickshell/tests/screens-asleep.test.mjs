// A screen that connects while the others sleep is not switched off a second time: a person may be waking it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the shell leaves a screen that connects to our window manager", () => {
    const idle = readFileSync(new URL("../Services/IdleService.qml", import.meta.url), "utf8");
    const [, body] = idle.match(/function _powerOffReconnectedOutputs\(\) \{([\s\S]*?)\n    \}/);
    const [guard, send] = [body.indexOf("CompositorService.isNiri)"), body.indexOf("CompositorService.powerOffMonitors()")];
    assert.ok(guard > 0 && guard < send);
});
