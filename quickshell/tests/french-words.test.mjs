// The words the owner chose for French on 2 January 2027: "app" and "écran".
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const words = JSON.parse(readFileSync(new URL("../translations/poexports/fr.json", import.meta.url), "utf8"));
const texts = Object.entries(words).flatMap(([english, places]) => Object.values(places).map(french => [english, french]));

test("french calls a program an app", () => {
    // "Application" is also the act of applying something, and stays there.
    const wrong = texts.filter(([english, french]) => /\bappli(cation)?s?\b/i.test(french) && !/\bappl(y|ying)\b/i.test(english));
    assert.deepEqual(wrong, []);
});

test("french calls a display an écran", () => {
    // The system monitor is a program, and the desktop widgets show it.
    const program = /^(System Monitor|Clocks, monitors)/;
    const wrong = texts.filter(([english, french]) => /\bmoniteurs?\b/i.test(french) && !program.test(english));
    assert.deepEqual(wrong, []);
});
