import QtQuick
import Quickshell
import Quickshell.Widgets
import qs.Common
import qs.DCommon.Widgets
import qs.Services

// The quote of the day over treetops in the fog, the break timer under it, and the month beside them.
Item {
    id: root

    property real corner: Theme.cornerRadiusXL
    // The golden section. A narrow screen has no room for the month.
    readonly property bool wide: width >= 520
    readonly property real sayWidth: wide ? Math.round(width * 0.618) : width

    implicitHeight: Math.max(say.height, wide ? month.height + 34 + 21 : 0)

    SystemClock {
        id: clock
        precision: SystemClock.Minutes
    }

    Column {
        id: say
        width: root.sayWidth

        ClippingRectangle {
            id: picture
            width: parent.width
            height: words.height + 34 + 89
            color: WiserPalette.under
            topLeftRadius: root.corner
            topRightRadius: root.wide ? 0 : root.corner

            Image {
                // The photograph is 16 to 10, and only as many of its points are read as are shown.
                height: Math.max(377, picture.height, picture.width / 1.6)
                width: height * 1.6
                sourceSize.height: height * Screen.devicePixelRatio
                x: (picture.width - width) * 0.62
                y: picture.height - height
                source: WiserPalette.sky
                asynchronous: false
                Accessible.ignored: true
            }

            Column {
                id: words
                x: 34
                y: 34
                width: parent.width - 68
                spacing: 13

                WiserWords {
                    room: words.width
                    font.pixelSize: Theme.fontSizeXLarge
                    lineHeight: Math.round(font.pixelSize * 31 / 21)
                }

                WiserSignature {
                    markSize: 16
                    textSize: Theme.fontSizeSmall
                }
            }
        }

        WiserTimer {
            x: 34
            width: parent.width - 68
            topPadding: 21
            bottomPadding: 34
        }
    }

    Rectangle {
        x: root.sayWidth
        width: 1
        height: root.height
        color: Theme.outlineVariant
        visible: root.wide
    }

    WiserMonth {
        id: month
        x: root.sayWidth + 21
        y: 34
        width: root.width - root.sayWidth - 42
        visible: root.wide
        date: clock.date
    }
}
