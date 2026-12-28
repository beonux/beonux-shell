pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.Common
import qs.DCommon.Common as DCommon
import qs.DCommon.Widgets
import qs.Services
import qs.Widgets
import "../../Common/TouchKeyboard.js" as Keys

// A keyboard for a person who has only the screen. The window manager says what each key says, and
// presses it in the app in use, but only while a finger is on this surface.
Scope {
    id: root

    property bool open: false
    // The one that was touched last: it stays when the person takes the mouse.
    property var glass: null
    readonly property string touched: NiriService.touchedOutput
    readonly property bool allowed: glass !== null && !SessionService.locked

    Binding {
        target: NiriService
        property: "keyboardOutput"
        value: root.allowed && root.open ? root.glass.name : ""
    }

    Binding {
        target: NiriService
        property: "keyboardHeight"
        value: root.allowed && root.open ? Keys.full(root.glass.width) : 0
    }

    onTouchedChanged: {
        glass = Quickshell.screens.find(s => s.name === touched) ?? glass;
        Theme.fingersUsed = Theme.fingersUsed || touched !== "";
    }

    Loader {
        active: root.allowed && !root.open && root.touched !== ""

        sourceComponent: PanelWindow {
            screen: root.glass
            color: "transparent"
            WlrLayershell.namespace: "beonux:keyboard-button"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
            exclusiveZone: 0
            anchors {
                right: true
                bottom: true
            }
            margins {
                right: Theme.spacingM
                bottom: Theme.spacingM
            }
            implicitWidth: 55
            implicitHeight: 55

            Rectangle {
                anchors.fill: parent
                radius: Theme.spacingM
                color: Theme.surfaceContainer
                border.color: Theme.outline
                border.width: 1
                Accessible.role: Accessible.Button
                Accessible.name: I18n.tr("Show keyboard")
                Accessible.onPressAction: root.open = true

                DIcon {
                    anchors.centerIn: parent
                    name: "keyboard"
                    size: Theme.iconSize
                    color: Theme.surfaceText
                }
                MouseArea {
                    anchors.fill: parent
                    onClicked: root.open = true
                }
            }
        }
    }

    Loader {
        active: root.allowed && root.open

        sourceComponent: PanelWindow {
            id: board

            property var rows: []
            property var held: Keys.nothing
            readonly property int space: Keys.gap
            readonly property int row: Keys.height(width)
            readonly property real unit: (width - space) / Keys.wide

            function touch(key) {
                if (key.name === "Hide keyboard") {
                    root.open = false;
                } else if (key.name === "Next layout") {
                    way.send({
                        "Action": {
                            "SwitchLayout": {
                                "layout": "Next"
                            }
                        }
                    });
                    way.send("\"BeonuxKeys\"");
                } else {
                    const now = Keys.hold(held, key.name);
                    if (now)
                        held = now;
                    else
                        type(key);
                }
            }

            function type(key) {
                const request = Keys.request(key, held);
                if (!request)
                    return;
                way.send(request);
                held = Keys.after(held);
            }

            screen: root.glass
            color: Theme.surfaceContainer
            WlrLayershell.namespace: "beonux:keyboard"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
            anchors {
                left: true
                right: true
                bottom: true
            }
            implicitHeight: Keys.full(width)

            DCommon.DSocket {
                id: way
                path: NiriService.socketPath
                connected: true
                onConnectionStateChanged: send("\"BeonuxKeys\"")
                parser: SplitParser {
                    onRead: line => {
                        const told = JSON.parse(line).Ok?.BeonuxKeys;
                        if (told)
                            board.rows = Keys.rows(told);
                    }
                }
            }

            Column {
                x: board.space
                y: board.space
                spacing: board.space

                Repeater {
                    model: board.rows

                    delegate: Row {
                        id: line
                        required property var modelData
                        spacing: board.space

                        Repeater {
                            model: line.modelData

                            delegate: Rectangle {
                                id: key
                                required property var modelData
                                readonly property bool down: finger.isDown
                                readonly property bool on: Keys.isHeld(board.held, modelData.name)
                                readonly property string says: Keys.says(modelData, board.held)
                                readonly property color ink: down || on ? Theme.primaryText : Theme.surfaceText

                                width: modelData.share * board.unit - board.space
                                height: board.row
                                radius: Theme.spacingS
                                color: down || on ? Theme.primary : Theme.surfaceContainerHighest
                                // Shift that stays has an edge, not only a colour.
                                border.width: modelData.name === "Shift" && board.held.shift === 2 ? 3 : 0
                                border.color: Theme.surfaceText
                                Accessible.role: Accessible.Button
                                Accessible.name: modelData.name ? I18n.tr(modelData.name, "key") : says
                                Accessible.onPressAction: board.touch(modelData)

                                DIcon {
                                    anchors.centerIn: parent
                                    visible: key.modelData.icon !== ""
                                    name: key.modelData.icon
                                    size: Theme.iconSize
                                    color: key.ink
                                }
                                StyledText {
                                    anchors.centerIn: parent
                                    visible: key.modelData.icon === "" && key.modelData.name !== "Space"
                                    text: key.modelData.name === "Shift" ? I18n.tr("Shift", "key") : key.says
                                    font.pixelSize: key.modelData.name ? Theme.fontSizeMedium : Theme.fontSizeXLarge
                                    color: key.ink
                                }
                                // Each key has its own finger, so two thumbs can type.
                                MultiPointTouchArea {
                                    id: finger
                                    property bool isDown: false
                                    anchors.fill: parent
                                    maximumTouchPoints: 1
                                    onPressed: {
                                        isDown = true;
                                        board.touch(key.modelData);
                                    }
                                    onReleased: isDown = false
                                    onCanceled: isDown = false
                                }
                                Timer {
                                    interval: again ? 50 : 400
                                    property bool again: false
                                    running: key.down && Keys.repeats(key.modelData)
                                    repeat: true
                                    onRunningChanged: again = false
                                    onTriggered: {
                                        again = true;
                                        board.type(key.modelData);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
