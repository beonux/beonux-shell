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

test("the list of keys says each sentence in the language of the person", () => {
    const source = readFileSync(new URL("../Modals/KeybindsContent.qml", import.meta.url), "utf8");
    const body = source.match(/function bindLabel\(bind\) \{\n([\s\S]*?)\n    \}\n/)[1];
    const french = JSON.parse(readFileSync(new URL("../translations/poexports/fr.json", import.meta.url), "utf8"));
    const I18n = { tr: (text, context) => french[context]?.[text] ?? text };
    const label = desc => new Function("bind", "ShortcutSign", "I18n", body)({ desc, action: "x" }, Sign, I18n);
    String.prototype.arg ??= function (value) { return this.replace("%1", value); };
    assert.equal(label("Close the window"), "Fermer la fenêtre");
    assert.equal(label("Go to workspace 3"), "Aller à l’espace de travail 3");
    assert.equal(label("Brighter keyboard light"), "Éclairer davantage le clavier");
    assert.equal(label("My own key"), "My own key", "what a person wrote stays");
    assert.equal(french.Execute.Execute, "Ouvrir");
});

test("no key is drawn as a sign that our letters do not have", () => {
    const source = readFileSync(new URL("../Common/KeyUtils.js", import.meta.url), "utf8");
    assert.deepEqual([...source].filter(sign => sign.codePointAt(0) >= 0xE000), []);
    const Keys = loadScript(new URL("../Common/KeyUtils.js", import.meta.url));
    const shown = key => Keys.formatKeyTokens(key, "Super", "Mod", "windows")[0];
    assert.equal(shown("XF86AudioMute"), "Mute");
    assert.equal(shown("XF86AudioRaiseVolume"), "Volume +");
    assert.equal(shown("XF86MonBrightnessDown"), "Screen -");
    const key = JSON.parse(readFileSync(new URL("../translations/poexports/fr.json", import.meta.url), "utf8"))["name on a key"];
    for (const name of ["XF86AudioMute", "XF86AudioPlay", "XF86AudioNext", "XF86AudioPrev", "XF86MonBrightnessUp", "XF86KbdBrightnessDown"])
        assert.ok(key[shown(name)], name);
});

test("two sentences that begin alike can be told apart in the list of keys", () => {
    const source = readFileSync(new URL("../Modals/KeybindsContent.qml", import.meta.url), "utf8");
    assert.match(source, /id: sentence[\s\S]{0,500}wrapMode: Text\.WordWrap\s+maximumLineCount: 2/);
    assert.match(source, /implicitHeight: Math\.max\([^\n]*sentence\.implicitHeight/);
});
