// French sets a space before the percent sign, and no line may break there.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");

test("the percent sign follows the language", () => {
    const common = read("Common/I18n.qml");
    const sign = new Function("_lang", `return ${common.match(/property string percent: (.*)/)[1]}`);
    assert.equal(sign("fr"), "\u00a0%");
    assert.equal(sign("en"), "%");
    const [, body] = common.match(/function withPercent\(text\) \{([\s\S]*?)\n    \}/);
    const turned = text => new Function("text", "percent", body)(text, sign("fr"));
    assert.equal(turned("50%"), "50\u00a0%");
    assert.equal(turned(null), null);
});

test("no panel of the desktop sets a percent sign of its own after a number", () => {
    const own = /(\+ |unit: )"%"|\}%[^"]*`/;
    // The large number of the battery has its sign beside it, smaller and with room of its own.
    const files = readdirSync(new URL("Modules", root), { recursive: true }).filter(path => path.endsWith(".qml") && !path.startsWith("Settings/"));
    assert.ok(files.length > 100);
    for (const path of files)
        assert.doesNotMatch(read(`Modules/${path}`), own, path);
});

test("a break closes the panel that was open", () => {
    assert.match(read("Modules/Wellbeing/BreakOverlay.qml"), /Component\.onCompleted: \{[^}]*PopoutManager\.closeAllPopouts\(\);/);
});
