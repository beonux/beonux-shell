import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Modules.Plugins
import qs.Services

// The Wiser One in the bar. It opens the quote of the day, and tells how long it is until a break.
PluginComponent {
    id: root

    readonly property bool timing: BreakReminderService.phase === "work" || BreakReminderService.phase === "warning" || BreakReminderService.phase === "paused"
    readonly property bool soon: timing && BreakReminderService.minutesLeft <= 1
    readonly property string timeLeft: !timing ? "" : (soon ? I18n.tr("Break in 1 min") : I18n.tr("%1 min").arg(BreakReminderService.minutesLeft))
    readonly property color tint: soon ? Theme.widgetActiveTextColor : Theme.widgetTextColor

    pluginId: "dailyQuote"
    layerNamespacePlugin: "daily-quote"
    popoutWidth: Math.min(610, (parentScreen?.width ?? 1280) - Theme.spacingL * 2)
    popoutPadding: 0

    Accessible.role: Accessible.Button
    Accessible.name: timing ? DailyQuoteService.author + ", " + timeLeft : DailyQuoteService.author
    Accessible.onPressAction: triggerPopout()

    horizontalBarPill: Component {
        Row {
            spacing: Theme.spacingXS

            WiserMark {
                width: root.iconSize
                height: width
                anchors.verticalCenter: parent.verticalCenter
                color: root.tint
                share: root.timing ? BreakReminderService.workLeft : 1
            }

            StyledText {
                anchors.verticalCenter: parent.verticalCenter
                visible: root.timing
                text: root.timeLeft
                font.pixelSize: root.textSize
                font.weight: Font.Medium
                font.features: {
                    "tnum": 1
                }
                color: root.tint
            }
        }
    }

    verticalBarPill: Component {
        WiserMark {
            width: root.iconSize
            height: width
            color: root.tint
            share: root.timing ? BreakReminderService.workLeft : 1
        }
    }

    popoutContent: Component {
        WiserCard {
            property var parentPopout: null

            corner: parentPopout?.surfaceCornerRadii?.x ?? Theme.cornerRadiusXL
        }
    }
}
