import QtQuick
import Quickshell
import qs.Common
import qs.DCommon.Common
import "../../Common/TouchKeyboard.js" as TouchKeys

// The keyboard of the lock screen and of the sign-in screen. It writes into the field itself, so it needs no
// permission to type, and it has the person's own layout: a password may hold any letter.
Rectangle {
    id: root

    property Item target
    property bool expressive: false
    property bool closing: false
    property string waiting: ""

    signal closed
    signal dismissed

    anchors.bottom: parent.bottom
    anchors.horizontalCenter: parent.horizontalCenter
    width: parent.width
    height: keys.implicitHeight
    color: Style.cardSurface
    border.width: Style.layerOutlineWidth
    border.color: Style.outlineMedium
    Keys.onEscapePressed: root.dismissed()
    onOpacityChanged: {
        if (closing && opacity === 0)
            closed();
    }

    Behavior on opacity {
        enabled: root.expressive
        NumberAnimation {
            duration: LockMetrics.effectsDuration
            easing.type: Easing.BezierSpline
            easing.bezierCurve: Style.expressiveCurves.expressiveEffects
        }
    }

    TouchBoard {
        id: keys
        anchors.fill: parent
        path: Quickshell.env("NIRI_SOCKET") ?? ""
        field: true
        onHidden: root.dismissed()
        onTyped: (key, held) => {
            if (!root.target)
                return;
            const now = TouchKeys.write(key, held, root.waiting);
            root.waiting = now.waiting;
            if (now.text)
                root.target.insertText(now.text);
            if (now.asks === "backspace")
                root.target.backspace();
            else if (now.asks === "accept" && root.target.accepted)
                root.target.accepted();
        }
    }
}
