import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Drives = loadScript(new URL("../Services/Drives.js", import.meta.url));
const Beonux = loadScript(new URL("../Common/Beonux.js", import.meta.url));
const folder = new URL("../translations/poexports/", import.meta.url);

test("a translation that shortens DMS to Dux still says Beonux", () => {
    assert.equal(Beonux.label("Dux Ayarları", "DMS Settings"), "Beonux Ayarları");
    assert.equal(Beonux.label("Dux %1 已可用", "DMS %1 available"), "Beonux %1 已可用");
});

test("English without a translation is British, and code in it is left alone", () => {
    assert.equal(Beonux.label("Color Picker", "Color Picker"), "Colour Picker");
    assert.equal(Beonux.label("Centered gray colors", "Centered gray colors"), "Centred grey colours");
    assert.equal(Beonux.label("<font color=red>", "<font color=red>"), "<font color=red>");
    assert.equal(Beonux.label("Selector de color", "Color Picker"), "Selector de color");
});

test("our settings app is called System Settings, and translations keep their own word", () => {
    assert.equal(Beonux.label("Settings", "Settings", "settings window title"), "System Settings");
    assert.equal(Beonux.label("Settings", "Settings"), "Settings");
    assert.equal(Beonux.label("Einstellungen", "Settings", "settings window title"), "Einstellungen");
});

test("our settings app has one name in French too, where the launcher groups its pages", () => {
    const french = JSON.parse(readFileSync(new URL("fr.json", folder), "utf8"));
    assert.equal(french["settings window title"].Settings, french["System Settings"]["System Settings"]);
});

test("separate Dux apps keep their own names", () => {
    assert.equal(Beonux.label("Calendario Dux", "Dux Calendar"), "Calendario Dux");
});

test("no translated text about the shell shows its upstream name", () => {
    for (const locale of readdirSync(folder).filter(name => name.endsWith(".json"))) {
        for (const bucket of Object.values(JSON.parse(readFileSync(new URL(locale, folder), "utf8"))))
            for (const [term, text] of Object.entries(bucket))
                if (typeof text === "string" && /\bDMS\b/.test(term))
                    assert.doesNotMatch(Beonux.label(text, term), /\b(DMS|Dux|DankBar|DankDash)\b/, `${locale}: ${term}`);
    }
});

test("large titles are set in Beonux Display, which has every letter of the text font", () => {
    assert.equal(Beonux.tokens.typography.display, "Beonux Display");
});

test("the system monitor names what runs here, and a system that is always full is no fault", () => {
    const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
    assert.doesNotMatch(read("Modules/ProcessList/SystemView.qml"), /[(\[]"DMS[ "]/);
    assert.match(read("Services/CompositorService.qml"), /displayName: \{[^}]*case "niri":\s+return "makiniri";/);
    const disks = read("Modules/ProcessList/DisksView.qml");
    const color = (fstype, usedRatio) => {
        const alwaysFull = Drives.alwaysFull({ fstype });
        return new Function("mountRow", "Theme", `return ${disks.match(/color: (mountRow\.alwaysFull.+)/)[1]}`)({ alwaysFull, usedRatio }, { primary: "calm", error: "red", warning: "yellow" });
    };
    assert.match(disks, /bool alwaysFull: Drives\.alwaysFull\(mount\)/);
    assert.equal(Drives.alwaysFull(null), false);
    for (const [name, found] of [["Details/DiskUsageDetail", /iconColor: \{\s+if \(Drives\.alwaysFull\(modelData\)\)\s+return contentColor/], ["Widgets/DiskUsageTile", /ringColor: \{\s+if \(Drives\.alwaysFull\(root\.selectedMount\)\)\s+return Theme\.primary/]])
        assert.match(read(`Modules/ControlCenter/${name}.qml`), found, name);
    assert.equal(color("erofs", 1), "calm");
    assert.equal(color("btrfs", 1), "red");
    assert.equal(color("btrfs", 0.9), "yellow");
});
