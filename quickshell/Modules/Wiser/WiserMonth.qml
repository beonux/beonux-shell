import QtQuick
import qs.Common
import qs.DCommon.Widgets
import "../../Common/DateOnly.js" as DateOnly

// The time, the date and the days of this month.
Column {
    id: root

    property date date
    readonly property int firstDay: SettingsData.firstDayOfWeek >= 0 && SettingsData.firstDayOfWeek < 7 ? SettingsData.firstDayOfWeek : I18n.locale().firstDayOfWeek % 7
    readonly property var cells: DateOnly.monthCells(date, firstDay)

    StyledText {
        text: Qt.formatTime(root.date, SettingsData.effectiveTimeFormat())
        font.pixelSize: Theme.fontSizeDisplay
        font.weight: Font.Light
        color: Theme.surfaceText
    }

    StyledText {
        readonly property string day: root.date.toLocaleDateString(I18n.locale(), "dddd d MMMM")

        width: parent.width
        bottomPadding: Theme.spacingL
        text: day.charAt(0).toUpperCase() + day.slice(1)
        color: Theme.surfaceVariantText
        wrapMode: Text.WordWrap
    }

    Grid {
        id: grid

        readonly property real cell: root.width / 7

        columns: 7
        Accessible.ignored: true

        Repeater {
            model: root.cells

            Item {
                id: day
                required property var modelData

                width: grid.cell
                height: 28

                Rectangle {
                    anchors.centerIn: parent
                    width: 26
                    height: 26
                    radius: 13
                    color: Theme.primary
                    visible: day.modelData.today
                }

                StyledText {
                    anchors.centerIn: parent
                    text: day.modelData.weekday !== undefined ? I18n.locale().standaloneDayName(day.modelData.weekday, Locale.NarrowFormat) : day.modelData.text
                    font.pixelSize: Theme.fontSizeSmall
                    font.weight: day.modelData.today || day.modelData.weekday !== undefined ? Font.DemiBold : Font.Normal
                    color: day.modelData.today ? Theme.onPrimary : (day.modelData.weekday !== undefined ? Theme.surfaceVariantText : Theme.surfaceText)
                }
            }
        }
    }
}
