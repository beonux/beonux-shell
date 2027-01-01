pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import qs.Common

// Beonux on a USB stick can be put on a disk. The first sign-in adds the installer to the apps only on a key.
Singleton {
    id: root

    readonly property var entry: DesktopEntries.applications.values.find(app => app.id === "org.beonux.Install") ?? null

    function open() {
        if (entry)
            SessionService.launchDesktopEntry(entry);
    }
}
