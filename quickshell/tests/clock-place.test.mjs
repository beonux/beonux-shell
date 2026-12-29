import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Place = loadScript(new URL("../Common/ClockPlace.js", import.meta.url));
const table = ["# comment", "FR\t+4852+00220\tEurope/Paris", "US\t+404251-0740023\tAmerica/New_York\tEastern", "BR\t-2332-04637\tAmerica/Sao_Paulo", "XX\tnowhere\tEurope/Bad"].join("\n");

test("a zone reads as a city and its region", () => {
    assert.equal(Place.nameOf("Europe/London"), "London, Europe");
    assert.equal(Place.nameOf("America/Argentina/Buenos_Aires"), "Buenos Aires, Argentina, America");
    assert.equal(Place.cityOf("America/New_York"), "New York");
});

test("only places are offered, by the name of the city", () => {
    const answer = "Europe/Paris\nEST\nEtc/GMT+1\nUTC\nBrazil/Acre\nAmerica/Sao_Paulo\nAmerica/New_York\n";
    assert.deepEqual([...Place.placesIn(answer, table)], ["America/New_York", "Europe/Paris", "America/Sao_Paulo"]);
    assert.deepEqual([...Place.placesIn("", table)], []);
});

test("the place of a zone comes from the list of the system", () => {
    assert.equal(Place.pointOf("Europe/Paris", table), "48.8667,2.3333");
    assert.equal(Place.pointOf("America/New_York", table), "40.7142,-74.0064");
    assert.equal(Place.pointOf("America/Sao_Paulo", table), "-23.5333,-46.6167");
});

test("an unknown zone has no place", () => {
    assert.equal(Place.pointOf("Europe/Bad", table), "");
    assert.equal(Place.pointOf("Mars/Base", table), "");
});

test("world time is no choice", () => {
    assert.ok(Place.unset.includes("UTC"));
});

test("the weather follows the clock only from the city it starts with", () => {
    const session = readFileSync(new URL("../Common/SessionData.qml", import.meta.url), "utf8");
    assert.ok(session.includes(`property string weatherLocation: "${Place.firstWeather}"`));
});
