pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import QtCore
import Quickshell
import Quickshell.Io
import qs.Common
import qs.Services

Singleton {
    id: root
    readonly property var log: Log.scoped("NotepadStorageService")

    property int refCount: 0
    // A text of 1 MB held the whole desktop for about a second on a fast computer, and so did each start after it.
    readonly property int largeFileBytes: 512 * 1024
    property var approvedLargeFiles: ({})

    readonly property string baseDir: Paths.strip(StandardPaths.writableLocation(StandardPaths.GenericStateLocation) + "/dms")
    readonly property string filesDir: baseDir + "/notepad-files"
    readonly property string metadataPath: baseDir + "/notepad-session.json"
    // The words of an opened file that are not in it yet. They come back after a restart.
    readonly property string draftsPath: baseDir + "/notepad-drafts.json"

    property var tabs: []
    property int currentTabIndex: 0
    property var tabsBeingCreated: ({})
    // Until then the list of tabs is not known, so nothing is added to it and nothing is written over the old one.
    property bool metadataLoaded: false
    property double closingLastTabId: -1

    // Shared live edit state across slideout and popout surfaces.
    property var sessionBuffers: ({})
    property int sessionBufferRevision: 0

    function setSessionBuffer(tabId, content, baseline) {
        if (tabId === undefined || tabId === null || tabId < 0)
            return;
        var next = Object.assign({}, sessionBuffers);
        if (content !== baseline) {
            next[tabId] = {
                content: content,
                baseline: baseline
            };
        } else {
            delete next[tabId];
        }
        sessionBuffers = next;
        sessionBufferRevision++;
        saveDrafts();
    }

    function sessionBuffer(tabId) {
        return sessionBuffers[tabId];
    }

    function clearSessionBuffer(tabId) {
        if (sessionBuffers[tabId] === undefined)
            return;
        var next = Object.assign({}, sessionBuffers);
        delete next[tabId];
        sessionBuffers = next;
        sessionBufferRevision++;
        saveDrafts();
    }

    property string _savedDrafts: ""

    // Untitled notes have a file of their own, so only opened files need a draft.
    function saveDrafts() {
        const drafts = {};
        for (const tab of tabs) {
            if (!tab.isTemporary && sessionBuffers[tab.id] !== undefined)
                drafts[tab.id] = sessionBuffers[tab.id];
        }
        const text = Object.keys(drafts).length > 0 ? JSON.stringify(drafts) : "";
        if (text === _savedDrafts)
            return;
        _savedDrafts = text;
        draftsFile.setText(text);
    }

    function restoreDrafts() {
        const text = draftsFile.text();
        if (!text)
            return;
        try {
            sessionBuffers = Object.assign(JSON.parse(text), sessionBuffers);
            _savedDrafts = text;
            sessionBufferRevision++;
        } catch (e) {
            log.warn("Failed to parse notepad drafts:", e);
        }
    }

    property var conflictTabId: -1
    property string conflictDiskContent: ""

    function flagConflict(tabId, diskContent) {
        conflictDiskContent = diskContent;
        conflictTabId = tabId;
    }

    function clearConflict() {
        conflictTabId = -1;
        conflictDiskContent = "";
    }

    FileView {
        id: draftsFile
        path: root.draftsPath
        preload: false
        blockLoading: true
        blockWrites: true
        atomicWrites: true
        // Without a draft there is no file.
        printErrors: false
        onSaveFailed: error => {
            root._savedDrafts = "";
            log.error("Failed to save notepad drafts:", error);
        }
    }

    FileView {
        id: metadataFile
        path: root.refCount > 0 ? root.metadataPath : ""
        blockWrites: true
        atomicWrites: true

        onLoaded: {
            try {
                var data = JSON.parse(text());
                root.tabs = data.tabs || [];
                root.currentTabIndex = data.currentTabIndex || 0;
                root.restoreDrafts();
                root.validateTabs();
                if (root.tabs.length > 0) {
                    root.metadataLoaded = true;
                    root.findNotesWithoutTab();
                }
            } catch (e) {
                log.warn("Failed to parse notepad metadata:", e);
                root.createDefaultTab();
            }
        }

        onLoadFailed: {
            root.createDefaultTab();
        }
    }

    onRefCountChanged: {
        if (refCount !== 1)
            return;
        ensureDirectories();
        if (metadataLoaded)
            return;
        metadataFile.path = "";
        metadataFile.path = root.metadataPath;
    }

    property bool _directoriesEnsured: false

    function ensureDirectories() {
        if (_directoriesEnsured)
            return;
        _directoriesEnsured = true;
        Proc.runCommand("", ["mkdir", "-p", root.baseDir, root.filesDir], null);
    }

    function loadMetadata() {
        metadataFile.path = "";
        metadataFile.path = root.metadataPath;
    }

    function createDefaultTab() {
        var id = Date.now();
        var filePath = "notepad-files/untitled-" + id + ".txt";
        var fullPath = baseDir + "/" + filePath;

        var newTabsBeingCreated = Object.assign({}, tabsBeingCreated);
        newTabsBeingCreated[id] = true;
        tabsBeingCreated = newTabsBeingCreated;

        root.createEmptyFile(fullPath, function () {
            root.tabs = [
                {
                    id: id,
                    title: "",
                    filePath: filePath,
                    isTemporary: true,
                    lastModified: new Date().toISOString(),
                    cursorPosition: 0,
                    scrollPosition: 0
                }
            ];
            root.currentTabIndex = 0;

            var updatedTabsBeingCreated = Object.assign({}, tabsBeingCreated);
            delete updatedTabsBeingCreated[id];
            tabsBeingCreated = updatedTabsBeingCreated;
            root.metadataLoaded = true;
            root.saveMetadata();
            root.findNotesWithoutTab();
        });
    }

    // A note without a name of its own is saved without one, so that it always speaks the language of the desktop.
    function nameOf(tab) {
        return tab.title || I18n.tr("Untitled", "default title of a new notepad tab or untitled window");
    }

    function noteId(name) {
        return parseInt(name.slice("untitled-".length));
    }

    // Closing a tab removes its note, so a note without a tab lost it by a fault or a damaged list. It gets a tab again.
    function findNotesWithoutTab() {
        Proc.runCommand("", ["find", filesDir, "-maxdepth", "1", "-type", "f", "-name", "untitled-*.txt", "-size", "+0"], (output, exitCode) => {
            const known = tabs.map(tab => tab.filePath);
            const found = output.split("\n").map(path => path.trim().split("/").pop()).filter(name => /^untitled-\d+\.txt$/.test(name) && !known.includes("notepad-files/" + name)).sort();
            if (found.length === 0)
                return;
            tabs = tabs.concat(found.map(name => ({
                        id: noteId(name),
                        title: "",
                        filePath: "notepad-files/" + name,
                        isTemporary: true,
                        lastModified: new Date().toISOString(),
                        cursorPosition: 0,
                        scrollPosition: 0
                    })));
            saveMetadata();
        });
    }

    function saveMetadata() {
        if (!metadataLoaded)
            return;
        var metadata = {
            version: 1,
            currentTabIndex: currentTabIndex,
            tabs: tabs
        };
        metadataFile.setText(JSON.stringify(metadata, null, 2));
    }

    function tabById(tabId) {
        for (var i = 0; i < tabs.length; i++) {
            if (tabs[i].id === tabId)
                return tabs[i];
        }
        return null;
    }

    function loadTabContent(tabIndex, callback, onLargeFile) {
        if (tabIndex < 0 || tabIndex >= tabs.length) {
            callback("");
            return;
        }

        var tab = tabs[tabIndex];
        var requestTabId = tab.id;
        var fullPath = tab.isTemporary ? baseDir + "/" + tab.filePath : tab.filePath;

        if (tabsBeingCreated[tab.id]) {
            Qt.callLater(() => {
                loadTabContent(tabIndex, callback, onLargeFile);
            });
            return;
        }

        readFileSize(fullPath, size => {
            var currentTab = root.tabById(requestTabId);
            var currentPath = currentTab ? (currentTab.isTemporary ? baseDir + "/" + currentTab.filePath : currentTab.filePath) : "";

            if (!currentTab || currentPath !== fullPath) {
                callback("");
                return;
            }

            if (size < 0) {
                log.warn("Tab file does not exist:", fullPath);
                callback("");
                return;
            }

            if (!currentTab.isTemporary && root.needsLargeFileConfirm(fullPath, size)) {
                onLargeFile(size);
                return;
            }

            tabFileLoaderComponent.createObject(root, {
                path: fullPath,
                callback: callback
            });
        });
    }

    function readFileSize(path, callback) {
        Proc.runCommand("", ["sh", "-c", "test -f \"$1\" && wc -c < \"$1\"", "sh", path], (output, exitCode) => {
            callback(exitCode === 0 ? parseInt(output) : -1);
        });
    }

    function needsLargeFileConfirm(path, size) {
        return size > largeFileBytes && !approvedLargeFiles[path];
    }

    function approveLargeFile(path) {
        approvedLargeFiles[path] = true;
    }

    function tabFullPath(tab) {
        return tab.isTemporary ? baseDir + "/" + tab.filePath : tab.filePath;
    }

    function saveTabContent(tabIndex, content) {
        if (tabIndex < 0 || tabIndex >= tabs.length)
            return;
        var tab = tabs[tabIndex];

        tabFileSaverComponent.createObject(root, {
            path: tabFullPath(tab),
            content: content,
            tabId: tab.id
        });
    }

    function createNewTab(onCreated) {
        var id = Date.now();
        var filePath = "notepad-files/untitled-" + id + ".txt";
        var fullPath = baseDir + "/" + filePath;

        var newTab = {
            id: id,
            title: "",
            filePath: filePath,
            isTemporary: true,
            lastModified: new Date().toISOString(),
            cursorPosition: 0,
            scrollPosition: 0
        };

        var newTabsBeingCreated = Object.assign({}, tabsBeingCreated);
        newTabsBeingCreated[id] = true;
        tabsBeingCreated = newTabsBeingCreated;
        createEmptyFile(fullPath, function () {
            var newTabs = tabs.slice();
            newTabs.push(newTab);
            tabs = newTabs;
            currentTabIndex = tabs.length - 1;

            var updatedTabsBeingCreated = Object.assign({}, tabsBeingCreated);
            delete updatedTabsBeingCreated[id];
            tabsBeingCreated = updatedTabsBeingCreated;
            saveMetadata();
            if (onCreated)
                onCreated();
        });

        return newTab;
    }

    function createTabForFile(path) {
        var id = Date.now();
        var fileName = path.split('/').pop();

        var newTab = {
            id: id,
            title: fileName,
            filePath: path,
            isTemporary: false,
            lastModified: new Date().toISOString(),
            cursorPosition: 0,
            scrollPosition: 0
        };

        var newTabs = tabs.slice();
        newTabs.push(newTab);
        tabs = newTabs;
        currentTabIndex = tabs.length - 1;
        saveMetadata();
        if (tabs.length === 2)
            closeIfUnused(tabs[0]);

        return newTab;
    }

    // The empty note that Notepad starts with makes room for the first file that a person opens.
    function closeIfUnused(tab) {
        if (!tab.isTemporary || tab.title)
            return;
        readFileSize(tabFullPath(tab), size => {
            const at = tabs.findIndex(other => other.id === tab.id);
            if (size === 0 && !sessionBuffers[tab.id]?.content && at >= 0 && at !== currentTabIndex)
                closeTab(at);
        });
    }

    function closeTab(tabIndex) {
        if (tabIndex < 0 || tabIndex >= tabs.length)
            return;
        // Replace the last tab through a normal switch so every open editor reloads.
        if (tabs.length === 1) {
            var lastTabId = tabs[0].id;
            if (closingLastTabId === lastTabId)
                return;
            closingLastTabId = lastTabId;
            createNewTab(() => {
                closingLastTabId = -1;
                closeTab(tabs.findIndex(tab => tab.id === lastTabId));
            });
            return;
        }

        var newTabs = tabs.slice();
        var tabToClose = newTabs[tabIndex];
        clearSessionBuffer(tabToClose.id);
        if (conflictTabId === tabToClose.id)
            clearConflict();
        if (tabToClose.isTemporary)
            deleteFile(baseDir + "/" + tabToClose.filePath);

        newTabs.splice(tabIndex, 1);
        if (currentTabIndex >= newTabs.length) {
            currentTabIndex = newTabs.length - 1;
        } else if (currentTabIndex > tabIndex) {
            currentTabIndex -= 1;
        }

        tabs = newTabs;
        saveMetadata();
    }

    function switchToTab(tabIndex) {
        if (tabIndex < 0 || tabIndex >= tabs.length)
            return;
        currentTabIndex = tabIndex;
        saveMetadata();
    }

    function reorderTab(fromIndex, toIndex) {
        if (fromIndex < 0 || fromIndex >= tabs.length || toIndex < 0 || toIndex >= tabs.length)
            return;
        if (fromIndex === toIndex)
            return;
        var newTabs = tabs.slice();
        var moved = newTabs.splice(fromIndex, 1)[0];
        newTabs.splice(toIndex, 0, moved);
        tabs = newTabs;

        if (currentTabIndex === fromIndex) {
            currentTabIndex = toIndex;
        } else if (fromIndex < currentTabIndex && toIndex >= currentTabIndex) {
            currentTabIndex--;
        } else if (fromIndex > currentTabIndex && toIndex <= currentTabIndex) {
            currentTabIndex++;
        }

        saveMetadata();
    }

    function saveTabAs(tabIndex, userPath) {
        if (tabIndex < 0 || tabIndex >= tabs.length)
            return;
        var tab = tabs[tabIndex];
        var fileName = userPath.split('/').pop();

        if (tab.isTemporary)
            deleteFile(tabFullPath(tab));

        var newTabs = tabs.slice();
        newTabs[tabIndex] = Object.assign({}, tab, {
            title: fileName,
            filePath: userPath,
            isTemporary: false,
            lastModified: new Date().toISOString()
        });
        tabs = newTabs;
        saveMetadata();
    }

    function renameTab(tabIndex, newTitle) {
        if (tabIndex < 0 || tabIndex >= tabs.length)
            return;
        var trimmed = (newTitle || "").trim();
        var tab = tabs[tabIndex];
        if (trimmed.length === 0 || trimmed === nameOf(tab))
            return;
        if (tab.isTemporary) {
            updateTabMetadata(tabIndex, {
                title: trimmed
            });
            return;
        }

        var dir = tab.filePath.substring(0, tab.filePath.lastIndexOf('/') + 1);
        var newPath = dir + trimmed;
        moveFile(tab.filePath, newPath);
        updateTabMetadata(tabIndex, {
            title: trimmed,
            filePath: newPath
        });
    }

    function updateTabMetadata(tabIndex, properties) {
        if (tabIndex < 0 || tabIndex >= tabs.length)
            return;
        var newTabs = tabs.slice();
        var updatedTab = Object.assign({}, newTabs[tabIndex], properties);
        updatedTab.lastModified = new Date().toISOString();
        newTabs[tabIndex] = updatedTab;
        tabs = newTabs;
        saveMetadata();
    }

    function validateTabs() {
        var validTabs = [];
        for (var i = 0; i < tabs.length; i++) {
            var tab = tabs[i];
            validTabs.push(tab);
        }
        tabs = validTabs;

        if (tabs.length === 0) {
            root.createDefaultTab();
        }
    }

    Component {
        id: tabFileLoaderComponent
        FileView {
            property var callback
            blockLoading: true
            preload: true

            onLoaded: {
                callback(text());
                destroy();
            }

            onLoadFailed: {
                callback("");
                destroy();
            }
        }
    }

    Component {
        id: tabFileSaverComponent
        FileView {
            property string content
            property var tabId

            blockWrites: false
            atomicWrites: true

            Component.onCompleted: setText(content)

            onSaved: {
                var tabIndex = root.tabs.findIndex(tab => tab.id === tabId);
                // The tab was closed or saved elsewhere mid-write, so this recreated a file its rm already removed.
                if (tabIndex < 0 || root.tabFullPath(root.tabs[tabIndex]) !== path)
                    root.deleteFile(path);
                else
                    root.updateTabMetadata(tabIndex, {});
                destroy();
            }

            onSaveFailed: {
                log.error("Failed to save tab content");
                destroy();
            }
        }
    }

    function createEmptyFile(path, callback) {
        var cleanPath = decodeURI(path.toString());

        if (!cleanPath.startsWith("/")) {
            cleanPath = baseDir + "/" + cleanPath;
        }

        Proc.runCommand("", ["touch", cleanPath], (output, exitCode) => {
            if (callback)
                callback();
        });
    }

    function deleteFile(path) {
        Proc.runCommand("", ["rm", "-f", path], null);
    }

    function moveFile(source, destination) {
        Proc.runCommand("", ["mv", source, destination], null);
    }
}
