import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const { byName } = loadScript(new URL("../Common/AppOrder.js", import.meta.url));
const app = (name, id) => ({ name, id });

test("apps have one order, however they arrive", () => {
    const apps = [app("Terminal", "kitty"), app("bazaar", "b"), app("Files", "z"), app("Files", "a"), app(undefined, "n")];
    const wanted = ["n", "b", "a", "z", "kitty"];
    for (let turn = 0; turn < apps.length; turn++) {
        apps.push(apps.shift());
        assert.deepEqual(Array.from(byName(apps), a => a.id), wanted);
        assert.deepEqual(Array.from(byName(apps.slice().reverse()), a => a.id), wanted);
    }
});

test("the search service takes its apps in that order", () => {
    const service = readFileSync(new URL("../Services/AppSearchService.qml", import.meta.url), "utf8");
    assert.match(service, /applications = AppOrder\.byName\(DesktopEntries\.applications\.values\);/);
});
