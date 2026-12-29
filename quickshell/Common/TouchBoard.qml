pragma ComponentBehavior: Bound

import QtQuick
import Quickshell.Io
import qs.DCommon.Common
import qs.DCommon.Widgets
import "TouchKeyboard.js" as Keys

// The keys of the keyboard on the screen, in the person's own layout. The desktop, the lock screen and the
// sign-in screen show the same ones. What a key does is up to them.
Item {
    id: board

    // Where the window manager answers.
    required property string path
    // For one field there are no keys for moving about.
    property bool field: false
    property var rows: []
    property var held: Keys.nothing
    readonly property int row: Keys.height(width)
    readonly property real unit: (width - Keys.gap) / Keys.wide

    signal typed(var key, var held)
    signal hidden

    implicitHeight: Keys.full(width)

    function send(request) {
        way.send(request);
    }

    function touch(key) {
        if (key.name === "Hide keyboard") {
            hidden();
        } else if (key.name === "Next layout") {
            send({
                "Action": {
                    "SwitchLayout": {
                        "layout": "Next"
                    }
                }
            });
            send("\"BeonuxKeys\"");
        } else {
            const now = Keys.hold(held, key.name);
            if (now)
                held = now;
            else
                type(key);
        }
    }

    function type(key) {
        if (key.says && !Keys.says(key, held))
            return;
        typed(key, held);
        held = Keys.after(held);
    }

    DSocket {
        id: way
        path: board.path
        connected: board.path !== ""
        onConnectionStateChanged: send("\"BeonuxKeys\"")
        parser: SplitParser {
            onRead: line => {
                const told = JSON.parse(line).Ok?.BeonuxKeys;
                if (told)
                    board.rows = Keys.rows(told, board.field);
            }
        }
    }

    Column {
        x: Keys.gap
        y: Keys.gap
        spacing: Keys.gap

        Repeater {
            model: board.rows

            delegate: Row {
                id: line
                required property var modelData
                spacing: Keys.gap

                Repeater {
                    model: line.modelData

                    delegate: Rectangle {
                        id: key
                        required property var modelData
                        readonly property bool gone: modelData.gone === true
                        readonly property bool down: finger.isDown
                        readonly property bool on: Keys.isHeld(board.held, modelData.name)
                        readonly property string says: Keys.says(modelData, board.held)
                        readonly property color ink: down || on ? Style.primaryText : Style.surfaceText

                        width: modelData.share * board.unit - Keys.gap
                        height: board.row
                        radius: Style.spacingS
                        // Room without a key keeps its place in the row.
                        opacity: gone ? 0 : 1
                        color: down || on ? Style.primary : Style.surfaceContainerHighest
                        // Shift that stays has an edge, not only a colour.
                        border.width: modelData.name === "Shift" && board.held.shift === 2 ? 3 : 0
                        border.color: Style.surfaceText
                        Accessible.role: Accessible.Button
                        Accessible.ignored: gone
                        Accessible.name: modelData.name ? I18n.tr(modelData.name, "key") : says
                        Accessible.onPressAction: board.touch(modelData)

                        DIcon {
                            anchors.centerIn: parent
                            visible: key.modelData.icon !== ""
                            name: key.modelData.icon
                            size: Style.iconSize
                            color: key.ink
                        }
                        StyledText {
                            anchors.centerIn: parent
                            visible: key.modelData.icon === "" && key.modelData.name !== "Space"
                            text: key.modelData.name === "Shift" ? I18n.tr("Shift", "key") : key.says
                            font.pixelSize: key.modelData.name ? Style.fontSizeMedium : Style.fontSizeXLarge
                            color: key.ink
                        }
                        // Each key has its own finger, so two thumbs can type.
                        MultiPointTouchArea {
                            id: finger
                            property bool isDown: false
                            anchors.fill: parent
                            enabled: !key.gone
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
                                // The finger may have left while the computer was busy.
                                Qt.callLater(() => key.down && board.type(key.modelData));
                            }
                        }
                    }
                }
            }
        }
    }
}
