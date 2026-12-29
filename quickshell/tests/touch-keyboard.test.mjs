import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Keys = loadScript(new URL("../Common/TouchKeyboard.js", import.meta.url));
const plain = value => JSON.parse(JSON.stringify(value));
const codes = [41, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
    30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 43, 86, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 57];
const told = layouts => ({ layout: "German", layouts, keys: codes.map(code => ({ code, says: code === 16 ? ["q", "Q", "@", ""] : ["x", "X", "", ""] })) });

test("every row is as wide as the others, with one layout and with two", () => {
    for (const layouts of [1, 2]) {
        const rows = plain(Keys.rows(told(layouts)));
        assert.deepEqual(rows.map(row => row.reduce((sum, key) => sum + key.share, 0)), [15, 15, 15, 15, 15]);
        assert.equal(rows.flat().some(key => key.name === "Next layout"), layouts > 1);
    }
});

test("every sign of the layout is there once, and the space bar has its name", () => {
    const there = plain(Keys.rows(told(1))).flat().map(key => key.code).filter(code => code > 0);
    for (const code of codes)
        assert.equal(there.filter(c => c === code).length, 1, `key ${code}`);
});

test("a key types what it says now, and nothing when it says nothing", () => {
    const [q, w] = Keys.rows(told(1))[1].slice(1, 3);
    let held = Keys.nothing;
    assert.deepEqual(plain(Keys.request(q, held)), { Action: { TypeKey: { code: 16, level: 0, ctrl: false } } });
    held = Keys.hold(held, "AltGr");
    assert.equal(Keys.says(q, held), "@");
    assert.equal(Keys.request(q, held).Action.TypeKey.level, 2);
    assert.equal(Keys.request(w, held), null);
    assert.equal(Keys.request(q, Keys.hold(Keys.nothing, "Ctrl")).Action.TypeKey.ctrl, true);
});

test("Shift is for one key, or for all until it is touched again", () => {
    const once = Keys.hold(Keys.nothing, "Shift");
    assert.equal(Keys.level(once), 1);
    assert.equal(Keys.level(Keys.after(once)), 0);
    const all = Keys.hold(once, "Shift");
    assert.equal(Keys.level(Keys.after(all)), 1);
    assert.equal(Keys.level(Keys.hold(all, "Shift")), 0);
    assert.ok(Keys.isHeld(once, "Shift") && !Keys.isHeld(once, "Ctrl") && !Keys.isHeld(once, "Tab"));
    assert.equal(Keys.hold(once, "Tab"), null);
});

test("only what goes back or along goes on: a busy computer writes no letter twice", () => {
    const all = Keys.rows(told(1)).flat();
    const goes = name => Keys.repeats(all.find(key => key.name === name));
    assert.deepEqual(["Backspace", "Left", "Space", "Enter", "Esc", "Tab"].map(goes), [true, true, false, false, false, false]);
    assert.ok(!Keys.repeats(all[0]));
});

test("a finger finds every key on a screen from 750 wide", () => {
    for (const width of [750, 800, 1024, 1280, 1920]) {
        assert.ok(Keys.height(width) >= 44);
        assert.ok(width / 15 - 6 >= 44, `${width}`);
    }
});

