pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.DCommon.Common as DCommon

Item {
    id: root

    readonly property color inkColor: Theme.onSurfaceVariant

    Column {
        anchors.centerIn: parent
        width: parent.width - Theme.spacingL * 2
        spacing: Theme.spacingM

        DIcon {
            anchors.horizontalCenter: parent.horizontalCenter
            name: "music_note"
            size: Theme.iconSizeLarge
            color: root.inkColor
        }

        StyledText {
            width: parent.width
            text: I18n.tr("No media found.", "Media player empty state when no player is running")
            color: root.inkColor
            fontToken: DCommon.Fonts.display
            font.pixelSize: Theme.fontSizeXXLarge
            horizontalAlignment: Text.AlignHCenter
        }
    }
}
