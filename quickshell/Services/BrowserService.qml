pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import "../Common/BrowserPlace.js" as BrowserPlace

// Knows the person's browser, for the place that the dock keeps for it.
Singleton {
    id: root

    readonly property string appId: BrowserPlace.browser([own.text(), system.text()], DesktopEntries.applications.values)

    FileView {
        id: own

        path: Paths.strip(Paths.config) + "/../mimeapps.list"
        watchChanges: true
        printErrors: false
        onFileChanged: reload()
    }

    FileView {
        id: system

        path: "/usr/share/applications/mimeapps.list"
        printErrors: false
    }

    Connections {
        target: DesktopEntries
        // The first choice of a person makes the file, and an app that arrives often comes with one.
        function onApplicationsChanged() {
            own.reload();
        }
    }
}
