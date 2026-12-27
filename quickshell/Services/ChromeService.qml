pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import "../Common/ChromeInstall.js" as ChromeInstall

// Installs Chrome when someone asks for it. Nothing is downloaded before that.
Singleton {
    id: root

    readonly property var log: Log.scoped("ChromeService")
    readonly property var entry: DesktopEntries.applications.values.find(app => app.id === ChromeInstall.appId) ?? null

    // "", "installing", "ready", "offline", "full" or "failed"
    property string progress: ""
    readonly property string state: entry && progress !== "installing" ? "ready" : progress

    function install() {
        if (state === "installing" || state === "ready")
            return;
        progress = "installing";
        installer.running = true;
    }

    function open() {
        if (entry)
            SessionService.launchDesktopEntry(entry);
        else
            Quickshell.execDetached(["flatpak", "run", ChromeInstall.appId]);
    }

    Process {
        id: installer

        command: ["sh", "-c", ChromeInstall.script]
        stderr: StdioCollector {
            id: said
        }
        onExited: exitCode => {
            root.progress = ChromeInstall.stateAfter(exitCode);
            if (exitCode !== 0)
                root.log.warn("Chrome was not installed:", exitCode, said.text.trim());
        }
    }
}
