pragma Singleton

import QtQuick
import qs.Common

// The colours on the photograph. It is the same on every computer, so they do not follow the colours of the desktop.
// Measured on it: words 8.7 to 1 at least, the marks and hands of the clock 15 to 1.
QtObject {
    readonly property bool light: Theme.isLightMode
    readonly property color ink: light ? "#1c1a24" : "#f1f0f8"
    readonly property color faceTop: light ? "#ffffff" : "#0a0b14"
    readonly property color faceEdge: light ? "#f1f1f4" : "#000000"
    readonly property color rim: light ? "#6c7086" : "#9ca0c8"
    readonly property color hands: light ? "#1c1a24" : "#ececf6"
    readonly property color accent: light ? "#393d8f" : "#acb2ff"
    readonly property color under: light ? "#d5dce6" : "#2b3058"
    readonly property url sky: Qt.resolvedUrl("../../pictures/sky-" + (light ? "light" : "dark") + ".jpg")
}
