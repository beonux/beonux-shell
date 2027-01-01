import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const shown = readdirSync(root, { recursive: true }).filter(name => name.endsWith(".qml") && !/^(?:tests|PLUGINS|dms-plugins)/.test(name));

/// The first part of a call, from its bracket to the comma or the end: the headline that a person reads.
function headline(source, start) {
    let depth = 0;
    for (let i = start; i < source.length; i++) {
        if (source[i] === '"')
            i = source.indexOf('"', i + 1);
        else if ("([{".includes(source[i]))
            depth++;
        else if (")]}".includes(source[i]) && depth-- === 0 || source[i] === "," && depth === 0)
            return source.slice(start, i);
    }
    return "";
}

test("a headline says what happened in plain words, and a program speaks only below it", () => {
    const raw = /^error$|\.arg\((?:JSON\.stringify\()?(?:response\.error|e(?:rror)?\.message|error|exitCode|incomingVpnError)\b/;
    const found = [];
    for (const name of shown) {
        const source = readFileSync(new URL(name, root), "utf8");
        for (const call of source.matchAll(/ToastService\.showError\(/g)) {
            const said = headline(source, call.index + call[0].length);
            if (raw.test(said))
                found.push(`${name}: ${said}`);
        }
    }
    // An add-on from a stranger has no words of ours.
    assert.deepEqual(found.filter(place => !place.startsWith("Services/PluginService.qml")), []);
});
