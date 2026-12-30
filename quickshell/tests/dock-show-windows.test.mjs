import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const menu = read("Modules/Dock/DockContextMenu.qml");
const entry = menu.slice(0, menu.indexOf('I18n.tr("Show All Windows")'));

function value(property, root, windowId) {
    const found = entry.slice(entry.lastIndexOf("DMenuItem {")).match(new RegExp(`${property}: (.*)`));
    return vm.runInNewContext(found[1], { root, windowId });
}

const app = (type, ...toplevels) => ({
    appData: { type, windowCount: toplevels.length, allWindows: toplevels.map(toplevel => ({ toplevel })) }
});

test("the window manager hears whose windows it shows", () => {
    const service = read("Services/NiriService.qml");
    const [, args, body] = service.match(/^    function showAppWindows\(([^)]*)\) \{([\s\S]*?)^    \}/m);
    const sent = vm.runInNewContext(`(function (send, ${args}) {${body}})`)(request => request, 7);
    assert.equal(JSON.stringify(sent), '{"Action":{"ShowAppWindows":{"id":7}}}');
});

test("an app with two windows offers to show them all", () => {
    const two = app("grouped", null, { niriWindowId: 7 });
    assert.equal(value("windowId", two), 7);
    assert.equal(value("visible", two, 7), true);
});

test("one window alone or none has nothing more to show", () => {
    assert.equal(value("visible", app("grouped", { niriWindowId: 7 }), 7), false);
    assert.equal(value("visible", app("grouped", {}, {}), undefined), false);
    assert.equal(value("visible", { appData: null }, undefined), false);
    assert.equal(value("windowId", { appData: null }), undefined);
});
