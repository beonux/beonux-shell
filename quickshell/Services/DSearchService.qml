pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import "../Common/FoundFiles.js" as Found

// Finds files with beonux-search. It reads no file before a person switches on
// "Read your files" in System Settings, and says so in its answer.
Singleton {
    id: root

    readonly property var log: Log.scoped("DSearchService")

    property bool dsearchAvailable: false
    property bool filesAllowed: false
    // The first search reads every file, and a person should know why it takes long.
    readonly property bool slow: _busy && _late
    property bool _late: false
    property bool _checked: false
    property bool _busy: false
    property var _next: null

    Timer {
        interval: 610
        running: root._busy
        onRunningChanged: root._late = false
        onTriggered: root._late = true
    }

    Process {
        id: checkProcess
        command: ["sh", "-c", "command -v beonux-search"]
        running: false

        onExited: exitCode => {
            root.dsearchAvailable = exitCode === 0;
            if (!root.dsearchAvailable)
                root.log.warn("beonux-search not found, exit", exitCode);
        }
    }

    function ensureChecked() {
        if (!_checked)
            recheck();
    }

    function recheck() {
        _checked = true;
        if (dsearchAvailable || checkProcess.running)
            return;
        checkProcess.running = true;
    }

    // One search at a time: the first one after a change makes the index. Of
    // those that come meanwhile only the newest is asked.
    function search(query, limit, callback) {
        ensureChecked();
        const wanted = {
            "query": query,
            "limit": limit,
            "callback": callback
        };
        if (_busy)
            _next = wanted;
        else
            _run(wanted);
    }

    function _run(wanted) {
        _busy = true;
        const command = ["beonux-search", "--scope", "files", "--json", "--limit", String(wanted.limit), "--", wanted.query];
        Proc.runCommand(null, command, (stdout, exitCode) => {
            _busy = false;
            const answer = Found.read(stdout, exitCode);
            filesAllowed = answer.allowed;
            if (answer.error)
                log.warn("The search for files failed, exit", exitCode);
            wanted.callback(answer.files);
            const next = _next;
            _next = null;
            if (next)
                _run(next);
        }, 0, 60000);
    }
}
