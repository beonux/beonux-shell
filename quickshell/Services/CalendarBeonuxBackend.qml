pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import qs.Services
import "../Common/CalendarDays.js" as CalendarDays

// Beonux Calendar. It is asked each time the card opens, and only it writes events.
Item {
    id: root

    readonly property var entry: DesktopEntries.applications.values.find(app => app.id === "org.beonux.Calendar") ?? null
    readonly property bool installed: entry !== null
    property bool enabled: false
    property var eventsByDate: ({})
    property string lastError: ""
    property var _wanted: null

    function open() {
        if (entry)
            SessionService.launchDesktopEntry(entry);
    }

    function loadEvents(first, last) {
        _wanted = [first, last];
        if (enabled && installed && !asks.running)
            _ask();
    }

    function _ask() {
        asks.days = _wanted;
        _wanted = null;
        asks.command = ["beonux-calendar", "list"].concat(asks.days.map(day => Qt.formatDate(day, "yyyy-MM-dd")));
        asks.running = true;
    }

    Process {
        id: asks

        property var days: []

        stdout: StdioCollector {
            id: answer
        }

        onExited: exitCode => {
            // Another month was opened in the meantime.
            if (root._wanted) {
                Qt.callLater(root._ask);
                return;
            }
            try {
                if (exitCode !== 0)
                    throw new Error(`beonux-calendar ended with ${exitCode}`);
                root.eventsByDate = CalendarDays.byDate(answer.text, asks.days[0], asks.days[1]);
                root.lastError = "";
            } catch (error) {
                root.lastError = String(error);
            }
        }
    }
}
