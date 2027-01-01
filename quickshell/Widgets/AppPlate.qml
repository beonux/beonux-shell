import QtQuick
import qs.Common

// The tile of Beonux behind the picture of an app that has none of its own, so that every app has the same width and
// height. The picture takes the first golden step of the tile, as in the apps that come with the image.
Image {
    id: root

    required property string icon
    property real size: parent ? Math.min(parent.width, parent.height) : 0
    readonly property bool used: Paths.needsPlate(icon) && status === Image.Ready
    // How much of the size the picture takes, and the room that is left on each side of it.
    readonly property real share: used ? 0.618034 * 108 / 128 : 1
    readonly property real inset: size * (1 - share) / 2

    anchors.centerIn: parent
    width: size
    height: size
    sourceSize: Qt.size(Math.ceil(size * Screen.devicePixelRatio), Math.ceil(size * Screen.devicePixelRatio))
    source: Paths.needsPlate(icon) ? Paths.themedIconPath("beonux-plate") : ""
    visible: used
    smooth: true
    mipmap: true
}
