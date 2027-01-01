pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets
import qs.Modules.DDash
import "../../../Common/Agenda.js" as Agenda

// What comes next in Beonux Calendar, and what time it is in the cities of Beonux Clock. A row opens its app.
Card {
    id: root

    property bool live: Window.window?.visible ?? false
    property string events: "[]"
    property string clocks: "{\"cities\":[]}"
    readonly property var calendar: DesktopEntries.applications.values.find(entry => entry.id === "org.beonux.Calendar") ?? null
    readonly property var clock: DesktopEntries.applications.values.find(entry => entry.id === "org.beonux.Clock") ?? null
    readonly property date now: systemClock.date
    readonly property real rowHeight: Theme.minimumTouchTargetSize
    readonly property int rows: Math.max(1, Math.floor((height - pad * 2 + Theme.spacingXS) / (rowHeight + Theme.spacingXS)))
    readonly property var cities: Agenda.cities(clocks, now, 3)
    readonly property int eventRows: rows - (clock ? 1 : 0)
    readonly property var next: Agenda.nextEvents(events, now, eventRows)

    entryId: "agenda"
    pad: Theme.spacingM
    focusTarget: root
    activeFocusOnTab: interactive
    Accessible.name: I18n.tr("Next events")

    function openApp(entry, page) {
        PopoutService.closeDankDash();
        SessionService.launchDesktopEntry(entry, false, page ? [page] : []);
    }

    function handleKeyEvent(event) {
        if (![Qt.Key_Return, Qt.Key_Enter, Qt.Key_Space].includes(event.key) || !calendar)
            return false;
        openApp(calendar);
        return true;
    }

    function ask() {
        if (calendar && !asksCalendar.running) {
            const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
            asksCalendar.command = ["beonux-calendar", "list"].concat([now, last].map(day => Qt.formatDate(day, "yyyy-MM-dd")));
            asksCalendar.running = true;
        }
        if (clock && !asksClock.running)
            asksClock.running = true;
    }

    function timeOf(moment) {
        return Qt.formatTime(moment, SettingsData.use24HourClock ? "HH:mm" : "h:mm AP");
    }

    function whenOf(event) {
        const days = Agenda.daysUntil(event.from, now);
        const time = event.allDay ? "" : timeOf(event.from);
        if (days === 0)
            return time || I18n.tr("Today");
        const day = days === 1 ? I18n.tr("Tomorrow") : event.from.toLocaleDateString(I18n.locale(), "ddd d MMM");
        return time ? day + " " + time : day;
    }

    onLiveChanged: if (live)
        ask()
    // The list of apps may come after this card.
    onCalendarChanged: ask()
    onClockChanged: ask()
    Component.onCompleted: ask()

    SystemClock {
        id: systemClock
        precision: SystemClock.Minutes
        enabled: root.live
    }

    Process {
        id: asksCalendar

        stdout: StdioCollector {
            id: calendarAnswer
        }

        onExited: exitCode => {
            if (exitCode === 0)
                root.events = calendarAnswer.text;
        }
    }

    Process {
        id: asksClock
        command: ["beonux-clock", "status", "--json"]

        stdout: StdioCollector {
            id: clockAnswer
        }

        onExited: exitCode => {
            if (exitCode === 0)
                root.clocks = clockAnswer.text;
        }
    }

    component AgendaRow: Rectangle {
        id: row

        property string title: ""
        property string note: ""
        property string symbol: ""

        signal opened

        height: root.rowHeight
        radius: Theme.cornerRadiusS
        color: Theme.foregroundColor(Theme.chipSurface, Theme.isFloatingWindow(root))
        activeFocusOnTab: root.interactive
        Accessible.role: Accessible.Button
        Accessible.name: note ? title + ", " + note : title
        Accessible.onPressAction: opened()

        Keys.onPressed: event => {
            event.accepted = [Qt.Key_Return, Qt.Key_Enter, Qt.Key_Space].includes(event.key);
            if (event.accepted)
                row.opened();
        }

        DIcon {
            id: sign
            anchors.left: parent.left
            anchors.leftMargin: Theme.spacingM
            anchors.verticalCenter: parent.verticalCenter
            visible: row.symbol !== ""
            name: row.symbol
            size: Theme.iconSizeSmall
            color: Theme.primary
        }

        StyledText {
            anchors.left: sign.visible ? sign.right : parent.left
            anchors.right: when.left
            anchors.margins: Theme.spacingM
            anchors.verticalCenter: parent.verticalCenter
            text: row.title
            font.pixelSize: Theme.fontSizeMedium
            color: Theme.surfaceText
            elide: Text.ElideRight
            maximumLineCount: 1
        }

        StyledText {
            id: when
            anchors.right: parent.right
            anchors.rightMargin: Theme.spacingM
            anchors.verticalCenter: parent.verticalCenter
            text: row.note
            font.pixelSize: Theme.fontSizeSmall
            color: Theme.onSurfaceVariant
        }

        StateLayer {
            cornerRadius: row.radius
            focused: row.activeFocus
            disabled: !root.interactive
            onClicked: row.opened()
        }
    }

    // The events and the cities stay together in the middle, however few they are.
    Column {
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.verticalCenter: parent.verticalCenter
        spacing: Theme.spacingXS

        Repeater {
            model: root.next

            delegate: AgendaRow {
                required property var modelData

                width: parent.width
                symbol: "event"
                title: modelData.title || I18n.tr("Event")
                note: root.whenOf(modelData)
                onOpened: root.openApp(root.calendar)
            }
        }

        AgendaRow {
            width: parent.width
            visible: root.calendar !== null && root.next.length === 0
            symbol: "event"
            title: I18n.tr("No events in the next 7 days")
            onOpened: root.openApp(root.calendar)
        }

        Row {
            id: world
            width: parent.width
            spacing: Theme.spacingXS
            visible: root.clock !== null

            Repeater {
                model: root.cities

                delegate: Rectangle {
                    id: city

                    required property var modelData
                    readonly property string time: root.timeOf(modelData.clock)
                    readonly property string day: modelData.day > 0 ? I18n.tr("Tomorrow") : modelData.day < 0 ? I18n.tr("Yesterday") : ""

                    width: (world.width - world.spacing * (root.cities.length - 1)) / root.cities.length
                    height: root.rowHeight
                    radius: Theme.cornerRadiusS
                    color: Theme.foregroundColor(Theme.chipSurface, Theme.isFloatingWindow(root))
                    activeFocusOnTab: root.interactive
                    Accessible.role: Accessible.Button
                    Accessible.name: [modelData.name, time, day].filter(part => part).join(", ")
                    Accessible.onPressAction: root.openApp(root.clock, "--page=world")

                    Keys.onPressed: event => {
                        event.accepted = [Qt.Key_Return, Qt.Key_Enter, Qt.Key_Space].includes(event.key);
                        if (event.accepted)
                            root.openApp(root.clock, "--page=world");
                    }

                    Column {
                        anchors.left: parent.left
                        anchors.right: parent.right
                        anchors.margins: Theme.spacingS
                        anchors.verticalCenter: parent.verticalCenter

                        StyledText {
                            width: parent.width
                            text: city.modelData.name
                            font.pixelSize: Theme.fontSizeSmall
                            color: Theme.onSurfaceVariant
                            elide: Text.ElideRight
                            maximumLineCount: 1
                        }

                        Row {
                            width: parent.width
                            spacing: Theme.spacingXS

                            StyledText {
                                id: hour
                                text: city.time
                                font.pixelSize: Theme.fontSizeMedium
                                font.weight: Theme.fontWeightMedium
                                color: Theme.surfaceText
                            }

                            StyledText {
                                anchors.baseline: hour.baseline
                                width: parent.width - hour.width - parent.spacing
                                text: city.day
                                font.pixelSize: Theme.fontSizeSmall
                                color: Theme.onSurfaceVariant
                                elide: Text.ElideRight
                                maximumLineCount: 1
                            }
                        }
                    }

                    StateLayer {
                        cornerRadius: city.radius
                        focused: city.activeFocus
                        disabled: !root.interactive
                        onClicked: root.openApp(root.clock, "--page=world")
                    }
                }
            }

            AgendaRow {
                width: parent.width
                visible: root.cities.length === 0
                symbol: "schedule"
                title: I18n.tr("Add a city")
                onOpened: root.openApp(root.clock, "--page=world")
            }
        }
    }
}
