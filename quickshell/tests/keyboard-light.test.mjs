import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Services/BrightnessService.qml", import.meta.url), "utf8");
const step = source.match(/^    function stepKeyboardLight\(direction\) \{\n[\s\S]*?^    \}/m)[0];

// What core/internal/server/brightness/sysfs.go makes of a number, and back.
const toLevel = (percent, max) => percent === 0 ? 0 : Math.floor((percent - 1) * max / 99);
const toPercent = (level, max) => level === 0 ? 0 : 1 + Math.round(level * 99 / max);

function light(max) {
    const state = vm.createContext({ devices: max === undefined ? [] : [{ id: "leds:x::kbd_backlight", class: "leds", max }], level: 0 });
    state.deviceBrightnessFor = () => toPercent(state.level, max);
    state.setBrightness = percent => { state.level = toLevel(percent, max); };
    vm.runInContext(step, state);
    return state;
}

// Dux Shell issue 4752.
test("each press of the keyboard light key reaches another level, up to the brightest and down to dark", () => {
    for (let max = 1; max <= 600; max++) {
        const state = light(max);
        const seen = [0];
        for (let press = 0; press < 10 && state.level < max; press++) {
            assert.equal(state.stepKeyboardLight(1), true);
            assert.ok(state.level > seen.at(-1), `${max}: ${seen}`);
            seen.push(state.level);
        }
        assert.equal(state.level, max, `${max}: ${seen}`);
        // Above 99 levels a whole percent is more than one level, so the way down may take one press more.
        for (let press = 0; press < 11; press++)
            state.stepKeyboardLight(-1);
        assert.equal(state.level, 0, `${max} down`);
    }
});

test("a computer without a keyboard light has nothing to change", () => {
    assert.equal(light(undefined).stepKeyboardLight(1), false);
    assert.equal(light(0).stepKeyboardLight(1), false);
});
