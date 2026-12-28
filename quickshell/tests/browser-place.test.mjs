import assert from "node:assert/strict";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Browser = loadScript(new URL("../Common/BrowserPlace.js", import.meta.url));
const Dock = loadScript(new URL("../Common/settings/DockConfig.js", import.meta.url));

const shipped = "[Default Applications]\ntext/html=x.desktop;\nx-scheme-handler/https=com.google.Chrome.desktop;google-chrome.desktop;\n";
const files = { id: "org.gnome.Nautilus", categories: ["GNOME"] };
const firefox = { id: "org.mozilla.firefox", categories: ["Network", "WebBrowser"] };
const chrome = { id: "com.google.Chrome", categories: ["Network", "WebBrowser"] };
const own = { id: Browser.place, categories: ["Network", "WebBrowser"] };

test("a system without a browser has none", () => {
    assert.equal(Browser.browser([undefined, shipped], [files, own]), "");
});

test("the browser that a person chose comes first, then ours, then any", () => {
    const choice = "[Added Associations]\nx-scheme-handler/https=wrong.desktop\n[Default Applications]\nx-scheme-handler/https=org.mozilla.firefox.desktop\n";
    assert.equal(Browser.browser([choice, shipped], [files, chrome, firefox]), "org.mozilla.firefox");
    assert.equal(Browser.browser(["", shipped], [files, chrome, firefox]), "com.google.Chrome");
    assert.equal(Browser.browser([choice, shipped], [files, chrome]), "com.google.Chrome");
    assert.equal(Browser.browser(["", ""], [files, own, firefox]), "org.mozilla.firefox");
});

test("the launcher stands after the files, whichever browser is there", () => {
    const widgets = Dock.create("dock", "Dock").widgets;
    // The browser's own name in the order would be lost with the change to another one, so apps that stay hold it.
    const order = ["pin:org.gnome.Nautilus", "dock_launcher", "pin:kitty", "pin:org.beonux.Settings"];
    for (const browser of [Browser.place, chrome.id]) {
        const pins = ["pin:org.gnome.Nautilus", "pin:" + browser, "pin:kitty", "pin:org.beonux.Settings"];
        assert.deepEqual([...Dock.unitList(widgets, pins, order)].slice(0, 5), [pins[0], "dock_launcher", ...pins.slice(1)]);
    }
});
