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

test("the chips at the foot have as much room below them as beside them", () => {
    assert.match(metrics, /real footerHeight: modeChipHeight \+ Theme\.spacingM \* 2\n/);
    assert.match(readFileSync(new URL("../Modals/DLauncherV2/LauncherContent.qml", import.meta.url), "utf8"), /id: modeChips\s+anchors\.left: parent\.left\s+anchors\.leftMargin: Theme\.spacingM\s/);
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
    const high = new Function("Theme", `return ${metrics.match(/real rowHeight: (.+)/)[1]}`);
    for (const fontScale of [0.85, 1, 1.15, 1.3, 1.5, 2])
        assert.ok((high({ fontScale }) - 37 * fontScale) / 2 >= 8, `${fontScale}: ${high({ fontScale })}`);
    assert.equal(high({ fontScale: 1 }), 55);
});

test("a hint at the lower edge goes before it lies on a button", () => {
    const content = read("LauncherContent.qml");
    const row = content.slice(content.indexOf("id: hintsRow"));
    const [nav, actions] = [...row.matchAll(/visible: (.*hintsRow\.room)/g)].map(found => found[1]);
    const shown = (rule, own, hasActions, room) => new Function("implicitWidth", "actionPanel", "actionsHint", "hintsRow",
        `return ${rule}`)(own, { hasActions }, { implicitWidth: 100 }, { room, spacing: 13 });
    assert.match(row, /room: footerBar\.width - modeChips\.width/);
    // Both fit, then only the one that fewer people know, then none.
    assert.deepEqual([shown(nav, 80, true, 200), shown(actions, 100, true, 200)], [true, true]);
    assert.deepEqual([shown(nav, 80, true, 190), shown(actions, 100, true, 190)], [false, true]);
    assert.deepEqual([shown(nav, 80, false, 90), shown(actions, 100, false, 200)], [true, false]);
    assert.equal(shown(actions, 100, true, 90), false);
});
