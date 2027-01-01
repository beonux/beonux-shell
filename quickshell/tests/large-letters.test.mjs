// A person may choose larger letters; what holds the letters grows with them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const rule = (source, name) => source.match(new RegExp(`real ${name}: (.+)`))[1];
const sizes = [1, 1.15, 1.3, 1.5, 2];

test("a field is high enough for the letters typed into it", () => {
    const height = new Function("fontScale", "smallestTarget", `return ${rule(read("Common/Theme.qml"), "fieldHeight")}`);
    for (const scale of sizes)
        assert.ok(height(scale, 0) >= 34 * scale - 0.5, `${scale}: ${height(scale, 0)}`);
    assert.equal(height(1, 0), 34);
    assert.equal(height(0.85, 0), 34);
    assert.equal(height(1, 44), 44, "a finger needs 44");
});

test("a symbol and two lines of a name fit on a tile of the control centre with large letters", () => {
    const height = new Function("baseTileHeight", "Theme", `return ${rule(read("Modules/ControlCenter/CcMetrics.qml"), "tileHeight")}`);
    const tile = scale => height(64, { fontScale: scale, densityStepM: 0 });
    for (const scale of sizes.slice(2)) {
        const line = Math.ceil(Math.round(13 * scale) * 1.21);
        assert.ok(tile(scale) >= 32 + 2 + line * 2, `${scale}: ${tile(scale)}`);
    }
    assert.equal(tile(1), 64);
    assert.equal(tile(0.85), 64);
    assert.match(read("Modules/ControlCenter/Widgets/CcTile.qml"), /objectName: "tileName"[\s\S]{0,500}maximumLineCount: 2/);
});

test("the filters of the system monitor get a row of their own before they lie on other words", () => {
    const window = read("Modals/ProcessListModal.qml");
    const narrow = new Function("width", "Theme", "processFilterGroup", "processCount", "columnSpacing", `return ${window.match(/bool narrow: (.+)/)[1]}`);
    const at = (width, scale) => narrow(width, { fontSizeMedium: 14 * scale, iconButtonSize: 40 }, { singleRowWidth: 330 * scale }, { implicitWidth: 90 * scale }, 13);
    assert.equal(at(1000, 1), false, "one row, as before");
    assert.equal(at(560, 1.5), true);
    assert.match(window, /id: processFilterGroup\s+Layout\.row: processBar\.narrow \? 1 : 0/);
});

test("Notes gives up the word New before its last symbol goes over the edge", () => {
    const notes = read("Modules/Notepad/NotepadTextEditor.qml");
    assert.match(notes, /text: buttonBar\.wanted <= buttonBar\.width \? newLabel\.text : ""\s+tooltipText: text === "" \? newLabel\.text : null/);
});
