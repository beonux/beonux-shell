// A tray icon says its name, and every tray icon gives its menu to a finger too.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { describe } = new Function(`${read("Common/TrayName.js").replace(".pragma library", "")}; return { describe };`)();

test("a tray icon says its name on one line and without the HTML of its program", () => {
    assert.equal(describe({ tooltipTitle: "Mail", tooltipDescription: "<b>3</b> new<br/>1 draft<BR>" }), "Mail: 3 new, 1 draft");
    assert.equal(describe({ tooltipTitle: "", title: "Sync", id: "sync-1" }), "Sync");
    assert.equal(describe({ id: "sync-1", tooltipDescription: "sync-1" }), "sync-1");
    assert.equal(describe({ tooltipTitle: "<br>" }), "");
    assert.equal(describe(null), "");
});

// The function that a mouse area of the file runs, with the names it uses.
function handler(path, name, names) {
    const [, given, body] = read(path).match(new RegExp(`\\n                ${name}: (mouse) => \\{([\\s\\S]*?)\\n                \\}`, "g"))
        .at(-1).match(/: (mouse) => \{([\s\S]*)\}/);
    return mouse => new Function(given, ...Object.keys(names), body)(mouse, ...Object.values(names));
}

const Qt = { LeftButton: 1, RightButton: 2, point: (x, y) => ({ x, y }) };

test("holding an icon in the bar opens its menu, and a short touch starts it", () => {
    const press = (longPressing, dragging, button, inside = true) => {
        const done = [];
        const root = { openInlineTrayContextMenu: () => done.push("menu"), activateInlineTrayItem: () => done.push("start"), finishMainDrag: () => done.push("moved") };
        handler("Modules/DBar/Widgets/SystemTrayBar.qml", "onReleased", {
            Qt, root, dragHandler: { longPressing, dragging }, delegateRoot: {}, visualContent: {}, longPressTimer: { stop() {} },
            nameTip: { hideFor: () => done.push("name gone") }, trayItemArea: { contains: () => inside }
        })({ button, x: 1, y: 1 });
        return done.slice(1);
    };
    assert.deepEqual(press(false, false, Qt.LeftButton), ["start"]);
    assert.deepEqual(press(true, false, Qt.LeftButton), ["menu"]);
    assert.deepEqual(press(false, false, Qt.RightButton), ["menu"]);
    assert.deepEqual(press(true, true, Qt.LeftButton), ["moved"]);
    assert.deepEqual(press(false, false, Qt.LeftButton, false), []);
    assert.match(read("Modules/DBar/Widgets/SystemTrayBar.qml"), /pressAndHoldInterval: Timing\.longPress[\s\S]*?onPressAndHold: mouse => root\.openInlineTrayContextMenu\(/);
});

test("holding a hidden icon opens its menu too, and moving it starts nothing", () => {
    const press = (longPressing, dragging) => {
        const done = [];
        const bar = { finishPopupDrag: () => done.push("moved"), showForTrayItemAtScreenPoint: () => done.push("menu"), menuOpen: true };
        const popupDragHandler = { longPressing, dragging };
        const names = {
            Qt, root: { bar }, popupDragHandler, popupLongPressTimer: { stop() {} }, itemArea: { mapToItem: () => ({ x: 0, y: 0 }) },
            overflowItemRoot: { trayItem: { hasMenu: true, onlyMenu: false, activate: () => done.push("start") } }
        };
        for (const name of ["onReleased", "onClicked"])
            handler("Modules/DBar/Widgets/TrayOverflowGrid.qml", name, names)({ button: Qt.LeftButton });
        return done;
    };
    assert.deepEqual(press(false, false), ["start"]);
    assert.deepEqual(press(true, false), ["menu"]);
    assert.deepEqual(press(true, true), ["moved"]);
});
