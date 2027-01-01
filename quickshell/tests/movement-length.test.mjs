import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The guide of Beonux: no movement of the shell takes longer than this to settle.
const LIMIT = 300;
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const theme = read("../Common/Theme.qml");

/// The rows of a table in a QML file, by name.
function table(source, name) {
    const start = source.indexOf(`property var ${name}:`);
    const rows = source.slice(start, source.indexOf("})", start));
    return Object.fromEntries([...rows.matchAll(/"(\w+)": (.+?),?$/gm)].map(([, key, value]) => [key, value]));
}

/// Milliseconds until a spring stays within one percent of its end.
function settles(stiffness, damping) {
    const step = 1e-5;
    let away = 1, speed = 0, last = 0;
    for (let time = 0; time < 1; time += step) {
        speed += (-stiffness * away - damping * speed) * step;
        away += speed * step;
        if (Math.abs(away) > 0.01)
            last = time;
    }
    return last * 1000;
}

test("no movement is given more than 300 ms", () => {
    for (const [name, value] of Object.entries(table(theme, "expressiveDurations")))
        assert.ok(Number(value.match(/\d+/)[0]) <= LIMIT, `${name}: ${value}`);
});

test("every spring is at rest within 300 ms, with each choice of bounce", () => {
    const scales = JSON.parse(theme.match(/springDampingScales: (\[.*?\])/)[1]);
    for (const [name, value] of Object.entries(table(theme, "springSpecs"))) {
        const [stiffness, damping] = Function(`return ${value}`)();
        for (const [bounce, scale] of (name.endsWith("Spatial") ? scales : [1]).entries()) {
            const smooth = name.endsWith("Spatial") && bounce === 0;
            const used = smooth ? Math.max(damping * scale, 2 * Math.sqrt(stiffness)) : damping * scale;
            const time = settles(stiffness, used);
            assert.ok(time <= LIMIT, `${name}, bounce ${bounce}: ${Math.round(time)} ms`);
        }
    }
});

test("the speed setting and less motion still reach every length of the shell", () => {
    for (const value of Object.values(table(theme, "expressiveDurations")))
        assert.match(value, /^motionMs\(\d+\)$/);
});
