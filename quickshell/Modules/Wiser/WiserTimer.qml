import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services

// The break timer: one switch, and once it runs the time that is left, the round, a pause and a break at once.
Column {
    id: root

    readonly property bool running: BreakReminderService.phase === "work" || BreakReminderService.phase === "warning"
    readonly property bool paused: BreakReminderService.phase === "paused"
    readonly property int round: BreakReminderService.rounds.indexOf("now") + 1

    spacing: Theme.spacingL

    DToggle {
        // Its label keeps a margin of its own. Without this it would not stand under the quote.
        x: -Theme.spacingM
        width: parent.width + Theme.spacingM * 2
        height: Math.max(implicitHeight, Theme.minimumTouchTargetSize)
        text: I18n.tr("Break timer")
        description: I18n.tr("%1 min of work, %2 min of break").arg(SettingsData.wellbeingBreakInterval).arg(Math.max(1, Math.round(SettingsData.wellbeingBreakDuration / 60)))
        checked: SettingsData.wellbeingBreaksEnabled
        onToggled: checked => SettingsData.set("wellbeingBreaksEnabled", checked)
    }

    Row {
        width: parent.width
        spacing: Theme.spacingXL
        visible: root.running || root.paused

        WiserClock {
            id: clock
            width: 89
            until: root.paused ? now.getTime() + BreakReminderService.pausedSeconds * 1000 : BreakReminderService.breakStartsAt
        }

        Column {
            width: parent.width - clock.width - dots.width - parent.spacing * 2
            anchors.verticalCenter: parent.verticalCenter

            StyledText {
                text: I18n.tr("%1 min").arg(BreakReminderService.minutesLeft)
                font.pixelSize: Theme.fontSizeDisplay
                font.weight: Font.Light
                color: Theme.surfaceText
            }

            StyledText {
                width: parent.width
                text: root.paused ? I18n.tr("Paused") : I18n.tr("until your break")
                color: Theme.surfaceVariantText
                wrapMode: Text.WordWrap
            }
        }

        Row {
            id: dots
            anchors.verticalCenter: parent.verticalCenter
            spacing: Theme.spacingS
            Accessible.role: Accessible.StaticText
            Accessible.name: I18n.tr("%1 of %2", "round of work, 2 of 4").arg(root.round).arg(BreakReminderService.rounds.length)

            Repeater {
                model: BreakReminderService.rounds

                Rectangle {
                    id: dot
                    required property string modelData

                    width: 8
                    height: 8
                    radius: 4
                    color: modelData === "done" ? Theme.primary : "transparent"
                    border.width: 1.5
                    border.color: modelData === "open" ? Theme.outline : Theme.primary

                    Item {
                        width: 4
                        height: 8
                        clip: true
                        visible: dot.modelData === "now"

                        Rectangle {
                            width: 8
                            height: 8
                            radius: 4
                            color: Theme.primary
                        }
                    }
                }
            }
        }
    }

    Row {
        width: parent.width
        spacing: Theme.spacingS
        visible: root.running || root.paused

        DButton {
            width: (parent.width - parent.spacing) / 2
            buttonHeight: Theme.minimumTouchTargetSize
            variant: "tonal"
            text: root.paused ? I18n.tr("Resume") : I18n.tr("Pause", "break timer action", true)
            onClicked: root.paused ? BreakReminderService.resume() : BreakReminderService.pause()
        }

        DButton {
            width: (parent.width - parent.spacing) / 2
            buttonHeight: Theme.minimumTouchTargetSize
            text: I18n.tr("Break now")
            onClicked: BreakReminderService.breakNow()
        }
    }
}
