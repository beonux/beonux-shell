// Every way to the settings leads to a page of the System Settings app.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const pages = {};
vm.runInNewContext(readFileSync(new URL("Common/SettingsPages.js", root), "utf8").replace(".pragma library", ""), pages);
// The pages of the app. It refuses a name that is not one of them.
const real = "wifi bluetooth network power general accessibility appearance bar launcher dock displays wallpaper notifications sound focus screen-time lock privacy users keyboard mouse printers ai plugins windows".split(" ");

const files = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter(name => /\.(qml|js)$/.test(name) && !/^(tests|PLUGINS|DCommon)\/|(Modules|Modals)\/Settings\//.test(name));
const read = name => readFileSync(new URL(name, root), "utf8");

test("a page of the app keeps its name", () => {
    for (const page of real)
        assert.equal(pages.pageFor(page), page);
});

test("every name the shell uses leads to a page that is there", () => {
    const named = files.flatMap(name => [...read(name).matchAll(/(?:openSettingsWithTab\(|settingsTab: )"([^"]+)"/g)].map(match => match[1]));
    assert.ok(named.length > 25);
    for (const name of named)
        assert.ok(real.includes(pages.pageFor(name)), name);
    const wanted = { weather: "bar", battery: "power", network_vpn: "network", network_wifi: "wifi", user_accounts: "users", updater_changelog: "general", dock_widgets: "dock", audio: "sound", profiles: "general", "": "general" };
    for (const [name, page] of Object.entries(wanted))
        assert.equal(pages.pageFor(name), page, name);
});

test("nothing opens the settings window of upstream any more", () => {
    const left = files.filter(name => !/SettingsSearchService|SettingsTabs/.test(name) && /settingsModal|SettingsSearchService|SettingsTabs\b/.test(read(name)));
    assert.deepEqual(left, []);
});

test("a setting that was found opens at its place", () => {
    const place = found => Array.from(pages.placeOf(found));
    assert.deepEqual(place("general:Language"), ["general", "Language"]);
    assert.deepEqual(place("general:"), ["general"]);
    assert.deepEqual(place("general"), ["general"]);
    assert.match(read("Services/AppSearchService.qml"), /SystemSettings\.openFound\(/);
});

test("the launcher finds what the app offers, the best first", () => {
    const all = [
        { title: "Displays", about: "Size, sharpness and arrangement", words: "screen", page: "displays" },
        { title: "Night light", about: "Warmer colours", words: "blue eyes screen", page: "displays" },
        { title: "Resolution", about: "How sharp the night sky looks", words: "pixels", page: "displays" }
    ];
    const names = query => Array.from(pages.search(all, query), item => item.title);
    assert.deepEqual(names("night"), ["Night light", "Resolution"]);
    assert.deepEqual(names("blue li"), ["Night light"]);
    assert.deepEqual(names("shadow"), []);
    const french = [{ title: "Réseau", about: "Câble et VPN", words: "connexion", page: "network" }];
    for (const typed of ["reseau", "Réseau", "cable"])
        assert.equal(pages.search(french, typed).length, 1, typed);
    const network = [{ title: "Rejoindre un réseau masqué", about: "", words: "", page: "wifi" }, ...french];
    assert.equal(pages.search(network, "reseau")[0].title, "Réseau");
    assert.deepEqual(names("  "), []);
    // Qt reads \p{L} as something else and then finds nothing. Node would not notice.
    assert.doesNotMatch(read("Common/SettingsPages.js").replace(/\/\/.*/g, ""), /\\p\{/);
});

test("the menu of the desktop calls System Settings by its name", () => {
    const menu = readFileSync(new URL("../Modules/DesktopContextMenu.qml", import.meta.url), "utf8");
    assert.match(menu, /I18n\.tr\("System Settings"\)/);
    const french = JSON.parse(readFileSync(new URL("../translations/poexports/fr.json", import.meta.url), "utf8"));
    assert.equal(french["System Settings"]["System Settings"], "Paramètres système");
});

test("what the app says when it fails to start reaches the log", () => {
    const service = read("Services/SystemSettings.qml");
    const started = [];
    const body = service.match(/function start\(place: var\) \{([\s\S]*?)\n    \}/);
    assert.ok(body, "one function starts the app");
    vm.runInNewContext(`(place => {${body[1]}})`, { app: "beonux-system-settings", Quickshell: { execDetached: context => started.push(context) } })(["wifi"]);
    assert.deepEqual(Array.from(started[0].command), ["beonux-system-settings", "wifi"]);
    assert.equal(started[0].unbindStdout, false);
    assert.equal(service.match(/execDetached/g).length, 1);
});
