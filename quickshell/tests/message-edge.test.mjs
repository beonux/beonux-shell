import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

// Seen on 29 December 2026: a message over the open notepad had its colour, and nobody saw where it ended.
test("a message has an edge also when edges around panels are off", () => {
    const popup = read("Modules/Notifications/Popup/NotificationPopup.qml");
    assert.match(popup, /border\.width: win\.connectedFrameMode \? 0 : BlurService\.standaloneBorderWidth\n/);
    assert.match(popup, /border\.color: win\.connectedFrameMode \? [^:]+ : BlurService\.standaloneBorderColor\n/);
    const width = read("Services/BlurService.qml").match(/standaloneBorderWidth: (.+)\n/)[1];
    const edge = (borderWidth, layerOutlineWidth) => new Function("borderWidth", "Theme", `return ${width}`)(borderWidth, { layerOutlineWidth });
    assert.equal(edge(0, 1), 1);
    assert.equal(edge(2, 1), 2);
});
