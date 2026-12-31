pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.Common
import qs.Services
import qs.Widgets
import qs.DCommon.Widgets
import "../../Common/ToolQuestion.js" as Tool

// The question whether an agent may call one tool, in front of everything. The window manager knows this window by its name and counts a yes
// only after a person pressed something in it, so the name must stay.
PanelWindow {
    id: root

    required property var question
    readonly property int targetHeight: Math.max(Theme.buttonHeightS, Theme.smallestTarget)

    function answer(said) {
        NiriService.send(Tool.answer(question, said));
    }

    screen: Quickshell.screens.find(s => s.name === NiriService.currentOutput) ?? Quickshell.screens[0]
    color: "transparent"

    WlrLayershell.namespace: "beonux:tool"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.exclusiveZone: -1
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.Exclusive

    implicitWidth: Math.min(480, (screen?.width ?? 480) - Theme.spacingL * 2)
    implicitHeight: content.implicitHeight + Theme.spacingXL * 2

    // The window manager takes no yes in the first second, when a press was meant for what was here before.
    Timer {
        id: read
        interval: 1300
        running: true
    }

    FocusScope {
        anchors.fill: parent
        focus: true
        Keys.onEscapePressed: root.answer(Tool.NO)
        Keys.onUpPressed: given.contentY = Math.max(0, given.contentY - Theme.spacingXL)
        Keys.onDownPressed: given.contentY = Math.max(0, Math.min(given.contentHeight - given.height, given.contentY + Theme.spacingXL))

        Rectangle {
            anchors.fill: parent
            color: Theme.surfaceContainer
            border.color: Theme.outline
            border.width: 1
            radius: Theme.cornerRadius
            Accessible.role: Accessible.Dialog
            Accessible.name: title.text
            Accessible.description: about.text + "\n" + root.question.about
        }

        Column {
            id: content
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.margins: Theme.spacingXL
            spacing: Theme.spacingM

            DIcon {
                name: "build"
                size: Theme.iconSizeLarge
                color: Theme.primary
            }
            StyledText {
                id: title
                width: parent.width
                wrapMode: Text.Wrap
                textFormat: Text.PlainText
                text: I18n.tr("%1 wants to use a tool", "question about a tool, %1 is the name of an agent").arg(root.question.agent)
                font.pixelSize: Theme.fontSizeXLarge
                font.weight: Theme.fontWeightMedium
                color: Theme.surfaceText
            }
            StyledText {
                id: about
                width: parent.width
                wrapMode: Text.Wrap
                textFormat: Text.PlainText
                text: Tool.named(I18n.tr("“%1” from “%2”", "question about a tool, %1 is its name, %2 the program that has it"), root.question.tool, root.question.server)
                font.pixelSize: Theme.fontSizeMedium
                font.weight: Theme.fontWeightMedium
                color: Theme.surfaceText
            }
            Rectangle {
                width: parent.width
                height: given.height + Theme.spacingM * 2
                visible: root.question.about !== ""
                color: Theme.surfaceContainerHigh
                radius: Theme.cornerRadius

                DFlickable {
                    id: given
                    x: Theme.spacingM
                    y: Theme.spacingM
                    width: parent.width - Theme.spacingM * 2
                    height: Math.min(words.implicitHeight, Math.round((root.screen?.height ?? 720) * 0.4))
                    contentHeight: words.implicitHeight
                    clip: true

                    // A gap between the parts, so that the end of a long one does not look like the next.
                    Column {
                        id: words
                        width: given.width - Theme.spacingM
                        spacing: Theme.spacingM

                        Repeater {
                            model: root.question.about.split("\n")

                            StyledText {
                                required property string modelData
                                width: words.width
                                wrapMode: Text.WrapAnywhere
                                textFormat: Text.PlainText
                                text: modelData
                                font.family: Theme.monoFontFamily
                                font.pixelSize: Theme.fontSizeSmall
                                color: Theme.surfaceText
                            }
                        }
                    }
                }
            }
            StyledText {
                width: parent.width
                // It keeps its place at the end too, so that no button moves under a finger.
                visible: given.contentHeight > given.height
                opacity: given.atYEnd ? 0 : 1
                horizontalAlignment: Text.AlignHCenter
                textFormat: Text.PlainText
                text: I18n.tr("Scroll to see the rest")
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.surfaceText
            }
            StyledText {
                width: parent.width
                wrapMode: Text.Wrap
                textFormat: Text.PlainText
                text: I18n.tr("Until it closes, the agent may then use this tool as often as it likes, also for other things.")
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
                    id: session
                    text: I18n.tr("Allow Until It Closes")
                    variant: "tonal"
                    buttonHeight: root.targetHeight
                    enabled: !read.running
                    KeyNavigation.tab: no
                    KeyNavigation.left: once
                    onClicked: root.answer(Tool.SESSION)
                }
                DButton {
                    id: once
                    text: I18n.tr("Allow Once")
                    variant: "tonal"
                    buttonHeight: root.targetHeight
                    enabled: !read.running
                    KeyNavigation.tab: session
                    KeyNavigation.left: no
                    KeyNavigation.right: session
                    onClicked: root.answer(Tool.ONCE)
                }
                DButton {
                    id: no
                    focus: true
                    text: I18n.tr("Don't Allow")
                    buttonHeight: root.targetHeight
                    KeyNavigation.tab: once
                    KeyNavigation.right: once
                    Component.onCompleted: forceActiveFocus(Qt.TabFocusReason)
                    onClicked: root.answer(Tool.NO)
                }
            }
        }
    }
}
