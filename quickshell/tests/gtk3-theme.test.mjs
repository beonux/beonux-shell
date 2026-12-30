import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const service = readFileSync(new URL("../Services/PortalService.qml", import.meta.url), "utf8");
const GSettings = loadScript(new URL("../Common/GSettings.js", import.meta.url));

// A gsettings that keeps its one value in a file.
function after(theme, isLight) {
    const folder = mkdtempSync(join(tmpdir(), "gtk3-"));
    try {
        const store = join(folder, "value");
        writeFileSync(store, `'${theme}'\n`);
        const tool = join(folder, "gsettings");
        writeFileSync(tool, `#!/bin/sh\ncase "$1" in get) cat '${store}' ;; set) printf '%s\\n' "$4" > '${store}' ;; esac\n`);
        chmodSync(tool, 0o755);
        const context = vm.createContext({ GSettings });
        vm.runInContext(service.match(/^    function gtk3ThemeScript\(isLightMode\) \{\n[\s\S]*?^    \}/m)[0], context);
        execFileSync("sh", ["-c", context.gtk3ThemeScript(isLight)], { env: { PATH: `${folder}:/usr/bin:/bin`, GSETTINGS_BACKEND: "file" } });
        return readFileSync(store, "utf8").trim().replaceAll("'", "");
    } finally {
        rmSync(folder, { recursive: true });
    }
}

test("GTK 3 apps go light and dark with the desktop", () => {
    assert.equal(after("Beonux-dark", true), "Beonux");
    assert.equal(after("Beonux", false), "Beonux-dark");
    assert.match(service, /function setSystemColorScheme[\s\S]{0,500}gtk3ThemeScript\(isLightMode\)/);
});

test("a theme that a person chose stays", () => {
    assert.equal(after("HighContrast", true), "HighContrast");
    assert.equal(after("adw-gtk3", false), "adw-gtk3");
});
