import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("a panel goes up until the field that is typed in stands above the keyboard", () => {
    const body = read("../Widgets/DPopoutHost.qml").match(/function _liftAboveKeyboard\(\) \{\n([\s\S]*?)\n    \}\n/)[1];
    const lift = (field, free) => new Function("s", `with (s) { (() => { ${body} })(); } return s.keyboardLift;`)({
        keyboardLift: 7, screenHeight: 768, _freeHeight: free, _typingField: field, contentContainer: {},
        topOverflow: 0, sideTopOverflow: 0, bottomOverflow: 0, sideBottomOverflow: 0,
        alignedYFor: () => 40, Theme: { spacingL: 10 },
    });
    const field = y => ({ cursorRectangle: {}, height: 44, mapToItem: () => ({ y }) });
    assert.equal(lift(field(500), 512), 38, "as far as it is needed");
    assert.equal(lift(field(100), 512), 0, "it is seen already");
    assert.equal(lift(field(500), 768), 0, "no keyboard");
    assert.equal(lift({ height: 44 }, 512), 0, "a button is not typed in");
    assert.equal(lift(null, 512), 0);
});

test("menu rows and filters are large enough for a finger", () => {
    const patch = read("../../overlay/shell.patch");
    for (const name of ["menuRowHeight", "width: Math.max(contentRow"])
        assert.ok(patch.split("\n").some(line => line.startsWith("+") && line.includes(name) && line.includes("smallestTarget")), name);
});

test("a panel of the clock stays between the bar and the dock", () => {
    const popout = read("../Modules/DDash/DDashPopout.qml");
    assert.match(popout, /panelHeight: root\.maxBodyHeight > 0 \? root\.maxBodyHeight :/);
    assert.match(popout, /availableHeight: root\.screen \? panelHeight - /);
});
