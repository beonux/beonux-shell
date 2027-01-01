// A text file from another program opens in a window of the notepad, and a file that cannot be written says so.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a file from another program opens in a window, and only by its whole path", () => {
    const [, body] = read("DMSShellIPC.qml").match(/function editFile\(path: string\): string \{([\s\S]*?)\n        \}/);
    const opened = [];
    const edit = path => new Function("path", "PopoutService", "open", body)(path, { openNotepadPopoutWithFile: file => opened.push(file) }, () => "opened without a file");
    assert.equal(edit("/home/me/list.txt"), "NOTEPAD_EDIT_FILE_SUCCESS");
    assert.equal(edit("list.txt"), "NOTEPAD_EDIT_FILE_FAILED");
    assert.equal(edit(""), "opened without a file");
    assert.deepEqual(opened, ["/home/me/list.txt"]);
});

test("a text that could not be saved is not lost in silence", () => {
    const [, body] = read("Modules/Notepad/Notepad.qml").match(/onSaveFailed: error => \{([\s\S]*?)\n        \}/);
    const said = [];
    const texts = { tr: text => ({ arg: name => text.replace("%1", name), toString: () => text }) };
    new Function("ToastService", "I18n", "saveFileView", "textEditor", "pendingSaveContent", body)({ showError: (what, why) => said.push(`${what}. ${why}`) }, texts, { path: "/etc/hosts" }, {}, "");
    assert.deepEqual(said, ['"hosts" was not saved. Your text is still here. Try another name or folder.']);
});

// The functions of a QML file as JavaScript, with what they use given from outside.
const functionsOf = (path, names, world) => {
    const text = read(path);
    const bodies = names.map(name => text.match(new RegExp(`    (function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n    \\})`))[1]);
    return new Function("world", `with (world) { ${bodies.join("\n")}\nreturn { ${names.join(", ")} }; }`)(world);
};

const storage = (disk, tabs) => {
    const world = { tabs, sessionBuffers: {}, sessionBufferRevision: 0, _savedDrafts: "", writes: 0, log: { warn: () => {} } };
    world.draftsFile = { text: () => disk.text, setText: text => { disk.text = text; world.writes++; } };
    return Object.assign(world, functionsOf("Services/NotepadStorageService.qml", ["setSessionBuffer", "clearSessionBuffer", "sessionBuffer", "saveDrafts", "restoreDrafts"], world));
};

test("words of an opened file are there again after a restart", () => {
    const disk = { text: "" };
    const tabs = [{ id: 7, isTemporary: false }, { id: 8, isTemporary: true }];
    const before = storage(disk, tabs);
    before.setSessionBuffer(7, "old and new", "old");
    before.setSessionBuffer(7, "old and new", "old");
    before.setSessionBuffer(8, "a note", "");
    assert.equal(before.writes, 1);

    const after = storage(disk, tabs);
    after.restoreDrafts();
    assert.deepEqual(after.sessionBuffer(7), { content: "old and new", baseline: "old" });
    assert.equal(after.sessionBuffer(8), undefined);

    after.clearSessionBuffer(7);
    assert.equal(disk.text, "");
});

test("a broken draft file does not stop the notepad", () => {
    const service = storage({ text: "{ not json" }, [{ id: 7, isTemporary: false }]);
    service.restoreDrafts();
    assert.deepEqual(service.sessionBuffers, {});
});

test("a tab behind the shown one is not closed with words that nobody saved", () => {
    const seen = [];
    const tabs = [{ id: 1, isTemporary: false }, { id: 2, isTemporary: false }, { id: 3, isTemporary: false }, { id: 4, isTemporary: true }];
    const NotepadStorageService = { tabs, currentTabIndex: 0, sessionBuffer: id => (id === 2 ? { content: "new" } : undefined) };
    const root = { closeOnceShown: -1 };
    const textEditor = { contentLoaded: false, loadedTabId: -1 };
    const world = {
        NotepadStorageService, root, textEditor, Qt: { callLater: run => run() },
        hasUnsavedChanges: () => true,
        performCloseTab: index => seen.push(`closed ${tabs[index].id}`),
        switchToTab: index => { NotepadStorageService.currentTabIndex = index; seen.push(`shown ${tabs[index].id}`); },
        confirmationDialogLoader: { set active(_) { seen.push("asked"); } }
    };
    const notepad = functionsOf("Modules/Notepad/Notepad.qml", ["closeTab", "closeShownTab"], world);
    notepad.closeTab(2);
    notepad.closeTab(1);
    assert.deepEqual(seen, ["closed 3", "shown 2"]);
    notepad.closeShownTab();
    assert.equal(seen.length, 2);
    Object.assign(textEditor, { contentLoaded: true, loadedTabId: 2 });
    notepad.closeShownTab();
    assert.deepEqual(seen.slice(2), ["asked"]);
    notepad.closeTab(3);
    assert.deepEqual(seen.slice(3), ["shown 4"]);
});

test("a file that is opened first does not replace the tabs of last time", () => {
    const made = [];
    const NotepadStorageService = { tabs: [], metadataLoaded: false, createTabForFile: path => made.push(path) };
    const root = { fileToOpen: "" };
    const notepad = functionsOf("Modules/Notepad/Notepad.qml", ["openExternalFile"], { NotepadStorageService, root, textEditor: { autoSaveToSession: () => {} } });
    notepad.openExternalFile("/home/me/list.txt");
    assert.deepEqual([made, root.fileToOpen], [[], "/home/me/list.txt"]);
    NotepadStorageService.metadataLoaded = true;
    notepad.openExternalFile(root.fileToOpen);
    assert.deepEqual(made, ["/home/me/list.txt"]);
});

