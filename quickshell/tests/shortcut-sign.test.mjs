import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Sign = loadScript(new URL("../Modules/OSD/ShortcutSign.js", import.meta.url));
const words = (keys, title = "") => ({ ...Sign.words(keys, title) });

test("the same shortcut soon after shows nothing new, another one does", () => {
    const before = { keys: "Super+C", at: 1000 };
    assert.equal(Sign.isNew(null, "Super+C", 0), true);
    assert.equal(Sign.isNew(before, "Super+C", 2999), false);
    assert.equal(Sign.isNew(before, "Super+C", 3000), true);
    assert.equal(Sign.isNew(before, "Super+V", 1001), true);
});

test("it says what a shortcut does, and nothing when it does not know", () => {
    assert.deepEqual(words("Super+C"), { text: "Copy", number: "" });
    assert.deepEqual(words("Super+C", "Clock"), { text: "Clock", number: "" });
    assert.deepEqual(words("Super+Alt+3", "Go to workspace 3"), { text: "Go to workspace %1", number: "3" });
    for (const keys of ["Super+K", "Super+Shift+C", "Super+Alt+C", "Super+period"])
        assert.deepEqual(words(keys), { text: "", number: "" }, keys);
});

test("every word has a French one", () => {
    const french = JSON.parse(readFileSync(new URL("../translations/poexports/fr.json", import.meta.url), "utf8")).shortcut;
    for (const word of Object.values(Sign.IN_APPS))
        assert.ok(french[word], word);
});

test("it is as wide as its keys, the gaps between them and its words", () => {
    assert.equal(Sign.width([57, 38, 25], 4, 0), 128);
    assert.equal(Sign.width([57, 38, 25], 4, 120), 248);
    assert.equal(Sign.width([], 4, 0), 0);
});
