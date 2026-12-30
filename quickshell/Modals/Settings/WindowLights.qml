pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Templates as T

// The red, yellow and green window buttons, for System Settings only (docs/DESIGN-SYSTEM.md in beonux-core).
// They are drawn from shapes, and take their colours and names from the window that uses them.
Row {
    id: root

    required property color closeColor
    required property color hideColor
    required property color maximizeColor
    required property color inactiveColor
    required property color focusColor
    required property string closeText
    required property string hideText
    required property string maximizeText
    property bool maximized: false
    property bool windowActive: true
    readonly property bool showSigns: hover.hovered || closeLight.visualFocus || hideLight.visualFocus || maximizeLight.visualFocus

    signal closeRequested
    signal hideRequested
    signal maximizeRequested

    HoverHandler {
        id: hover
    }

    component Bar: Rectangle {
        anchors.centerIn: parent
        width: 7
        height: 1.5
        radius: height / 2
        color: "#B3000000"
        antialiasing: true
    }

    component Light: T.AbstractButton {
        id: light

        required property color activeColor
        readonly property color dotColor: root.windowActive || root.showSigns ? activeColor : root.inactiveColor
        property alias signs: sign.data

        implicitWidth: 24
        implicitHeight: 24
        focusPolicy: Qt.StrongFocus
        hoverEnabled: true
        Accessible.role: Accessible.Button
        Accessible.onPressAction: click()
        Keys.onReturnPressed: click()
        Keys.onEnterPressed: click()

        background: Item {
            Rectangle {
                anchors.centerIn: parent
                width: 22
                height: 22
                radius: height / 2
                color: "transparent"
                border.width: 2
                border.color: root.focusColor
                visible: light.visualFocus
            }

            Rectangle {
                anchors.centerIn: parent
                width: 14
                height: 14
                radius: height / 2
                color: light.pressed ? Qt.darker(light.dotColor, 1.2) : light.dotColor
                border.width: 1
                border.color: "#2E000000"

                Item {
                    id: sign
                    anchors.fill: parent
                    visible: root.showSigns
                }
            }
        }
    }

    Light {
        id: closeLight
        objectName: "closeWindow"
        activeColor: root.closeColor
        Accessible.name: root.closeText
        onClicked: root.closeRequested()
        signs: [
            Bar {
                rotation: 45
            },
            Bar {
                rotation: -45
            }
        ]
    }

    Light {
        id: hideLight
        objectName: "hideWindow"
        activeColor: root.hideColor
        Accessible.name: root.hideText
        onClicked: root.hideRequested()
        signs: Bar {}
    }

    Light {
        id: maximizeLight
        objectName: "maximizeWindow"
        activeColor: root.maximizeColor
        Accessible.name: root.maximizeText
        onClicked: root.maximizeRequested()
        signs: [
            Bar {},
            Bar {
                rotation: 90
                visible: !root.maximized
            }
        ]
    }
}
