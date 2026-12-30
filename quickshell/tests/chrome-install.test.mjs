import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Chrome = loadScript(new URL("../Common/ChromeInstall.js", import.meta.url));

// Runs the script with a pretend flatpak that fails at the given command.
function run(failing, freeKb = 9000000) {
    const folder = mkdtempSync(join(tmpdir(), "chrome-"));
    const calls = join(folder, "calls");
    writeFileSync(join(folder, "flatpak"), `#!/bin/sh\necho "$@" >> "${calls}"\ncase " ${failing} " in *" $1 "*) exit 1 ;; esac\n`);
    chmodSync(join(folder, "flatpak"), 0o755);
    writeFileSync(join(folder, "df"), `#!/bin/sh\nprintf 'Filesystem 1024-blocks Used Available\\n/dev/x 1 1 ${freeKb}\\n'\n`);
    chmodSync(join(folder, "df"), 0o755);
    const { status } = spawnSync("/bin/sh", ["-c", Chrome.script], { env: { HOME: folder, PATH: `${folder}:/usr/bin:/bin` } });
    const said = readFileSync(calls, "utf8").trim().split("\n");
    rmSync(folder, { recursive: true });
    return { state: Chrome.stateAfter(status), said };
}

test("Chrome is installed from Flathub for one person, without a question", () => {
    const { state, said } = run("info");
    assert.equal(state, "ready");
    assert.equal(said.at(-1), "install --user -y --noninteractive flathub com.google.Chrome");
});

test("nothing is downloaded when Chrome is there", () => {
    assert.deepEqual(run(""), { state: "ready", said: ["info com.google.Chrome"] });
});

test("without a network it says so, and other faults are not blamed on the network", () => {
    assert.equal(run("info remote-add").state, "offline");
    assert.equal(run("info remote-info").state, "offline");
    assert.equal(run("info install").state, "failed");
});

test("nothing is downloaded when the disk has no room for it", () => {
    assert.deepEqual(run("info", 2499999), { state: "full", said: ["info com.google.Chrome"] });
    assert.equal(run("info", 2500000).state, "ready");
});
