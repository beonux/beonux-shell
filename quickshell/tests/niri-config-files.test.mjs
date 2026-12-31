import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Services/NiriService.qml", import.meta.url), "utf8");
const method = name => source.match(new RegExp(`^    function ${name}\\([^)]*\\) \\{\\n[\\s\\S]*?^    \\}`, "m"))[0];

// Runs the command that a function hands over, with a program that writes the file as dms does.
function written(call, names) {
    const folder = mkdtempSync(join(tmpdir(), "beonux-config-"));
    const program = join(folder, "dms");
    writeFileSync(program, '#!/bin/sh\n[ "$1" = niri-write-config ] && mkdir -p "$(dirname "$2")" && cat > "$2"\n');
    chmodSync(program, 0o755);
    const commands = [];
    const scope = vm.createContext({
        CompositorService: { isNiri: true },
        Paths: { strip: path => path },
        Proc: { dmsBin: program, runCommand: (_name, command) => commands.push(command) },
        StandardPaths: { ConfigLocation: 0, writableLocation: () => folder },
        Theme: { ceramic: { window_ring: "#111111", window_shadow: "#222222", surface_page: "#333333" } },
        privateRules: { content: "layer-rule { }" },
        reportConfigWrite: () => {},
        writeColorProcess: { running: false, colorContent: "" }
    });
    vm.runInContext(`${[...names, "replaceFileCommand"].map(method).join("\n")}\n${call}();`, scope);
    const command = commands[0] ?? scope.writeColorProcess.command;
    const run = spawnSync(command[0], Array.from(command).slice(1).map(String), { encoding: "utf8" });
    const read = file => readFileSync(join(folder, "niri/dms", file), "utf8");
    try {
        assert.equal(run.status, 0, run.stdout + run.stderr);
        return read(call === "writePrivateRules" ? "private.kdl" : "colors.kdl");
    } finally {
        rmSync(folder, { recursive: true });
    }
}

test("the rules for a shared screen arrive in their file", () => {
    assert.equal(written("writePrivateRules", ["writePrivateRules"]), "layer-rule { }\n");
});

test("the colours of windows arrive in their file", () => {
    assert.match(written("generateNiriColorConfig", ["generateNiriColorConfig"]), /active-color "#111111"/);
});

test("no caller wraps the command that writes a file in a second one", () => {
    const calls = source.split("\n").filter(line => line.includes("replaceFileCommand(") && !line.includes("function "));
    assert.ok(calls.length >= 8);
    for (const line of calls)
        assert.doesNotMatch(line, /\[[^\]]*replaceFileCommand/, line.trim());
});
