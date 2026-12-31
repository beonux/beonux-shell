// The launcher shows whole rows only, and nothing shows through under a section heading.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = name => readFileSync(new URL(`../Modals/DLauncherV2/${name}`, import.meta.url), "utf8");
const metrics = read("Components/LauncherMetrics.qml");
const list = read("ResultsList.qml");
const spotlight = read("SpotlightLauncherContent.qml");

// Work out sizeHeight with plain numbers in place of the theme.
function height(size, footer) {
    const body = name => {
        const start = metrics.indexOf(`function ${name}(`);
        const open = metrics.indexOf("{", start);
        let depth = 0, end = open;
        do {
            depth += { "{": 1, "}": -1 }[metrics[end]] ?? 0;
            end++;
        } while (depth);
        return metrics.slice(open, end);
    };
    const numbers = { Theme: { spacingM: 13 }, chromeHeight: 60, footerHeight: 34, sectionBand: 32, rowHeight: 55, rowGap: 2, fadeLength: 21 };
    return new Function(...Object.keys(numbers), "size", "edgeInset", "footer", `
        const sizeRows = size => ${body("sizeRows")};
        ${body("sizeHeight").slice(1, -1)}`)(...Object.values(numbers), size, 0, footer);
}

test("every launcher size holds whole rows", () => {
    for (const [size, rows] of [["micro", 6], ["compact", 8], ["medium", 10], ["large", 13]])
        for (const footer of [true, false])
            assert.equal(height(size, footer) - 60 - (footer ? 34 : 13) - 32, rows * 57, `${size}, footer ${footer}`);
});

test("no list height leaves room for a part of a row", () => {
    for (const [name, source] of [["metrics", metrics], ["list", list], ["spotlight", spotlight]])
        assert.doesNotMatch(source, /fadeLength/, name);
});

test("rows end below the sticky heading and are not drawn behind it", () => {
    assert.match(list, /anchors\.topMargin: stickyHeader\.visible \? LauncherMetrics\.sectionBand : 0\s+anchors\.bottomMargin:[^\n]+\s+clip: true/);
    assert.doesNotMatch(list, /DEdgeFade/);
});

test("two lines of text leave room above and below them in a row", () => {
    const high = Number(metrics.match(/rowHeight: (\d+)/)[1]);
    assert.ok((high - 37) / 2 >= 8, `${high}`);
});
