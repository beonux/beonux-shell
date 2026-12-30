pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.Common
import qs.Services
import qs.Widgets
import qs.DCommon.Widgets
import "../../Common/Agent.js" as Agent

// The question of an agent, in front of everything. The window manager knows this window by its name and counts a
// yes only after a person pressed something in it, so the name must stay.
PanelWindow {
    id: root

    required property var agent
    readonly property bool uses: Agent.uses(agent)
    readonly property int targetHeight: Math.max(Theme.buttonHeightS, Theme.smallestTarget)

    function answer(yes, use) {
        NiriService.send(Agent.answer(agent, yes, use));
    }

    screen: Quickshell.screens.find(s => s.name === NiriService.currentOutput) ?? Quickshell.screens[0]
    color: "transparent"

    WlrLayershell.namespace: "beonux:agent"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.exclusiveZone: -1
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.Exclusive

    implicitWidth: Math.min(480, (screen?.width ?? 480) - Theme.spacingL * 2)
    implicitHeight: content.implicitHeight + Theme.spacingXL * 2

    // The window manager takes no answer in the first second, when a press was meant for what was here before.
    Timer {
        id: read
        interval: 1300
        running: true
    }

    FocusScope {
        anchors.fill: parent
        focus: true
        Keys.onEscapePressed: root.answer(false, false)

        Rectangle {
            anchors.fill: parent
            color: Theme.surfaceContainer
            border.color: Theme.outline
            border.width: 1
            radius: Theme.cornerRadius
            Accessible.role: Accessible.Dialog
            Accessible.name: title.text
            Accessible.description: about.text
        }

        Column {
            id: content
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.margins: Theme.spacingXL
            spacing: Theme.spacingM

            DIcon {
                name: root.uses ? "mouse" : "visibility"
                size: Theme.iconSizeLarge
                color: Theme.primary
            }
            StyledText {
                id: title
                width: parent.width
                wrapMode: Text.Wrap
                textFormat: Text.PlainText
                text: (root.uses ? I18n.tr("%1 wants to use your computer", "question about an agent, %1 is its name") : I18n.tr("%1 wants to see your screen", "question about an agent, %1 is its name")).arg(root.agent.name)
                font.pixelSize: Theme.fontSizeXLarge
                font.weight: Theme.fontWeightMedium
                color: Theme.surfaceText
            }
            StyledText {
                id: about
                width: parent.width
                wrapMode: Text.Wrap
                textFormat: Text.PlainText
                text: root.uses ? I18n.tr("It will see your open windows, click and type in them until you stop it. It cannot use terminals, passwords or System Settings. It waits as soon as you touch something. The pictures go to this agent and may leave your computer.") : I18n.tr("It will see your open windows until you stop it. It cannot click or type. The pictures go to this agent and may leave your computer.")
                font.pixelSize: Theme.fontSizeMedium
                color: Theme.surfaceText
            }
            StyledText {
                width: parent.width
                visible: root.agent.program !== ""
                wrapMode: Text.WrapAnywhere
                textFormat: Text.PlainText
                text: I18n.tr("Started by %1", "question about an agent, %1 is the file of a program").arg(root.agent.program)
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.surfaceVariantText
            }

            // Long words in another language go to a second line.
            Flow {
                width: parent.width
                layoutDirection: Qt.RightToLeft
                topPadding: Theme.spacingS
                spacing: Theme.spacingS

                DButton {
                    id: all
                    visible: root.uses
                    text: I18n.tr("Allow Use")
                    variant: "tonal"
                    buttonHeight: root.targetHeight
                    enabled: !read.running
                    KeyNavigation.tab: no
                    KeyNavigation.left: yes
                    onClicked: root.answer(true, true)
                }
                DButton {
                    id: yes
                    text: root.uses ? I18n.tr("Only Look") : I18n.tr("Allow Looking")
                    variant: "tonal"
                    buttonHeight: root.targetHeight
                    enabled: !read.running
                    KeyNavigation.tab: root.uses ? all : no
                    KeyNavigation.left: no
                    KeyNavigation.right: root.uses ? all : null
                    onClicked: root.answer(true, false)
                }

                DButton {
                    id: no
                    focus: true
                    text: I18n.tr("Don't Allow")
                    buttonHeight: root.targetHeight
                    KeyNavigation.tab: yes
                    KeyNavigation.right: yes
                    Component.onCompleted: forceActiveFocus(Qt.TabFocusReason)
                    onClicked: root.answer(false, false)
                }
            }
        }
    }
}
