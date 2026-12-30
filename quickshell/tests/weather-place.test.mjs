import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { loadScript } from "./qml-script.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const body = (source, name) => source.match(new RegExp(`^    function ${name}\\([^)]*\\)[^{]*\\{\\n[\\s\\S]*?^    \\}`, "m"))[0].replace("(): var", "()");
const TABLE = "FR\t+4852+00220\tEurope/Paris\n";

function weather(zone) {
    const did = [];
    const clock = vm.createContext({ zone, ClockPlace: loadScript(new URL("../Common/ClockPlace.js", import.meta.url)), table: { text: () => TABLE } });
    vm.runInContext(body(read("Services/ClockPlaceService.qml"), "here"), clock);
    const state = vm.createContext({
        ClockPlaceService: clock, setLocation: (...place) => did.push(place), fetchWeather: (...point) => did.push(point), handleWeatherFailure: () => did.push("none")
    });
    vm.runInContext(`${body(read("Services/WeatherService.qml"), "findLocationByClock")}\nfindLocationByClock();`, state);
    return did;
}

test("the weather finds its place by the time zone", () => {
    assert.deepEqual(weather("Europe/Paris"), [[48.8667, 2.3333, "Paris", ""], [48.8667, 2.3333]]);
    assert.deepEqual(weather(""), ["none"]);
    assert.deepEqual(weather("Etc/GMT+1"), ["none"]);
});

test("no service of the shell asks for an address without encryption", () => {
    const services = readdirSync(new URL("../Services", import.meta.url)).filter(name => name.endsWith(".qml"));
    for (const name of services)
        assert.doesNotMatch(read(`Services/${name}`), /"http:\/\/(?!localhost|127\.)\w/, name);
});
