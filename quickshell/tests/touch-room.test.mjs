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

test("menu rows, filters and sliders are large enough for a finger", () => {
    const patch = read("../../overlay/shell.patch");
    for (const name of ["menuRowHeight", "width: Math.max(contentRow"])
        assert.ok(patch.split("\n").some(line => line.startsWith("+") && line.includes(name) && line.includes("smallestTarget")), name);
    assert.match(patch, /\n\+\s+anchors\.topMargin: Math\.min\(0, \(parent\.height - .*smallestTarget.*\n\+\s+anchors\.bottomMargin: anchors\.topMargin/, "sliders");
});

test("a panel of the clock stays between the bar and the dock", () => {
    const popout = read("../Modules/DDash/DDashPopout.qml");
    assert.match(popout, /panelHeight: root\.maxBodyHeight > 0 \? root\.maxBodyHeight :/);
    assert.match(popout, /availableHeight: root\.screen \? panelHeight - /);
});

test("a finger may land beside an icon of the dock, but not on its neighbour", () => {
    for (const name of ["DockAppButton", "DockLauncherButton", "DockTrashButton", "DockOverflowButton"]) {
        const area = read(`../Modules/Dock/${name}.qml`).split("id: mouseArea\n")[1];
        const margin = area.match(/^\s+anchors\.margins: (.*)$/m)?.[1];
        assert.ok(margin, name);
        const at = (width, smallestTarget) => new Function("parent", "Theme", `return ${margin}`)({ width }, { smallestTarget });
        assert.equal(at(39, 44), -2.5, "44 in all; the icons stand 47 apart");
        assert.equal(at(39, 0), 0, "no finger was used yet");
        assert.equal(at(60, 44), 0, "large enough");
    }
});

test("a tile of the control centre has its name on it: a finger cannot hover", () => {
    const tile = read("../Modules/ControlCenter/Widgets/CcTile.qml");
    assert.match(tile, /readonly property bool named: compact && !small && columns === 2/);
    assert.match(tile, /objectName: "tileName"[\s\S]{0,400}text: root\.title[\s\S]{0,400}visible: root\.named/);
});

test("the names of the parts that can be added to the control centre are not cut", () => {
    for (const name of ["CcWidgetSheet", "CcDockedEditPanel"]) {
        const grids = read(`../Modules/ControlCenter/Components/${name}.qml`).split("CcWidgetBubbleGrid {").slice(1);
        assert.ok(grids.length > 0 && grids.every(grid => /^[\s\S]{0,900}?wrapLabels: true/.test(grid)), name);
    }
});

test("a time to hold that is shorter than a second is no number", () => {
    const body = read("../Modules/PowerMenu/PowerMenuContent.qml").match(/ hintText: \{\n([\s\S]*?)\n        \}\n/)[1];
    const hint = (holdDurationMs, holdProgress) => new Function("root", "I18n", body)(
        { committedAction: "", showHoldHint: false, actionNeedsConfirm: () => true, getActionAtIndex: () => "", holdDurationMs, holdProgress },
        { tr: text => ({ arg: number => text.replace("%1", number), toString: () => text }) });
    assert.equal(String(hint(500, 0)), "Hold to confirm");
    assert.equal(String(hint(500, 0.5)), "Hold to confirm");
    assert.equal(hint(2000, 0), "Hold to confirm (2s)");
    assert.equal(hint(2000, 0.5), "Hold to confirm (1s)");
});
