import QtQuick
import Quickshell.Io
import qs.Common
import "PrivateLookups.js" as Lookups

// Private lookups never fall back to a question in the clear. On a network that blocks them no website
// opens, so a person hears why, once for each network.
Item {
    id: root

    readonly property string network: NetworkService.networkStatus === "disconnected" ? "" : NetworkService.networkStatus + " " + NetworkService.currentWifiSSID
    property string told: ""

    onNetworkChanged: if (network !== "")
        settled.restart()

    // A new connection needs a moment before names can be found at all.
    Timer {
        id: settled
        interval: 10000
        running: root.network !== ""
        onTriggered: trial.running = root.network !== root.told
    }

    Process {
        id: trial
        command: ["sh", "-c", Lookups.TRIAL]
        stdout: StdioCollector {
            onStreamFinished: {
                if (this.text.trim() !== "blocked" || root.network === "")
                    return;
                root.told = root.network;
                notice.running = true;
            }
        }
    }

    Process {
        id: notice
        command: ["notify-send", "-a", "beonux", "-i", "network-error", "-A", "open=" + I18n.tr("Open Settings"), I18n.tr("This network does not allow private lookups"), I18n.tr("Websites open again when you turn private lookups off in System Settings, Privacy & security.")]
        stdout: StdioCollector {
            onStreamFinished: if (this.text.trim() === "open")
                SystemSettings.open("privacy")
        }
    }
}
