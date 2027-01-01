// Every app has the same width and height, also one that brings its own picture.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const pattern = read("Common/Paths.qml").match(/function needsPlate[\s\S]*?return \/(.*)\/\.test\(url\);/)[1];
const needsPlate = url => new RegExp(pattern).test(url);

test("only the picture of an app from elsewhere stands on a tile", () => {
    for (const url of ["file:///var/lib/flatpak/exports/share/icons/hicolor/256x256/apps/com.google.Chrome.png", "file:///usr/share/pixmaps/old.png",
        "file:///home/ada/.local/share/icons/hicolor/scalable/apps/a.svg", "file:///usr/share/icons/Adwaita/apps/scalable/a.svg"])
        assert.equal(needsPlate(url), true, url);
    for (const url of ["file:///usr/share/icons/beonux/scalable/apps/beonux-clock.svg", "file:///usr/share/icons/beonux-dark/scalable/apps/nvim.svg",
        "file:///usr/share/icons/hicolor/scalable/mimetypes/text.svg", "file:///home/ada/Pictures/apps/me.png", "image://icon/firefox", ""])
        assert.equal(needsPlate(url), false, url);
});

test("the tile is as in the apps of the image, and every list of apps has it", () => {
    assert.match(read("Widgets/AppPlate.qml"), /0\.618034 \* 108 \/ 128/);
    assert.match(read("Widgets/AppFolderIcon.qml"), /Math\.min\(width, height\) \* 108 \/ 128/, "a folder is as large as an app");
    assert.match(read("Widgets/AppIconRenderer.qml"), /iconInset: plate\.inset[\s\S]*AppPlate \{[\s\S]*icon: root\.iconPath/);
    assert.match(read("Widgets/AppIcon.qml"), /AppPlate \{[\s\S]*anchors\.margins: plate\.inset/);
    assert.match(read("Widgets/AppFolderMemberIcon.qml"), /AppPlate \{[\s\S]*anchors\.margins: plate\.inset/);
    assert.match(read("Modules/Dock/DockAppButton.qml"), /AppPlate \{[\s\S]*actualIconSize \* plate\.share/);
});

test("no list draws an app past the tile", () => {
    // The bare name is the one of the library, which has no tile. These two place the tile themselves, and the settings of
    // the shell are not the ones that people use.
    const own = ["Widgets/AppIcon.qml", "Modules/Dock/DockAppButton.qml"];
    const files = ["Modals", "Modules", "Widgets"].flatMap(folder => readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true })
        .filter(name => name.endsWith(".qml")).map(name => `${folder}/${name}`));
    const bare = files.filter(name => /(^|[^.\w])AppIconRenderer \{/m.test(read(name)));
    assert.deepEqual(bare.filter(name => !own.includes(name) && !name.startsWith("Modules/Settings/")), []);
});

test("the dock comes when every app has its picture, and no later than after five seconds", () => {
    const dock = read("Modules/Dock/DockBody.qml");
    assert.match(dock, /readonly property bool iconsKnown: IconThemeService\.ready \|\| iconsLate\n/);
    assert.match(dock, /property bool reveal: \{[^}]*!iconsKnown \|\|/);
    assert.match(dock, /Timer \{\s+interval: 5000\s+running: !IconThemeService\.ready\s+onTriggered: dock\.iconsLate = true\s+\}/);
});

test("a screen that is plugged in later brings a new list of screens", () => {
    assert.match(read("Services/NiriService.qml"), /target: Quickshell\s+enabled: CompositorService\.isNiri\s+function onScreensChanged\(\) \{\s+root\.fetchOutputs\(\);/);
});
