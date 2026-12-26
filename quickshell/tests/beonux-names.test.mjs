import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Beonux = loadScript(new URL("../Common/Beonux.js", import.meta.url));
const folder = new URL("../translations/poexports/", import.meta.url);

test("a translation that shortens DMS to Dux still says beonux", () => {
    assert.equal(Beonux.label("Dux Ayarları", "DMS Settings"), "beonux Ayarları");
    assert.equal(Beonux.label("Dux %1 已可用", "DMS %1 available"), "beonux %1 已可用");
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
