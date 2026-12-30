// What sends the name of a song to somebody starts switched off: a person turns it on.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const cards = read("Modules/DDash/DashRegistry.qml");
const defaults = read("Common/MediaOptions.qml").match(/readonly property var defaults: \(\{([^}]*)\}\)/)[1];

// toggle("name", I18n.tr(…), MediaOptions.defaults.name, I18n.tr("Sends …"))
const senders = [...cards.matchAll(/toggle\("(\w+)", (?:(?!toggle\().)*?MediaOptions\.defaults\.\1, I18n\.tr\("Sends /g)].map(found => found[1]);

test("a switch that says it sends something starts switched off", () => {
    assert.deepEqual(senders, ["animatedArt", "lyrics"]);
    assert.equal(cards.match(/I18n\.tr\("Sends /g).length, senders.length, "one of them was not found");
    for (const name of senders)
        assert.match(defaults, new RegExp(`\\b${name}: false\\b`), `${name} sends names before anybody switched it on`);
});
