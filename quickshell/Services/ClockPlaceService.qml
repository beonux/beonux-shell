pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import "../Common/ClockPlace.js" as ClockPlace

// The time zone of this computer, for the question of the first start. Nothing is looked up on the internet.
Singleton {
    id: root

    readonly property var log: Log.scoped("ClockPlaceService")

    // Empty until someone has chosen: the image starts in world time.
    property string zone: ""
    property var places: []
    property bool failed: false

    function choose(chosen: string) {
        if (setter.running || !places.includes(chosen))
            return;
        failed = false;
        setter.chosen = chosen;
        setter.running = true;
    }

    // The weather starts with London. It follows the clock as long as nobody has given it a place.
    function moveWeather(chosen: string) {
        const point = ClockPlace.pointOf(chosen, table.text());
        if (point && !SettingsData.useAutoLocation && SessionData.weatherLocation === ClockPlace.firstWeather)
            SessionData.setWeatherLocation(ClockPlace.cityOf(chosen), point);
    }

    FileView {
        id: table
        path: "/usr/share/zoneinfo/zone.tab"
        printErrors: false
    }

    Process {
        running: true
        command: ["timedatectl", "show", "--property=Timezone", "--value"]
        stdout: StdioCollector {
            onStreamFinished: {
                const now = this.text.trim();
                root.zone = ClockPlace.unset.includes(now) ? "" : now;
            }
        }
    }

    Process {
        running: true
        command: ["timedatectl", "list-timezones"]
        stdout: StdioCollector {
            onStreamFinished: root.places = ClockPlace.placesIn(this.text)
        }
    }

    Process {
        id: setter

        property string chosen: ""

        command: ["timedatectl", "set-timezone", chosen]
        stderr: StdioCollector {
            id: said
        }
        onExited: exitCode => {
            root.failed = exitCode !== 0;
            if (root.failed) {
                root.log.warn("The time zone was not changed:", exitCode, said.text.trim());
                return;
            }
            root.zone = chosen;
            // QML keeps the old zone until it is told.
            Date.timeZoneUpdated();
            root.moveWeather(chosen);
        }
    }
}
