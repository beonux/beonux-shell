import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services

// The tree and the name of The Wiser One, under a quote.
Row {
    id: root

    property alias markSize: mark.width
    property alias textSize: name.font.pixelSize

    spacing: Theme.spacingS

    WiserMark {
        id: mark
        height: width
        anchors.verticalCenter: parent.verticalCenter
        color: WiserPalette.ink
    }

    StyledText {
        id: name
        anchors.verticalCenter: parent.verticalCenter
        text: DailyQuoteService.author
        color: WiserPalette.ink
    }
}
