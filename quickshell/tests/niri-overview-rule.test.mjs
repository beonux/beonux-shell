import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Services/NiriService.qml", import.meta.url), "utf8");
const found = source.match(/^    function ensureOverviewRule\(\) \{\n[\s\S]*?^    \}/m);
assert.ok(found, "ensureOverviewRule not found in NiriService.qml");

const RULE = "layer-rule {\n    focus-on-type-in-overview true\n}\n";
const COMMENTED = "layer-rule {\n    // focus-on-type-in-overview true\n}\n";

function rewrites(supported, rules) {
    const home = mkdtempSync(join(tmpdir(), "overview-rule-"));
    try {
        const calls = join(home, "calls");
        const dmsBin = join(home, "dms");
        writeFileSync(dmsBin, `#!/bin/sh\necho "$@" >> "${calls}"\n`, { mode: 0o755 });
        mkdirSync(join(home, "niri/dms"), { recursive: true });
        writeFileSync(join(home, "niri/dms/windowrules.kdl"), rules);
        const scope = vm.createContext({
            DMSService: { capabilities: ["niri"] },
            supports: () => supported,
            Proc: { dmsBin, runCommand: (id, command) => execFileSync(command[0], command.slice(1), { env: { ...process.env, XDG_CONFIG_HOME: home } }) }
        });
        vm.runInContext(found[0] + "\nensureOverviewRule();", scope);
        return existsSync(calls);
    } finally {
        rmSync(home, { recursive: true });
    }
}

test("the overview rule is added for a niri that knows it and removed for one that does not", () => {
    assert.equal(rewrites(true, ""), true);
    assert.equal(rewrites(true, RULE), false);
    assert.equal(rewrites(false, RULE), true);
    assert.equal(rewrites(false, ""), false);
});

test("a commented rule does not count", () => {
    assert.equal(rewrites(true, COMMENTED), true);
    assert.equal(rewrites(false, COMMENTED), false);
});
