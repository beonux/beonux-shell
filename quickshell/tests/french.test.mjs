import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8");
const table = name => Object.entries(JSON.parse(read(name))).flatMap(([, texts]) => Object.keys(texts).filter(text => texts[text]));
const french = new Set([...table("translations/poexports/fr.json"), ...table("DCommon/translations/poexports/fr.json")]);

// Beonux shows nothing of these: its settings are an app of their own, and it has neither Umbriel nor a page for a firewall.
const unseen = /^(tests|PLUGINS|DCommon\/Settings)\/|(Modules|Modals)\/Settings\/|(SettingsTabs|FirewallService|UmbrielService)\.qml$/;
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(name => /\.(qml|js)$/.test(name) && !unseen.test(name));

const literal = /"((?:[^"\\]|\\.)*)"/g;
function texts(source) {
    return [...source.matchAll(/I18n\.(tr|trContext|ntr)\(\s*((?:"(?:[^"\\]|\\.)*"\s*,?\s*)+)/g)].map(([, call, words]) => {
        const found = [...words.matchAll(literal)].map(match => JSON.parse(`"${match[1].replaceAll("\\'", "'")}"`));
        // The first word of trContext is the context; its text may be known only when it runs.
        return call === "trContext" ? found[1] : found[0];
    }).filter(text => text !== undefined);
}

test("every text of the shell has a French one", () => {
    const all = files.flatMap(name => texts(read(name)));
    assert.ok(all.length > 1000, String(all.length));
    assert.deepEqual([...new Set(all.filter(text => !french.has(text)))], []);
});

test("the French file has only texts below their context", () => {
    const wrong = Object.entries(JSON.parse(read("translations/poexports/fr.json")))
        .filter(([, below]) => typeof below !== "object" || !Object.values(below).every(text => typeof text === "string"));
    assert.deepEqual(wrong, []);
});

test("the names of the keys for fingers are French, for a screen reader", () => {
    const names = new Set([...read("Common/TouchKeyboard.js").matchAll(/named\("([^"]+)"/g)].map(match => match[1]));
    const keys = JSON.parse(read("translations/poexports/fr.json")).key;
    assert.equal(names.size, 14);
    assert.deepEqual([...names].filter(name => !keys[name]), []);
    assert.equal(keys.Tab, "Tab", "not the tab of a browser");
});
