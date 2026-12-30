// A text file from another program opens in a window of the notepad, and a file that cannot be written says so.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a file from another program opens in a window, and only by its whole path", () => {
    const [, body] = read("DMSShellIPC.qml").match(/function editFile\(path: string\): string \{([\s\S]*?)\n        \}/);
    const opened = [];
    const edit = path => new Function("path", "PopoutService", body)(path, { openNotepadPopoutWithFile: file => opened.push(file) });
    assert.equal(edit("/home/me/list.txt"), "NOTEPAD_EDIT_FILE_SUCCESS");
    assert.equal(edit("list.txt"), "NOTEPAD_EDIT_FILE_FAILED");
    assert.equal(edit(""), "NOTEPAD_EDIT_FILE_FAILED");
    assert.deepEqual(opened, ["/home/me/list.txt"]);
});

test("a text that could not be saved is not lost in silence", () => {
    const [, body] = read("Modules/Notepad/Notepad.qml").match(/onSaveFailed: error => \{([\s\S]*?)\n        \}/);
    const said = [];
    const texts = { tr: text => ({ arg: name => text.replace("%1", name), toString: () => text }) };
    new Function("ToastService", "I18n", "saveFileView", "textEditor", "pendingSaveContent", body)({ showError: (what, why) => said.push(`${what}. ${why}`) }, texts, { path: "/etc/hosts" }, {}, "");
    assert.deepEqual(said, ['"hosts" was not saved. Your text is still here. Try another name or folder.']);
});
