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

test("separate Dux apps keep their own names", () => {
    assert.equal(Beonux.label("Calendario Dux", "Dux Calendar"), "Calendario Dux");
});

test("no translated text about the shell shows its upstream name", () => {
    for (const locale of readdirSync(folder)) {
        for (const bucket of Object.values(JSON.parse(readFileSync(new URL(locale, folder), "utf8"))))
            for (const [term, text] of Object.entries(bucket))
                if (typeof text === "string" && /\bDMS\b/.test(term))
                    assert.doesNotMatch(Beonux.label(text, term), /\b(DMS|Dux|DankBar|DankDash)\b/, `${locale}: ${term}`);
    }
});

test("a title is set in the brand lettering only when that has every letter", () => {
    assert.equal(Beonux.tokens.typography.display, "Beonux Edition");
    for (const title of ["Welcome to Beonux", "Bienvenue à Beonux", "Un cœur à l’œuvre", "0.0.1"])
        assert.equal(Beonux.hasLettering(title), true, title);
    for (const title of ["Señal", "Größe", "Добро пожаловать", "欢迎使用 Beonux"])
        assert.equal(Beonux.hasLettering(title), false, title);
});
