import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/// The service with only what it needs to hear of a window.
function service(windows) {
    const opened = [];
    const state = vm.createContext({ windows, sortWindowsByLayout: list => list, differsOnlyInTitle: () => true, windowOpened: id => opened.push(id) });
    const source = read("Services/NiriService.qml").match(/^    function handleWindowOpenedOrChanged\([\s\S]*?^    \}/m)[0];
    vm.runInContext(source, state);
    return { opened, tell: window => state.handleWindowOpenedOrChanged({ window }) };
}

test("a window is told of when it opens, and not when it changes", () => {
    const { opened, tell } = service([{ id: 1, is_focused: true }]);
    tell({ id: 1, title: "another title", is_focused: true });
    tell({ id: 2, is_focused: false });
    tell({ id: 3, is_focused: true });
    tell({ id: 3, title: "another title", is_focused: true });
    assert.deepEqual(opened, [2, 3]);
});
