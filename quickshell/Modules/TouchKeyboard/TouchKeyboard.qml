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
    // It opened for a field, so it closes with it. One that the person opened stays.
    property bool forField: false
    // The one that was touched last: it stays when the person takes the mouse.
    property var glass: null
    readonly property string touched: NiriService.touchedOutput
    readonly property bool allowed: glass !== null && !SessionService.locked

    Connections {
        target: NiriService

        function onTextWanted(wanted) {
            if (!wanted) {
                fieldLeft.restart();
                return;
            }
            fieldLeft.stop();
            root.forField = root.forField || !root.open;
            root.open = true;
        }
    }

    // From one field to the next the first is left before the second is wanted.
    Timer {
        id: fieldLeft
        interval: 250
        onTriggered: {
            if (root.forField)
                root.open = false;
        }
    }

    // The panel that is open on this screen, or null.
    property var panel: null

    Connections {
        target: PopoutManager

        function onPopoutChanged() {
            root.panel = PopoutManager.getActivePopout(root.glass);
        }
    }

    onOpenChanged: forField = forField && open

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
        // A panel may reach under it, and opens the keyboard itself when a finger goes into its field.
        active: root.allowed && !root.open && root.touched !== "" && !root.panel?.shouldBeVisible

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

            TouchBoard {
                id: keys
                anchors.fill: parent
                path: NiriService.socketPath
                onTyped: (key, held) => {
                    const request = Keys.request(key, held);
                    if (request)
                        send(request);
                }
                onHidden: root.open = false
            }
        }
    }
}
