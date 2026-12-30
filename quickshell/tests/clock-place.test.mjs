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

test("the city at a place comes from the list of the system", () => {
    assert.equal(Place.cityAt(48.8667, 2.3333, table), "Paris");
    assert.equal(Place.cityAt(48.87, 2.334, table), "Paris");
    assert.equal(Place.cityAt(48.7, 2.1, table), "");
    assert.equal(Place.cityAt(0, 0, table), "");
});

test("no service is asked where this computer is, also after another program changed the time zone", () => {
    const weather = readFileSync(new URL("../Services/WeatherService.qml", import.meta.url), "utf8");
    const start = weather.indexOf("function findLocationOfCoordinates(lat, lon) {");
    const body = weather.slice(weather.indexOf("{", start) + 1, weather.indexOf("\n    }", start));
    const asked = (place, useAutoLocation) => {
        const calls = [];
        const run = new Function("root", "ClockPlaceService", "SettingsData", "I18n", "setLocation", "fetchWeather", "resolveCityName", "lat", "lon", body);
        const names = { cityAt: (latitude, longitude) => Place.cityAt(latitude, longitude, table) };
        run({ location: null }, names, { useAutoLocation }, { tr: text => text }, (lat, lon, city) => calls.push(city), () => calls.push("weather"), () => calls.push("internet"), ...place);
        return calls;
    };
    assert.deepEqual(asked([48.8667, 2.3333], true), ["Paris", "weather"]);
    assert.deepEqual(asked([48.7, 2.1], true), ["Local Weather", "weather"]);
    assert.deepEqual(asked([48.7, 2.1], false), ["Local Weather", "weather", "internet"]);
});
