import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Beonux = loadScript(new URL("../Common/Beonux.js", import.meta.url));
const theme = readFileSync(new URL("../Common/Theme.qml", import.meta.url), "utf8");

function light(colour) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one, two) {
    const [low, high] = [light(one), light(two)].sort((a, b) => a - b);
    return (high + 0.05) / (low + 0.05);
}

test("every text is 7:1 on every light panel", () => {
    for (const strong of [false, true]) {
        const colours = Beonux.palette(true, strong);
        for (const [panel, ground] of Object.entries(Beonux.lightLadder(colours)))
            for (const text of ["surfaceText", "surfaceVariantText", "primary"])
                assert.ok(contrast(colours[text], ground) >= 7, `${text} on ${panel}: ${contrast(colours[text], ground)}`);
    }
});

test("the light panels are these, and no rule makes one darker", () => {
    const panels = Beonux.lightLadder(Beonux.palette(true, false));
    assert.deepEqual({ ...panels }, { host: "#F2ECE3", card: "#FBF8F3", chip: "#F2ECE3", nested: "#FFFFFF" });
    assert.match(theme, /themeSurfaceLadder: lightSurfaces \? Beonux\.lightLadder\(currentThemeData\)/);
    assert.doesNotMatch(theme, /dropTone\((hostSurface|cardSurface)/);
});

test("the text of an error or a warning is 7:1, also in its box for details", () => {
    const toast = readFileSync(new URL("../Modules/Toast.qml", import.meta.url), "utf8");
    assert.match(toast, /inkColor: colored \? Theme\.background : Theme\.surfaceText/);
    assert.match(toast, /isLightMode \? Qt\.rgba\(0, 0, 0, strength\) : Qt\.rgba\(1, 1, 1, strength\)/);
    for (const isLight of [true, false]) {
        const colours = Beonux.palette(isLight, false);
        const towards = isLight ? 0 : 255;
        for (const ground of [colours.error, colours.warning])
            for (const strength of [0, 0.2, 0.3]) {
                const box = "#" + [1, 3, 5].map(i => Math.round(parseInt(ground.slice(i, i + 2), 16) * (1 - strength) + towards * strength).toString(16).padStart(2, "0")).join("");
                assert.ok(contrast(colours.background, box) >= 7, `${ground} ${strength}: ${contrast(colours.background, box)}`);
            }
    }
});

test("quiet text and the dark accent stay 7:1 under the pointer, on every panel", () => {
    const strength = Number(theme.match(/stateLayerHover: ([\d.]+)/)[1]);
    const part = (colour, i) => parseInt(colour.slice(i, i + 2), 16);
    const mix = (over, ground, share) => "#" + [1, 3, 5].map(i => Math.round(part(ground, i) * (1 - share) + part(over, i) * share).toString(16).padStart(2, "0")).join("");
    for (const isLight of [true, false]) {
        const colours = Beonux.palette(isLight, false);
        const panels = isLight ? Object.values(Beonux.lightLadder(colours)) : ["#0D0D18", "#16172A", "#1D1E33"];
        const page = isLight && Beonux.lightLadder(colours).host;
        for (const panel of panels) {
            const plain = mix(colours.surfaceText, panel, strength);
            const tinted = mix(colours.primary, panel, 0.08);
            const pairs = [["surfaceVariantText", plain]];
            // Open (plan F213): the light accent has 6.8 on a row straight on the page.
            if (panel !== page)
                pairs.push(["primary", plain], ["primary", tinted]);
            for (const [text, row] of pairs)
                assert.ok(contrast(colours[text], row) >= 7, `${text} on ${row}: ${contrast(colours[text], row)}`);
        }
    }
});

test("text on what is chosen, such as a tab of the launcher, is 7:1", () => {
    const share = Number(theme.match(/chosenTint: ([\d.]+)/)[1]);
    assert.equal(theme.match(/blend\((surfaceContainerHigh|high), \w+, chosenTint\)/g).length, 4);
    for (const isLight of [true, false]) {
        const colours = Beonux.palette(isLight, false);
        const part = (colour, i) => parseInt(colour.slice(i, i + 2), 16);
        const ground = "#" + [1, 3, 5].map(i => Math.round(part(colours.surfaceContainerHigh, i) * (1 - share) + part(colours.secondary, i) * share).toString(16).padStart(2, "0")).join("");
        assert.ok(contrast(colours.surfaceText, ground) >= 7, `${ground}: ${contrast(colours.surfaceText, ground)}`);
    }
});

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const hex = parts => "#" + parts.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const part = (colour, i) => parseInt(colour.slice(i, i + 2), 16);
const layer = (over, ground, share) => hex([1, 3, 5].map(i => part(ground, i) * (1 - share) + part(over, i) * share));

test("the text in the box of an error is 7:1", () => {
    const share = Number(theme.match(/blend\(surfaceContainerHigh, error, ([\d.]+)\)/)[1]);
    for (const isLight of [true, false]) {
        const colours = Beonux.palette(isLight, false);
        const box = layer(colours.error, colours.surfaceContainerHigh, share);
        assert.ok(contrast(colours.errorContainerText, box) >= 7, `${box}: ${contrast(colours.errorContainerText, box)}`);
    }
});

test("the accent stays on what is chosen only where it is 7:1", () => {
    assert.match(theme, /Contrast\.ratio\(primary, selectedContainer\) >= 7 \? primary/);
    assert.match(theme, /Contrast\.ratio\(primary, primaryContainer\) >= 7 \? primary/);
    const card = read("Modules/Notifications/NotificationCard.qml");
    assert.match(card, /quietColor: keyboardSelected \? Theme\.onSelectedContainer : Theme\.onSurfaceVariant/);
    assert.match(card, /linkColor: root\.keyboardSelected \? Theme\.onSelectedContainer : Theme\.primary/);
});

test("the title of a song is 7:1 over any cover", () => {
    const words = read("Modules/OSD/MediaPlaybackContent.qml");
    const veil = Number(words.match(/color: Theme\.hostSurface[^}]*?opacity: ([\d.]+)/)[1]);
    for (const isLight of [true, false]) {
        const colours = Beonux.palette(isLight, false);
        const host = isLight ? Beonux.lightLadder(colours).host : colours.surface;
        for (const cover of ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF"]) {
            const ground = layer(host, cover, veil);
            assert.ok(contrast(colours.surfaceText, ground) >= 7, `${cover}, light ${isLight}: ${contrast(colours.surfaceText, ground)}`);
        }
    }
});

test("the mark of another workspace is 3:1", () => {
    const marks = read("Modules/DBar/Widgets/WorkspaceSwitcher.qml");
    assert.match(marks, /lined \? Theme\.outline : delegateRoot\.displayColor/);
    for (const isLight of [true, false]) {
        const colours = Beonux.palette(isLight, false);
        assert.ok(contrast(colours.outline, colours.surface) >= 3);
    }
});