test("a list of tabs that was not read is not written over", () => {
    const written = [];
    const world = { metadataLoaded: false, currentTabIndex: 0, tabs: [], metadataFile: { setText: text => written.push(text) } };
    const { saveMetadata } = functionsOf("Services/NotepadStorageService.qml", ["saveMetadata"], world);
    saveMetadata();
    assert.equal(written.length, 0);
    world.metadataLoaded = true;
    saveMetadata();
    assert.equal(written.length, 1);
});

test("a note that lost its tab gets one again, and only once", () => {
    const folder = "/home/me/.local/state/dms/notepad-files";
    const world = { filesDir: folder, saved: 0, tabs: [{ id: 5, filePath: "notepad-files/untitled-5.txt" }], I18n: { tr: text => text } };
    world.Proc = { runCommand: (_id, _command, done) => done(`${folder}/untitled-9.txt\n${folder}/untitled-5.txt\n${folder}/untitled-x.txt\n`, 0) };
    world.saveMetadata = () => world.saved++;
    const { findNotesWithoutTab } = functionsOf("Services/NotepadStorageService.qml", ["findNotesWithoutTab", "noteId"], world);
    findNotesWithoutTab();
    findNotesWithoutTab();
    assert.deepEqual(world.tabs.map(tab => tab.id), [5, 9]);
    assert.equal(world.saved, 1);
});

test("what is chosen in the launcher and among the tabs has a line around it", () => {
    const row = read("Modals/DLauncherV2/Components/LauncherHighlight.qml");
    assert.match(row, /border\.width: ring \? Theme\.outlineWidth : Theme\.outlineWidthFocused\n\s+border\.color: Theme\.primary/);
    assert.match(read("Modules/Notepad/NotepadTabs.qml"), /border\.width: dragging \? 0 : 1\n\s+border\.color: isActive \? Theme\.primary/);
});

const opening = (tab, size, buffers = {}) => {
    const world = { tabs: [tab], currentTabIndex: 0, sessionBuffers: buffers, closed: [], saveMetadata: () => {}, I18n: { tr: text => text } };
    world.tabFullPath = one => one.filePath;
    world.readFileSize = (path, callback) => callback(size);
    world.closeTab = at => world.closed.push(at);
    Object.assign(world, functionsOf("Services/NotepadStorageService.qml", ["createTabForFile", "closeIfUnused"], world));
    world.createTabForFile("/home/me/list.txt");
    return world.closed;
};

test("the empty note makes room for the first file, and a used one stays", () => {
    const empty = { id: 1, title: "", filePath: "untitled-1.txt", isTemporary: true };
    assert.deepEqual(opening(empty, 0), [0]);
    assert.deepEqual(opening(empty, 5), []);
    assert.deepEqual(opening(empty, -1), []);
    assert.deepEqual(opening(empty, 0, { 1: { content: "not written yet" } }), []);
    assert.deepEqual(opening({ ...empty, title: "Shopping" }, 0), []);
    assert.deepEqual(opening({ ...empty, isTemporary: false }, 0), []);
});

test("the open tab is never cut off at an edge", () => {
    const [, body] = read("Modules/Notepad/NotepadTabs.qml").match(/function showCurrentTab\(\) \{([\s\S]*?)\n            \}/);
    const shown = (currentTabIndex, contentX) => {
        const world = { NotepadStorageService: { currentTabIndex }, root: { tabItemSize: 132 }, tabRow: { dynamicTabWidth: 128 }, contentX, width: 300 };
        new Function("world", `with (world) {${body}}`)(world);
        return world.contentX;
    };
    assert.equal(shown(2, 0), 92);
    assert.equal(shown(0, 92), 0);
    assert.equal(shown(1, 50), 50);
});

test("in a narrow window the number of lines goes before the state of the file", () => {
    const row = read("Modules/Notepad/NotepadTextEditor.qml").split("id: statusRow")[1];
    const [, wanted] = row.match(/real wanted: (.*)/);
    const [, seen] = row.match(/id: lines[\s\S]*?visible: (.*)/);
    const wide = implicitWidth => ({ implicitWidth, width: implicitWidth });
    const shows = (width, state) => {
        const world = { textArea: { text: "a" }, characters: wide(90), lines: wide(60), fileState: wide(state), stateDivider: wide(1), infoButton: wide(32), spacing: 12 };
        world.statusRow = { width, wanted: new Function("w", `with (w) return ${wanted}`)(world) };
        return new Function("w", `with (w) return ${seen}`)(world);
    };
    assert.equal(shows(480, 80), true);
    assert.equal(shows(360, 80), false, "a quarter of the screen in French");
    assert.equal(row.split("id: infoButton")[0].match(/^            \w+ \{/gm).length, 8, "a new part of the row belongs in `wanted`");
});

test("a note without a name speaks the language of the desktop, and keeps a name that a person gave", () => {
    const service = read("Services/NotepadStorageService.qml");
    const [, body] = service.match(/function nameOf\(tab\) \{([\s\S]*?)\n    \}/);
    const nameOf = tab => new Function("tab", "I18n", body)(tab, { tr: () => "Sans titre" });
    assert.equal(nameOf({ title: "" }), "Sans titre");
    assert.equal(nameOf({ title: "Shopping" }), "Shopping");
    assert.doesNotMatch(service, /title: I18n/);
    assert.doesNotMatch(read("Modules/Notepad/NotepadTabs.qml"), /"Untitled"/);
});
