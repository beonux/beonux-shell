pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.Common
import qs.Services
import qs.Modules.Wiser

PanelWindow {
    id: root

    property int remainingSeconds: 0
    // The words stand on the screen that was in use when the break began. Another one shows only the sky.
    property bool speaks: false

    // the surface holds the keyboard on every screen, so each way out hides it before it asks the service for anything
    function updateRemaining() {
        remainingSeconds = Math.max(0, Math.ceil((BreakReminderService.breakEndsAt - Date.now()) / 1000));
        if (remainingSeconds <= 0)
            visible = false;
    }

    function skip() {
        visible = false;
        BreakReminderService.skip();
    }

    function snooze() {
        visible = false;
        BreakReminderService.snooze();
    }

    color: WiserPalette.under

    WlrLayershell.namespace: "dms:break-reminder"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.exclusiveZone: -1
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.Exclusive

    anchors {
        left: true
        right: true
        top: true
        bottom: true
    }

    Component.onCompleted: {
        // Whoever comes back from a break finds the desktop, not the panel that was open before.
        PopoutManager.closeAllPopouts();
        speaks = Quickshell.screens.length < 2 || (CompositorService.currentFocusedScreen() ?? Quickshell.screens[0]) === screen;
        updateRemaining();
        keyScope.forceActiveFocus();
    }

    Timer {
        interval: 1000
        repeat: true
        running: true
        onTriggered: root.updateRemaining()
    }

    FocusScope {
        id: keyScope
        anchors.fill: parent
        focus: true
        Keys.onEscapePressed: {
            if (SettingsData.wellbeingBreakAllowSkip || BreakReminderService.previewing)
                root.skip();
        }

        WiserBreak {
            anchors.fill: parent
            speaks: root.speaks
            secondsLeft: root.remainingSeconds
            until: BreakReminderService.breakEndsAt
            onLater: root.snooze()
            onEnd: root.skip()
        }
    }
}
