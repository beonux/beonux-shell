import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const { TRIAL } = loadScript(new URL("../Services/PrivateLookups.js", import.meta.url));

// The trial with programs that answer as a network would. `timeout` runs what it is given.
function said(on, names, reached) {
    const dir = mkdtempSync(join(tmpdir(), "lookups-"));
    const program = (name, body) => {
        writeFileSync(join(dir, name), `#!/bin/sh\n${body}\n`);
        chmodSync(join(dir, name), 0o755);
    };
    program("timeout", 'shift; exec "$@"');
    program("resolvectl", `exit ${names ? 0 : 1}`);
    program("bash", `exit ${reached ? 0 : 1}`);
    if (on)
        writeFileSync(join(dir, "on"), "");
    const file = "/etc/systemd/resolved.conf.d/20-beonux-private.conf";
    assert.ok(TRIAL.includes(file));
    try {
        return execFileSync("/bin/sh", ["-c", `${TRIAL.replace(file, join(dir, "on"))}\ntrue`], { env: { PATH: `${dir}:/usr/bin:/bin` }, encoding: "utf8" }).trim();
    } finally {
        rmSync(dir, { recursive: true });
    }
}

test("only a network that blocks private lookups is called one", () => {
    assert.equal(said(true, false, true), "blocked");
    assert.equal(said(false, false, true), "", "they are off");
    assert.equal(said(true, true, true), "", "names are found");
    assert.equal(said(true, false, false), "", "the line is down");
});

test("the shell watches the network", () => {
    assert.match(readFileSync(new URL("../DMSShell.qml", import.meta.url), "utf8"), /\n {4}PrivateLookups \{\}\n/);
});
