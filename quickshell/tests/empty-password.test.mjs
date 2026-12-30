// Return in an empty password field sends nothing: five empty answers would lock the account.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the lock screen sends only what was typed", () => {
    const widget = read("Modules/Lock/Widgets/LockAuthWidget.qml");
    assert.equal(widget.match(/pam\.submitTyped\(\)/g)?.length, 1);
    assert.doesNotMatch(widget, /pam\.submitPassword\(\)/);
});

test("a typed password never waits for a security key that it can stand in for", () => {
    const widget = read("Modules/Lock/Widgets/LockAuthWidget.qml");
    const send = widget.slice(widget.indexOf("function sendPassword()"), widget.indexOf("function securityKeyShortcutMatches"));
    assert.match(widget, /canLeaveKey: .*u2fPendingMode === "or"/, "a second step stays needed");
    assert.match(send, /if \(canLeaveKey && passwordBuffer\.length > 0\)\s+pam\.cancelU2fPending\(\);\s+if \(!pam\.u2fPending\)\s+pam\.submitTyped\(\);/);
    assert.equal(widget.match(/root\.sendPassword\(\)/g)?.length, 2, "Return and the button");
    assert.match(widget, /if \(leavesKey\)\s+root\.pam\.cancelU2fPending\(\);/, "a finger has a way out");
});

test("a security key that was added counts at the next lock", () => {
    const watcher = read("Common/settings/Processes.qml").split("id: u2fKeysWatcher")[1].split("}")[0];
    assert.match(watcher, /onFileChanged: reload\(\)/);
});

test("the administrator window sends only what was typed", () => {
    const content = read("Modals/PolkitAuthContent.qml");
    const submit = content.slice(content.indexOf("function submitAuth()"), content.indexOf("function cancelAuth()"));
    const guard = submit.indexOf('if (passwordInput === "")');
    assert.ok(guard > 0 && guard < submit.indexOf("_commitSubmit()"));
});
