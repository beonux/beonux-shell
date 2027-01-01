pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import qs.Services
import "../Common/ClockPlace.js" as ClockPlace

// The time zone of this computer, for the question of the first start. Nothing is looked up on the internet.
Singleton {
    id: root

    readonly property var log: Log.scoped("ClockPlaceService")

    // Empty until someone has chosen: the image starts in world time.
    property string zone: ""
    property string listed: ""
    readonly property var places: ClockPlace.placesIn(listed, table.text(), PlaceNames.names)
    property bool failed: false
    // The city that the weather has from here and not from a person.
    property string ourWeather: ClockPlace.firstWeather

    function choose(chosen: string) {
        if (setter.running || !places.includes(chosen))
            return;
        failed = false;
        setter.chosen = chosen;
        setter.running = true;
    }

    // The city of the time zone and where it is, or nothing as long as nobody has chosen one.
    function here(): var {
        const point = zone === "" ? "" : ClockPlace.pointOf(zone, table.text());
        if (!point)
            return null;
        const [latitude, longitude] = point.split(",").map(Number);
        return { city: ClockPlace.cityOf(zone), latitude, longitude };
    }

    // The name of the city at this place, or nothing. Someone may have chosen it in another program.
    function cityAt(latitude: real, longitude: real): string {
        return ClockPlace.cityAt(latitude, longitude, table.text());
    }

    // The weather starts with London. It follows the clock as long as nobody has given it a place.
    function moveWeather(chosen: string) {
        const point = ClockPlace.pointOf(chosen, table.text());
        if (point && !SettingsData.useAutoLocation && SessionData.weatherLocation === ourWeather) {
            ourWeather = ClockPlace.cityOf(chosen);
            SessionData.setWeatherLocation(ourWeather, point);
        }
    }

    FileView {
        id: table
        path: "/usr/share/zoneinfo/zone.tab"
        printErrors: false
        blockLoading: true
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
            onStreamFinished: root.listed = this.text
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
            SessionService.zoneMoved();
            root.moveWeather(chosen);
        }
    }
}
