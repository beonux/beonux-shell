import QtQuick
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets

// What the plugin that is asked says, in full. The rows below it hold one line each.
Item {
    id: root

    property var controller: null
    property real most: 0
    readonly property string answer: controller?.activePluginId ? PluginService.pluginInstances[controller.activePluginId]?.answer ?? "" : ""

    visible: answer !== ""
    height: visible ? Math.min(words.implicitHeight + Theme.spacingM * 2, most) : 0

    DFlickable {
        anchors.fill: parent
        anchors.margins: Theme.spacingM
        contentHeight: words.implicitHeight
        clip: true

        StyledText {
            id: words
            width: parent.width
            text: root.answer
            textFormat: Text.PlainText
            wrapMode: Text.Wrap
            font.pixelSize: Theme.fontSizeMedium
            lineHeight: 1.3
            color: Theme.surfaceText
        }
    }
}
