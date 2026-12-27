pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Widgets

Item {
    id: root

    readonly property var tips: [
        {
            "icon": "search",
            "title": I18n.tr("Open an app", "welcome window tip title"),
            "about": I18n.tr("Press Super and Space, then type its name.", "welcome window tip")
        },
        {
            "icon": "apps",
            "title": I18n.tr("See all your windows", "welcome window tip title"),
            "about": I18n.tr("Press Super and Tab.", "welcome window tip")
        },
        {
            "icon": "contrast",
            "title": I18n.tr("Make it yours", "welcome window tip title"),
            "about": I18n.tr("Change colours and text size in Settings.", "welcome window tip")
        }
    ]

    DFlickable {
        anchors.fill: parent
        clip: true
        contentWidth: width
        contentHeight: Math.max(height, content.height)

        Column {
            id: content
            x: Theme.spacingXL
            // In the middle, or from the top when large text needs more room.
            y: Math.max(0, (root.height - height) / 2)
            width: parent.width - Theme.spacingXL * 2
            spacing: Theme.spacingXL
            LayoutMirroring.enabled: I18n.isRtl
            LayoutMirroring.childrenInherit: true

            Column {
                width: parent.width
                spacing: Theme.spacingM

                Image {
                    anchors.horizontalCenter: parent.horizontalCenter
                    height: 89
                    fillMode: Image.PreserveAspectFit
                    // Drawn at twice its size, so that it stays smooth on every screen.
                    sourceSize.height: Math.ceil(height * Screen.devicePixelRatio * 2)
                    mipmap: true
                    source: "file://" + Theme.symbolPath
                }

                StyledText {
                    width: parent.width
                    text: I18n.tr("Welcome to %1", "greeter welcome page title, %1 is the product name").arg("Beonux")
                    font.family: Theme.titleFontFamily(text)
                    font.pixelSize: Theme.fontSizeXXLarge
                    font.weight: Theme.fontWeightBold
                    color: Theme.surfaceText
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.WordWrap
                }
            }

            Repeater {
                model: root.tips

                delegate: Row {
                    id: tip

                    required property var modelData

                    width: parent.width
                    spacing: Theme.spacingM

                    DIcon {
                        id: drawing
                        anchors.verticalCenter: parent.verticalCenter
                        name: tip.modelData.icon
                        size: 34
                        color: Theme.primary
                    }

                    Column {
                        anchors.verticalCenter: parent.verticalCenter
                        width: parent.width - drawing.width - parent.spacing
                        spacing: 2

                        StyledText {
                            width: parent.width
                            text: tip.modelData.title
                            font.pixelSize: Theme.fontSizeMedium
                            font.weight: Theme.fontWeightMedium
                            color: Theme.surfaceText
                            wrapMode: Text.WordWrap
                        }

                        StyledText {
                            width: parent.width
                            text: tip.modelData.about
                            font.pixelSize: Theme.fontSizeMedium
                            color: Theme.surfaceVariantText
                            wrapMode: Text.WordWrap
                        }
                    }
                }
            }

            StyledText {
                width: parent.width
                text: I18n.tr("Super is the Windows key, or Command on a Mac.", "welcome window note about the Super key")
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.surfaceVariantText
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
            }
        }
    }
}
