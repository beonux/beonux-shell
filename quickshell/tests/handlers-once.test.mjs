import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

// The engine refuses a whole file when one object has the same handler twice.
const twice = text => {
    const open = [];
    const found = [];
    text.split("\n").forEach((line, at) => {
        const depth = line.length - line.trimStart().length;
        if (!line.trim())
            return;
        while (open.length && open.at(-1).depth > depth)
            open.pop();
        if (!open.length || open.at(-1).depth < depth)
            open.push({ depth, seen: new Set() });
        const name = line.match(/^\s*(on[A-Z]\w*):/)?.[1];
        if (name && open.at(-1).seen.has(name))
            found.push(`${at + 1}: ${name}`);
        if (name)
            open.at(-1).seen.add(name);
    });
    return found;
};

test("a handler that is there twice is found, and one in another object is not", () => {
    assert.deepEqual(twice("Item {\n    onAChanged: x\n    onAChanged: y\n}"), ["3: onAChanged"]);
    assert.deepEqual(twice("Item {\n    A {\n        onAChanged: x\n    }\n    B {\n        onAChanged: y\n    }\n}"), []);
});

test("no object of the shell has a handler twice", () => {
    const root = fileURLToPath(new URL("..", import.meta.url));
    const files = globSync("**/*.qml", { cwd: root });
    assert.ok(files.length > 100);
    assert.deepEqual(files.flatMap(file => twice(readFileSync(`${root}/${file}`, "utf8")).map(at => `${file}:${at}`)), []);
});
