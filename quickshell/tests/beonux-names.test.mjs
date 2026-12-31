import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Beonux = loadScript(new URL("../Common/Beonux.js", import.meta.url));
const folder = new URL("../translations/poexports/", import.meta.url);

test("a translation that shortens DMS to Dux still says Beonux", () => {
    assert.equal(Beonux.label("Dux Ayarları", "DMS Settings"), "Beonux Ayarları");
    assert.equal(Beonux.label("Dux %1 已可用", "DMS %1 available"), "Beonux %1 已可用");
});

test("English without a translation is British, and code in it is left alone", () => {
    assert.equal(Beonux.label("Color Picker", "Color Picker"), "Colour Picker");
    assert.equal(Beonux.label("Centered gray colors", "Centered gray colors"), "Centred grey colours");
    assert.equal(Beonux.label("<font color=red>", "<font color=red>"), "<font color=red>");
    assert.equal(Beonux.label("Selector de color", "Color Picker"), "Selector de color");
});

test("our settings app is called System Settings, and translations keep their own word", () => {
    assert.equal(Beonux.label("Settings", "Settings", "settings window title"), "System Settings");
    assert.equal(Beonux.label("Settings", "Settings"), "Settings");
    assert.equal(Beonux.label("Einstellungen", "Settings", "settings window title"), "Einstellungen");
});

test("our settings app has one name in French too, where the launcher groups its pages", () => {
    const french = JSON.parse(readFileSync(new URL("fr.json", folder), "utf8"));
    assert.equal(french["settings window title"].Settings, french["System Settings"]["System Settings"]);
});

test("separate Dux apps keep their own names", () => {
    assert.equal(Beonux.label("Calendario Dux", "Dux Calendar"), "Calendario Dux");
});

test("no translated text about the shell shows its upstream name", () => {
    for (const locale of readdirSync(folder).filter(name => name.endsWith(".json"))) {
        for (const bucket of Object.values(JSON.parse(readFileSync(new URL(locale, folder), "utf8"))))
            for (const [term, text] of Object.entries(bucket))
                if (typeof text === "string" && /\bDMS\b/.test(term))
                    assert.doesNotMatch(Beonux.label(text, term), /\b(DMS|Dux|DankBar|DankDash)\b/, `${locale}: ${term}`);
    }
});

test("large titles are set in Beonux Display, which has every letter of the text font", () => {
    assert.equal(Beonux.tokens.typography.display, "Beonux Display");
});
