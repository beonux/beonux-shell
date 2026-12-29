import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const patch = readFileSync(new URL("../../overlay/shell.patch", import.meta.url), "utf8");
const rule = patch.match(/^\+ *readonly property bool showsSymbol: (.+)$/m)[1];
const showsSymbol = new Function("fallbackIcon", "imageSource", "activeImage", "Image", `return ${rule};`);
const Image = { Null: 0, Ready: 1, Loading: 2, Error: 3 };
const shows = (icon, source, status) => showsSymbol(icon, source, { status }, Image);

test("a person without a picture gets our symbol", () => {
    assert.equal(shows("material:person", "", Image.Null), true);
});

test("a picture that is named but cannot be read gives our symbol, not a person", () => {
    assert.equal(shows("material:person", "file:///home/beonux/.face", Image.Error), true);
});

test("a picture that is there, or on its way, is shown", () => {
    assert.equal(shows("material:person", "file:///a.png", Image.Ready), false);
    assert.equal(shows("material:person", "file:///a.png", Image.Loading), false);
});

test("our symbol stands for people only", () => {
    assert.equal(shows("material:notifications", "", Image.Null), false);
});
