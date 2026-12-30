pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.Common
import qs.Services
import qs.Widgets
import qs.DCommon.Widgets
import "../../Common/WindowPill.js" as Pill

// What can be done with a window, at its top edge. It takes no keyboard: Super and Alt with the letter
// shown do the same.
PanelWindow {
    id: root

    required property var pill
    readonly property var rows: Pill.rows(NiriService.windows, pill.window)
    readonly property int target: 44
    readonly property int space: Theme.spacingXS

    screen: Quickshell.screens.find(s => s.name === pill.output) ?? null
    visible: rows.length > 0
    color: "transparent"

    WlrLayershell.namespace: "beonux:pill"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.exclusiveZone: -1
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

    anchors {
        top: true
        left: true
    }
    margins {
        top: root.pill.y
        left: Pill.left(root.pill, implicitWidth, screen?.width ?? 0, Theme.spacingS)
    }
    implicitWidth: Math.max(1, Math.ceil(content.implicitWidth) + space * 2)
    implicitHeight: Math.max(1, content.implicitHeight + space * 2)

    Rectangle {
        anchors.fill: parent
        color: Theme.surfaceContainer
        border.color: Theme.outline
        border.width: 1
        radius: 18

        Column {
            id: content
            anchors.centerIn: parent
            spacing: root.space

            Repeater {
                model: root.rows

                delegate: Row {
                    id: line
                    required property var modelData
                    required property int index
                    anchors.horizontalCenter: parent.horizontalCenter
                    spacing: root.space

                    // The window manager moves the window with a press that pulls, here and on all of the pill.
                    Item {
                        visible: line.index === 0
                        width: root.target
                        height: root.target

                        DIcon {
                            anchors.centerIn: parent
                            name: "drag_indicator"
                            size: Theme.iconSizeSmall
                            color: Theme.surfaceVariantText
                        }
                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.OpenHandCursor
                        }
                    }

                    Row {
                        visible: line.modelData.label !== ""
                        height: root.target
                        spacing: root.space
                        leftPadding: Theme.spacingS
                        rightPadding: Theme.spacingS

                        DIcon {
                            anchors.verticalCenter: parent.verticalCenter
                            name: line.modelData.icon
                            size: Theme.iconSizeSmall
                            color: said.color
                        }
                        StyledText {
                            id: said
                            anchors.verticalCenter: parent.verticalCenter
                            text: I18n.tr(line.modelData.label)
                            font.pixelSize: Theme.fontSizeSmall
                            font.weight: Theme.fontWeightMedium
                            color: line.modelData.tone === "error" ? Theme.error : line.modelData.tone === "warning" ? Theme.warning : Theme.surfaceVariantText
                        }
                    }

                    Repeater {
                        model: line.modelData.offers

                        delegate: Rectangle {
                            id: offer
                            required property var modelData
                            implicitWidth: words.implicitWidth
                            implicitHeight: root.target
                            radius: Theme.spacingS
                            color: area.containsMouse ? Theme.primary : "transparent"
                            Accessible.role: Accessible.Button
                            Accessible.name: I18n.tr(modelData.label)
                            Accessible.onPressAction: NiriService.send(Pill.request(modelData, root.pill.window))

                            Row {
                                id: words
                                height: parent.height
                                spacing: root.space
                                leftPadding: Theme.spacingS
                                rightPadding: Theme.spacingS

                                DIcon {
                                    anchors.verticalCenter: parent.verticalCenter
                                    name: offer.modelData.icon
                                    size: Theme.iconSizeSmall
                                    color: name.color
                                }
                                StyledText {
                                    id: name
                                    anchors.verticalCenter: parent.verticalCenter
                                    text: I18n.tr(offer.modelData.label)
                                    font.pixelSize: Theme.fontSizeMedium
                                    color: area.containsMouse ? Theme.primaryText : Theme.surfaceText
                                }
                                StyledText {
                                    anchors.verticalCenter: parent.verticalCenter
                                    visible: text !== ""
                                    text: offer.modelData.key
                                    font.pixelSize: Theme.fontSizeSmall
                                    color: area.containsMouse ? Theme.primaryText : Theme.surfaceVariantText
                                }
                            }
                            MouseArea {
                                id: area
                                anchors.fill: parent
                                hoverEnabled: true
                                cursorShape: Qt.PointingHandCursor
                                onClicked: NiriService.send(Pill.request(offer.modelData, root.pill.window))
                            }
                        }
                    }

                    // Super with the letter alone is another key: Super and A opens the control centre.
                    StyledText {
                        height: root.target
                        visible: line.index === 0
                        verticalAlignment: Text.AlignVCenter
                        rightPadding: Theme.spacingS
                        text: I18n.tr("Super + Alt", "hint in the pill of a window: the keys for the letters shown")
                        font.pixelSize: Theme.fontSizeSmall
                        color: Theme.surfaceVariantText
                    }
                }
            }
        }
    }
}
