// Nobody who sees a shared screen reads a password on it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the window manager says that the screen is shared, whatever the settings say", () => {
    const privacy = read("Services/PrivacyService.qml");
    assert.match(privacy, /seenByOthers: \(CompositorService\.isNiri && NiriService\.hasActiveCast\) \|\| screensharingActive/);
    assert.match(read("shell.qml"), /DC\.Host\.screenShared = Qt\.binding\(\(\) => PrivacyService\.seenByOthers\)/);
});

test("the lock screen has no eye while the screen is shared, and hides a word that was shown", () => {
    const widget = read("Modules/Lock/Widgets/LockAuthWidget.qml");
    assert.match(widget, /onWatchedChanged: if \(watched\)\s+showPassword = false/);
    assert.match(widget.split("id: revealButton")[1], /visible: !parent\.watched && /);
});

test("neither has any other field for a password", () => {
    const field = read("../overlay/shell.patch").split("+++ b/DCommon/Widgets/DTextField.qml")[1].split("\n--- a/")[0];
    assert.match(field, /\+ {4}readonly property bool watched: Host\.screenShared/);
    assert.match(field, /\+ {4}onWatchedChanged: if \(watched\)\n\+ {8}passwordVisible = false/);
    assert.match(field, /\+ +active: root\.showPasswordToggle && !root\.watched/);
});
