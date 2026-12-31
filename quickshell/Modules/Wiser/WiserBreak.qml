import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services
import "../../Common/Format.js" as Format

// A break: the sky over the trees, the quote of the day, and a watch with an arc until the end. A screen that does not speak has only the sky.
Item {
    id: root

    property bool speaks: true
    property int secondsLeft: 0
    property real until: 0
    // Drawn for a screen of 1080 lines. A low one gets the smaller sizes.
    readonly property bool low: height < 800

    signal later
    signal end

    Image {
        anchors.fill: parent
        source: WiserPalette.sky
        fillMode: Image.PreserveAspectCrop
        sourceSize.width: Math.max(width, height * 1.6) * Screen.devicePixelRatio
        verticalAlignment: Image.AlignBottom
        asynchronous: false
        Accessible.ignored: true
    }

    Column {
        id: middle
        anchors.horizontalCenter: parent.horizontalCenter
        // As in the drawing on a screen of 1080, and closer to the edge on a lower one.
        y: Math.max(Theme.spacingL, Math.min(root.height * 165 / 1080, (root.height - height) * 0.5))
        visible: root.speaks

        WiserWords {
            anchors.horizontalCenter: parent.horizontalCenter
            room: Math.min(966, root.width - Theme.spacingL * 4)
            font.pixelSize: root.low ? Theme.fontSizeDisplay : Math.round(Theme.fontSizeDisplay * 45 / 34)
            font.weight: Font.Light
            lineHeight: Math.round(font.pixelSize * 4 / 3)
            horizontalAlignment: Text.AlignHCenter
            bottomPadding: 21
        }

        WiserSignature {
            anchors.horizontalCenter: parent.horizontalCenter
            markSize: 21
            textSize: Theme.fontSizeLarge
            bottomPadding: root.low ? 21 : 44
        }

        WiserClock {
            anchors.horizontalCenter: parent.horizontalCenter
            width: root.low ? 144 : 233
            large: true
            until: root.until
        }

        NumericText {
            anchors.horizontalCenter: parent.horizontalCenter
            text: Format.formatDuration(root.secondsLeft)
            font.pixelSize: Theme.fontSizeDisplay
            font.weight: Font.Light
            font.features: {
                "tnum": 1
            }
            color: WiserPalette.ink
            topPadding: 13
            bottomPadding: root.low ? 21 : 34
        }

        Row {
            visible: SettingsData.wellbeingBreakAllowSnooze || SettingsData.wellbeingBreakAllowSkip
            anchors.horizontalCenter: parent.horizontalCenter
            spacing: 13

            DButton {
                id: laterButton
                visible: SettingsData.wellbeingBreakAllowSnooze
                buttonHeight: Theme.minimumTouchTargetSize
                // Pressed from a distance, after a rest.
                seenHeight: 44
                minimumWidth: 178
                variant: "tonal"
                text: I18n.tr("Remind me in 5 min")
                onClicked: root.later()
            }

            DButton {
                id: endButton
                visible: SettingsData.wellbeingBreakAllowSkip
                buttonHeight: Theme.minimumTouchTargetSize
                // Pressed from a distance, after a rest.
                seenHeight: 44
                minimumWidth: 178
                text: I18n.tr("End break")
                onClicked: root.end()
            }
        }
    }
}
