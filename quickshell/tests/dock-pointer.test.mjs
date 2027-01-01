// What a finger leaves behind is no pointer.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(`../Modules/Dock/${path}`, import.meta.url), "utf8");
const source = read("DockPointer.qml");

function pointer(touchedOutput) {
    const area = { containsMouse: true, pressed: false, mouseX: 20, mouseY: 20, mapToItem: (_, x, y) => ({ x, y }) };
    const state = vm.createContext({ Math, area, NiriService: { touchedOutput }, moved: false, rested: { x: 0, y: 0 } });
    vm.runInContext(source.match(/^    function [\s\S]*?^    \}/gm).join("\n"), state);
    const rule = source.match(/property bool hovered: (.*)$/m)[1];
    const at = x => { area.mouseX = x; state.move(); return vm.runInContext(rule, state); };
    return { area, state, at };
}

test("a mouse is there at once", () => {
    const { state, at } = pointer("");
    state.rest();
    assert.equal(at(20), true);
});

test("after a touch only a pointer that moves is there", () => {
    const { area, state, at } = pointer("eDP-1");
    state.rest();
    assert.equal(at(20), false);
    assert.equal(at(27), false, "a finger is never quite still");
    area.pressed = true;
    assert.equal(at(60), false, "a finger that drags is no mouse");
    area.pressed = false;
    state.rest();
    assert.equal(at(60), false);
    assert.equal(at(70), true);
    assert.equal(at(61), true, "and stays there");
});

test("each button of the dock asks it", () => {
    for (const name of ["App", "Launcher", "Trash"]) {
        const button = read(`Dock${name}Button.qml`);
        assert.match(button, /DockPointer \{\s+id: pointer\s+area: mouseArea\s+\}/);
        assert.doesNotMatch(button, /mouseArea\.containsMouse/);
    }
});
