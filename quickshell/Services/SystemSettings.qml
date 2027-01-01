pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import "../Common/SettingsPages.js" as SettingsPages

// System Settings is an app of its own, in the beonux-settings repository. The shell only opens its pages
// and offers what it can do in the launcher.
Singleton {
    id: root

    readonly property var log: Log.scoped("SystemSettings")
    readonly property string app: "beonux-system-settings"
    property var catalogue: []

    // An app that is started on its own says nothing to the log. This one does, so that a start that fails can be explained.
    function start(place: var) {
        Quickshell.execDetached({
            command: [app, ...place],
            unbindStdout: false
        });
    }

    // Without a name it opens where it was. The app keeps one window and brings it to the front.
    function open(name: string) {
        start(name ? [SettingsPages.pageFor(name)] : []);
    }

    // `found` is what the launcher kept of a result: the page, and the setting of it that was meant.
    function openFound(found: string) {
        start(SettingsPages.placeOf(found));
    }

    // The list of everything Beonux is made of, with these words in its search field.
    function openParts(words: string) {
        start(["about", "Attributions", "find=" + words]);
    }

    function search(query: string): var {
        return SettingsPages.search(catalogue, query).slice(0, 15);
    }

    // The app prints everything it can change, so the launcher never offers a setting that is not there.
    Process {
        running: true
        command: [root.app, "catalogue"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    root.catalogue = JSON.parse(this.text);
                } catch (e) {
                    root.log.warn("System Settings gave no list of its settings");
                }
            }
        }
    }
}
