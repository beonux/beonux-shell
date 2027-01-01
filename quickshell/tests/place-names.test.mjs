import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const Place = loadScript(new URL("../Common/ClockPlace.js", import.meta.url));
const Zones = loadScript(new URL("../Common/TimezoneData.js", import.meta.url));
const french = JSON.parse(read("translations/poexports/fr.json"));
const rows = [...read("Common/PlaceNames.qml").matchAll(/^\s+"([^"]+)": I18n\.tr\("([^"]+)", "[^"]+"\),?$/gm)];
const names = Object.fromEntries(rows.map(([, place, term]) => [place, french[term]?.[term]]));
const table = ["FR\t+4852+00220\tEurope/Paris", "GB\t+513030-0000731\tEurope/London", "EG\t+3003+03115\tAfrica/Cairo", "BE\t+5050+00420\tEurope/Brussels"].join("\n");

test("every place with a name of its own has a French one", () => {
    assert.ok(rows.length > 100);
    for (const [, place, term] of rows) {
        assert.equal(term, place);
        assert.ok(names[place] && names[place] !== place, place);
    }
});

test("a French person reads the French name of a place", () => {
    assert.equal(Place.nameOf("Europe/London", names), "Londres, Europe");
    assert.equal(Place.nameOf("Africa/Cairo", names), "Le Caire, Afrique");
    assert.equal(Place.nameOf("America/Argentina/Buenos_Aires", names), "Buenos Aires, Argentine, Amérique");
    assert.equal(Place.cityOf("Europe/Moscow", names), "Moscou");
    assert.equal(Place.cityOf("Europe/Moscow"), "Moscow");
});

test("a place is found by either name", () => {
    assert.equal(Place.searchOf("Europe/London", names), "Londres, Europe London, Europe");
    assert.equal(Place.searchOf("Europe/Paris", names), "Paris, Europe");
    const found = text => Zones.zonesFor(text, names).map(entry => entry.id);
    assert.ok(found("londres").includes("Europe/London"));
    assert.ok(found("London").includes("Europe/London"));
    assert.ok(found("mexico city").includes("America/Mexico_City"));
    assert.ok(found("le caire").includes("Africa/Cairo"));
    assert.equal(found("").length, Zones.TIMEZONES.length);
});

test("places stand in the order of the names that are read", () => {
    const answer = "Europe/Paris\nEurope/London\nEurope/Brussels\nAfrica/Cairo\n";
    assert.deepEqual([...Place.placesIn(answer, table, names)], ["Europe/Brussels", "Africa/Cairo", "Europe/London", "Europe/Paris"]);
    const labels = Zones.zonesFor("", names).map(entry => entry.label);
    assert.deepEqual([...labels], [...labels].sort((a, b) => a.localeCompare(b)));
    assert.ok(labels.includes("Londres (Europe/London)"));
});
