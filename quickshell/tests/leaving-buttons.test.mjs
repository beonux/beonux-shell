import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const files = folder => readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".qml"))
    .map(entry => join(entry.parentPath, entry.name))
    // The old settings window is not part of Beonux.
    .filter(file => !file.includes("/Modules/Settings/"));

test("a button that leaves without a change has a line and no colour", () => {
    let seen = 0;
    for (const file of [...files("Modals"), ...files("Modules")]) {
        const text = readFileSync(file, "utf8");
        for (const [button] of text.matchAll(/^( *)DButton \{\n[\s\S]*?^\1\}/gm)) {
            if (!/^ *text: (I18n\.tr\("Cancel"|root\.cancelButtonText)/m.test(button))
                continue;
            seen += 1;
            assert.match(button, /variant: "tonal"/, `${file}\n${button}`);
            assert.doesNotMatch(button, /backgroundColor|textColor/, `${file}\n${button}`);
        }
    }
    assert.ok(seen >= 10, `only ${seen} buttons were found`);
});
