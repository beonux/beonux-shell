// Return in an empty password field sends nothing: five empty answers would lock the account.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the lock screen sends only what was typed", () => {
    const widget = read("Modules/Lock/Widgets/LockAuthWidget.qml");
    assert.equal(widget.match(/pam\.submitTyped\(\)/g)?.length, 2);
    assert.doesNotMatch(widget, /pam\.submitPassword\(\)/);
});

test("the administrator window sends only what was typed", () => {
    const content = read("Modals/PolkitAuthContent.qml");
    const submit = content.slice(content.indexOf("function submitAuth()"), content.indexOf("function cancelAuth()"));
    const guard = submit.indexOf('if (passwordInput === "")');
    assert.ok(guard > 0 && guard < submit.indexOf("_commitSubmit()"));
});
