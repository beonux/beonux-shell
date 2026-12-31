pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import "../Common/Ringing.js" as Ringing

// An alarm or a timer that rings right now. Beonux Clock has the card for it, which nobody sees while the screen is
// locked. So the lock screen shows the same with this.
Singleton {
    id: root

    property var call: null
    readonly property bool rings: call !== null

    function answer(isLater) {
        Quickshell.execDetached(["gapplication", "action", "org.beonux.Clock", isLater ? "later" : "stop"]);
        // Clock may have ended while it rang. Then nobody takes the file away, and the card would stay for ever.
        call = null;
    }

    FileView {
        id: file

        // Straight in this folder, which is always there: a file in a folder that comes later would not be seen.
        path: Quickshell.env("XDG_RUNTIME_DIR") + "/beonux-clock-ringing.json"
        watchChanges: true
        printErrors: false
        onFileChanged: reload()
        onLoaded: root.call = Ringing.read(text())
        onLoadFailed: root.call = null
    }
}
