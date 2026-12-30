import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const { strength } = loadScript(new URL("../Common/LockVeil.js", import.meta.url));
const { tokens } = loadScript(new URL("../Common/Beonux.js", import.meta.url));
const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const ours = ["/usr/share/beonux/wallpapers/beonux-dark.png"];

const rgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);
const linear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = colour => 0.2126 * linear(colour[0]) + 0.7152 * linear(colour[1]) + 0.0722 * linear(colour[2]);
function contrast(a, b) {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
}
const under = (picture, veil, alpha) => rgb(picture).map((v, at) => v * (1 - alpha) + rgb(veil)[at] * alpha);

test("text on the lock screen meets AAA over any picture, in both modes", () => {
    const modes = [
        { light: true, veil: tokens.light.surface_page, ink: tokens.light.text_primary, accent: tokens.light.accent },
        { light: false, veil: "#000000", ink: "#FFFFFF", accent: tokens.dark.accent }
    ];
    for (const { light, veil, ink, accent } of modes) {
        for (const picture of ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#808080"]) {
            const ground = under(picture, veil, strength(light, ["/home/a/photo.jpg"], 0));
            assert.ok(contrast(rgb(ink), ground) >= 7, `ink, light ${light}, ${picture}`);
            assert.ok(contrast(rgb(accent), ground) >= 4.5, `clock, light ${light}, ${picture}`);
        }
    }
});

test("our own dark picture keeps the strength that was chosen, and a stronger one always counts", () => {
    assert.equal(strength(false, ours, 0.4), 0.4);
    assert.equal(strength(true, ours, 0.4), 0.809);
    assert.equal(strength(false, [], 0.4), 0.809, "no picture known: be safe");
    assert.equal(strength(false, [...ours, "/home/a/photo.jpg"], 0.4), 0.809);
    assert.equal(strength(true, ours, 0.9), 0.9);
    for (const photo of ["balloon", "peak", "peacock", "gold"])
        assert.equal(strength(false, [`/usr/share/beonux/wallpapers/${photo}-dark.jpg`], 0.4), 0.809, photo);
});

test("the theme and the lock screen use these colours", () => {
    const theme = read("../Common/Theme.qml");
    assert.match(theme, /lockScreenContentColor: isLightMode \? surfaceText : "#ffffff"/);
    assert.match(theme, /lockScreenScrimColor: isLightMode \? background : screenOffColor/);
    for (const file of ["Modules/Lock/LockScreenBackground.qml", "Modules/Lock/LockScrollSampler.qml", "Modules/Lock/LockStatusRow.qml", "Services/LockPlacementService.qml", "Modules/Settings/LockScreenMinimap.qml"])
        assert.doesNotMatch(read(`../${file}`), /Theme\.screenOffColor/, file);
    const auth = read("../Modules/Lock/Widgets/LockAuthWidget.qml");
    const block = auth.slice(auth.indexOf("id: authFeedbackText"));
    assert.match(block, /^\s+color: root\.plainColor$/m, "small text takes the ink, not a fainter colour");
    assert.match(auth, /color: root\.contained \? Theme\.surfaceText : root\.plainColor/);
});

test("the small lock stands on the tile of Beonux, whatever is typed", () => {
    const auth = read("../Modules/Lock/Widgets/LockAuthWidget.qml");
    assert.match(auth, /id: morphContainer\s+anchors\.fill: parent\s+visible: root\.morph\s+radius: width \* 0\.236/);
    assert.doesNotMatch(auth, /DMaterialShape|morphShapes/);
});
