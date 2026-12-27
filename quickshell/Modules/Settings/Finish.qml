pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls

AbstractButton {
    id: root

    required property var tones
    required property real textSize
    implicitHeight: 172
    text: tones.name
    Accessible.role: Accessible.RadioButton
    Accessible.checked: checked

    background: Rectangle {
        radius: 21
        color: root.tones.background
        border.color: root.activeFocus || root.checked || root.hovered ? root.tones.primary : root.tones.outline
        border.width: root.activeFocus ? 3 : root.checked ? 2 : 1
    }

    contentItem: Item {
        Rectangle {
            anchors.fill: parent
            anchors.margins: 8
            anchors.bottomMargin: 55
            radius: 13
            color: root.tones.surface
            clip: true

            Rectangle {
                anchors.centerIn: parent
                width: parent.width * 0.7
                height: 55
                radius: 13
                color: root.tones.surfaceVariant

                Column {
                    anchors.centerIn: parent
                    spacing: 8
                    width: parent.width * 0.72

                    Rectangle {
                        width: parent.width * 0.6
                        height: 5
                        radius: 3
                        color: root.tones.primary
                    }
                    Rectangle {
                        width: parent.width
                        height: 3
                        radius: 2
                        color: root.tones.surfaceVariantText
                    }
                }
            }
        }
        Text {
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 21
            anchors.horizontalCenter: parent.horizontalCenter
            text: root.text
            font.family: "Beonux Sans"
            font.pixelSize: root.textSize
            font.weight: Font.DemiBold
            color: root.tones.surfaceText
        }
        Rectangle {
            visible: root.checked
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            anchors.margins: 21
            width: 13
            height: 13
            radius: width / 2
            color: root.tones.primary
        }
    }
}
