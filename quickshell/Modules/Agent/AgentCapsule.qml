pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.Common
import qs.Services
import qs.Widgets
import qs.DCommon.Widgets
import "../../Common/Agent.js" as Agent

// Who sees the desktop now, and the way to stop it: in the middle of the bar, on every screen, also in front of an
// app that fills it. It is no part of the bar's own list, so nobody can lose the Stop button.
PanelWindow {
    id: root

    required property var agent
    readonly property int target: Math.max(26, Theme.smallestTarget)

    color: "transparent"
    WlrLayershell.namespace: "beonux:agent-bar"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.exclusiveZone: -1
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

    anchors.top: true
    margins.top: 5
    implicitWidth: content.implicitWidth
    implicitHeight: target + 8

    Rectangle {
        anchors.fill: parent
        radius: height / 2
        color: Theme.surfaceContainer
        border.color: Agent.waits(root.agent) ? Theme.outline : Theme.warning
        border.width: 1

        Row {
            id: content
            anchors.verticalCenter: parent.verticalCenter
            leftPadding: Theme.spacingM
            rightPadding: 4
            spacing: Theme.spacingS

            DIcon {
                anchors.verticalCenter: parent.verticalCenter
                name: Agent.waits(root.agent) ? "pause" : Agent.uses(root.agent) ? "mouse" : "visibility"
                size: Theme.iconSizeSmall
                color: Agent.waits(root.agent) ? Theme.surfaceText : Theme.warning
            }
            StyledText {
                anchors.verticalCenter: parent.verticalCenter
                textFormat: Text.PlainText
                text: (Agent.waits(root.agent) ? I18n.tr("%1 waits", "an agent that may not see the screen now, %1 is its name") : Agent.uses(root.agent) ? I18n.tr("%1 uses your computer", "an agent, %1 is its name") : I18n.tr("%1 sees your screen", "an agent, %1 is its name")).arg(root.agent.name)
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.surfaceText
            }
            DButton {
                visible: Agent.waits(root.agent)
                text: I18n.tr("Continue")
                variant: "tonal"
                buttonHeight: root.target
                minimumWidth: root.target
                onClicked: NiriService.send(Agent.goOn)
            }
            DButton {
                text: I18n.tr("Stop")
                buttonHeight: root.target
                minimumWidth: root.target
                tooltipText: I18n.tr("Super + Alt + Escape", "keys that stop an agent")
                onClicked: NiriService.send(Agent.stop)
            }
        }
    }
}
