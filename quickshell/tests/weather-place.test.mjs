import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const plain = path => read(path).replace(/^\.(import|pragma).*$/gm, "");
const Options = new Function(`${plain("Modules/DDash/utils/options.js")}; return { value };`)();
const resolve = new Function("Options", "GridLayout", `${plain("Modules/DDash/utils/widgets.js")}; return resolve;`)(Options, { dimension: (value, min, max, def) => value ?? def });
const toggle = (key, text, def) => ({ key, type: "toggle", def });
const option = read("Modules/DDash/WeatherTab.qml").match(/DashRegistry\.(toggle\("city",[^\]]*\))\]/)[1];
const city = new Function("toggle", "I18n", `return ${option};`)(toggle, { tr: text => text });
const shown = new Function("widgetOptions", `return ${read("Modules/DDash/WeatherTab.qml").match(/showCity: (.*)/)[1]};`);
const place = new Function("weather", `return ${read("Modules/DDash/Weather/WeatherHero.qml").match(/cityText: (.*)/)[1]};`);

test("the weather page names its place until someone turns that off", () => {
    const definitions = [{ id: "conditions", options: [city] }];
    assert.equal(shown(resolve(definitions, undefined)[0]), true);
    assert.equal(shown(resolve(definitions, [{ id: "conditions", city: false }])[0]), false);
});

test("a place without a known country is its name alone", () => {
    const country = read("Services/WeatherService.qml").match(/country: (root\.location\?\.country.*),/)[1];
    const root = { location: { city: "London", country: "" } };
    const known = new Function("root", "I18n", `return ${country};`)(root, { tr: text => text });
    assert.equal(place({ city: "London", country: known }), "London");
});

test("a degree of a scale stands apart from its number, and stays on its line", () => {
    const temperature = (name, celsius, short) => {
        const [, args, body] = read("Services/WeatherService.qml").match(new RegExp(`function ${name}\\(([^)]*)\\) \\{\n([\\s\\S]*?)\n    \\}\n`));
        const values = name === "currentTempText" ? [short] : [celsius, null, true, short];
        return new Function("SettingsData", "weather", `return (${args}) => { ${body} }`)({ useFahrenheit: false }, { available: true, temp: celsius })(...values);
    };
    for (const name of ["formatTempPair", "currentTempText"]) {
        assert.equal(temperature(name, 7, false), "7\u00a0°C");
        assert.equal(temperature(name, 7, true), "7°", "a degree alone stays close");
    }
});

test("what a temperature feels like has no scale of its own in French", () => {
    const french = JSON.parse(read("translations/poexports/fr.json"));
    assert.equal(french["Feels Like %1°"]["Feels Like %1°"], "Ressenti %1°", "a person may read Fahrenheit");
});
