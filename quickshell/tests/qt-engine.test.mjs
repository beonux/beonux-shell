// The JavaScript engine of Qt is older than Node's. What it lacks fails only on a running desktop, so it is found here.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
// Asked of Qt 6.12: none of these is there.
const missing = /\bObject\.(fromEntries|groupBy|hasOwn)\b|\.(flatMap|flat|findLast|findLastIndex|toSorted|toReversed|toSpliced|replaceAll|matchAll|trimStart|trimEnd)\(|\.at\(-|\bPromise\.(any|allSettled)\b|\b(structuredClone|globalThis)\b|\bIntl\./;
const code = text => text.replace(/^\s*\/\/.*$/gm, "");

test("no file of the shell uses what the engine of Qt lacks", () => {
    const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(name => /\.(qml|js)$/.test(name) && !/^(tests|DCommon)\//.test(name));
    assert.ok(files.length > 1000);
    const found = files.flatMap(name => {
        const match = code(readFileSync(new URL(name, root), "utf8")).match(missing);
        return match ? [`${name}: ${match[0]}`] : [];
    });
    assert.deepEqual(found, []);
});

test("the check sees such a line", () => {
    for (const line of ["JSON.stringify(Object.fromEntries(kept))", "list.at(-1)", "text.replaceAll(a, b)"])
        assert.match(code(line), missing);
    assert.doesNotMatch(code("    // Qt has no Object.fromEntries.\n p.at(f.start, 1)"), missing);
});