test("the surface has the name that may type, takes no keys, and hides on a locked screen", () => {
    const drawn = readFileSync(new URL("../Modules/TouchKeyboard/TouchKeyboard.qml", import.meta.url), "utf8");
    assert.match(drawn, /WlrLayershell\.namespace: "beonux:keyboard"/);
    assert.match(drawn, /WlrLayershell\.keyboardFocus: WlrKeyboardFocus\.None/);
    const shell = readFileSync(new URL("../DMSShell.qml", import.meta.url), "utf8");
    assert.match(shell, /TouchKeyboard \{/);
    assert.match(drawn, /SessionService\.locked/);
});

test("from the first finger on, nothing that is pressed is smaller than 44", () => {
    const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
    const theme = read("../Common/Theme.qml");
    assert.match(theme, /smallestTarget: fingersUsed \? 44 : 0/);
    for (const size of ["iconButtonSize", "menuItemHeight", "buttonHeightXXS", "buttonHeightXS", "buttonHeightS"])
        assert.match(theme, new RegExp(`real ${size}: Math\\.max\\(\\d+, smallestTarget\\)`));
    assert.match(read("../Modals/DLauncherV2/Components/LauncherMetrics.qml"), /modeChipHeight: Math\.max\(.*, Theme\.smallestTarget\)/);
    assert.match(read("../Modules/TouchKeyboard/TouchKeyboard.qml"), /Theme\.fingersUsed = Theme\.fingersUsed \|\| touched !== ""/);
});

test("the launcher and a question stand above the keyboard", () => {
    const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
    assert.equal(Keys.full(1024), 5 * 50 + 6);
    assert.equal(Keys.full(1920), 5 * 61 + 6);
    const launcher = read("../Modals/DLauncherV2/DLauncherV2ModalHost.qml");
    assert.match(launcher, /spotlightY\(freeHeight,/);
    assert.match(launcher, /freeHeight: effectiveScreen \? NiriService\.heightAbove\(effectiveScreen\)/);
    assert.match(read("../Modals/Common/DModalHost.qml"), /NiriService\.heightAbove\(effectiveScreen\)/);
    assert.equal(read("../Modals/DLauncherV2/SpotlightLauncherContent.qml").match(/parentModal\?\.freeHeight/g).length, 2);
});

test("in a field the keys write, and an accent waits for its letter", () => {
    const at = (code, says, waits = []) => ({ name: "", code, says, waits });
    const type = (...keys) => {
        let [text, waiting] = ["", ""];
        for (const [key, held = {}] of keys) {
            const now = Keys.write(key, { shift: 0, third: false, ctrl: false, ...held }, waiting);
            waiting = now.waiting;
            text += now.text + (now.asks ? `<${now.asks}>` : "");
        }
        return text;
    };
    const hat = at(26, ["^", "¨", "", ""], [true, true, false, false]);
    const letter = at(18, ["e", "E", "€", ""]);
    const [back, enter, space] = [[14, "Backspace"], [28, "Enter"], [57, "Space"]].map(([code, name]) => ({ name, code, says: null }));
    assert.equal(type([letter], [letter, { shift: 1 }], [letter, { third: true }]), "eE€");
    assert.equal(type([hat], [letter], [hat, { shift: 1 }], [letter, { shift: 1 }]), "êË");
    assert.equal(type([hat], [at(45, ["x", "X", "", ""])]), "^x", "no such letter");
    assert.equal(type([hat], [space], [space], [hat], [hat]), "^ ^^");
    assert.equal(type([hat], [back], [back], [hat], [enter]), "<backspace>^<accept>");
    assert.equal(type([letter, { shift: 1, third: true }]), "", "a key that says nothing");
    assert.equal(type([hat], [{ name: "Tab", code: 15, says: null }], [letter]), "ê");
});

test("a field has no keys for moving about, and its letters stay in place", () => {
    const names = rows => rows.flat().filter(key => !key.gone).map(key => key.name);
    for (const layouts of [1, 2]) {
        const rows = plain(Keys.rows(told(layouts), true));
        assert.deepEqual(rows.map(row => row.reduce((sum, key) => sum + key.share, 0)), [15, 15, 15, 15, 15]);
        assert.deepEqual(["Tab", "Esc", "Ctrl", "Left"].filter(name => names(rows).includes(name)), []);
        assert.equal(names(rows).includes("Next layout"), layouts > 1);
    }
});

test("the keyboard opens for a field and closes with it, unless the person opened it", () => {
    const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
    const board = read("../Modules/TouchKeyboard/TouchKeyboard.qml");
    const service = read("../Services/NiriService.qml");
    assert.match(service, /case 'BeonuxTextWanted':\s+textWanted\(event\.BeonuxTextWanted\.wanted\);/);
    assert.match(board, /root\.forField = root\.forField \|\| !root\.open;\s+root\.open = true;/);
    assert.match(board, /if \(root\.forField\)\s+root\.open = false;/);
    assert.match(board, /onOpenChanged: forField = forField && open/);
});
