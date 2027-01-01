pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services
import qs.Widgets

Item {
    id: root

    readonly property var chromeAbout: ({
            "": I18n.tr("Chrome comes from Flathub and needs 1.9 GB.", "welcome window, about the button that installs Chrome"),
            "installing": I18n.tr("This can take a few minutes.", "welcome window, while Chrome is installed"),
            "ready": I18n.tr("Chrome is ready.", "welcome window, after Chrome was installed"),
            "offline": I18n.tr("Connect to the internet, then try again.", "welcome window, Chrome could not be downloaded"),
            "full": I18n.tr("Chrome needs 2.5 GB of free space.", "welcome window, the disk is too full for Chrome"),
            "failed": I18n.tr("Chrome could not be installed. Try again.", "welcome window, Chrome could not be installed")
        })

    readonly property var tips: [
        {
            "icon": "search",
            "title": I18n.tr("Open an app", "welcome window tip title"),
            "about": I18n.tr("Press Super and Space, then type its name.", "welcome window tip")
        },
        {
            "icon": "apps",
            "title": I18n.tr("See your open windows", "welcome window tip title"),
            "about": I18n.tr("Press Super and Tab.", "welcome window tip")
        },
        {
            "icon": "drag_indicator",
            "title": I18n.tr("Move, hide or close a window", "welcome window tip title"),
            "about": I18n.tr("Point at the small bar at its top, or tap it.", "welcome window tip")
        },
        {
            "icon": "contrast",
            "title": I18n.tr("Make it yours", "welcome window tip title"),
            "about": I18n.tr("Change colours and text size in System Settings.", "welcome window tip")
        }
    ]

    // On a small screen the parts stand closer, so that all of them are seen. A USB stick has one part more.
    readonly property bool isLow: height < (InstallService.entry !== null ? 640 : 590)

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
            spacing: root.isLow ? Theme.spacingM : Theme.spacingL
            LayoutMirroring.enabled: I18n.isRtl
            LayoutMirroring.childrenInherit: true

            Column {
                width: parent.width
                spacing: Theme.spacingM

                Image {
                    anchors.horizontalCenter: parent.horizontalCenter
                    height: root.isLow ? 55 : 89
                    fillMode: Image.PreserveAspectFit
                    // Drawn at twice its size, so that it stays smooth on every screen.
                    sourceSize.height: Math.ceil(height * Screen.devicePixelRatio * 2)
                    mipmap: true
                    source: "file://" + Theme.symbolPath
                }

                StyledText {
                    width: parent.width
                    text: I18n.tr("Welcome to %1", "greeter welcome page title, %1 is the product name").arg("Beonux")
                    font.family: Theme.displayFontFamily
                    font.pixelSize: Theme.fontSizeXXLarge
                    font.weight: Theme.fontWeightBold
                    color: Theme.surfaceText
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.WordWrap
                }

                // The USB stick starts in English. This is for people who do not read it, so it is not translated.
                // The names are the ones that they will see there.
                StyledText {
                    width: parent.width
                    visible: InstallService.entry !== null && I18n._lang !== "fr"
                    text: "En français\u00a0: System Settings, General, Language."
                    font.pixelSize: Theme.fontSizeMedium
                    color: Theme.surfaceVariantText
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.WordWrap
                }
            }

            GreeterClock {
                width: parent.width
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

            Row {
                width: parent.width
                spacing: Theme.spacingM
                visible: InstallService.entry !== null

                DIcon {
                    id: disk
                    anchors.verticalCenter: parent.verticalCenter
                    name: "hard_drive"
                    size: 34
                    color: Theme.primary
                }

                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    width: parent.width - disk.width - installer.width - parent.spacing * 2
                    spacing: 2

                    StyledText {
                        width: parent.width
                        text: I18n.tr("Keep Beonux", "welcome window tip title, on a USB stick")
                        font.pixelSize: Theme.fontSizeMedium
                        font.weight: Theme.fontWeightMedium
                        color: Theme.surfaceText
                        wrapMode: Text.WordWrap
                    }

                    StyledText {
                        width: parent.width
                        text: I18n.tr("You are using a USB stick. What you save on it is not encrypted.", "welcome window, about the button that installs Beonux on a disk")
                        font.pixelSize: Theme.fontSizeMedium
                        color: Theme.surfaceVariantText
                        wrapMode: Text.WordWrap
                    }
                }

                DButton {
                    id: installer
                    anchors.verticalCenter: parent.verticalCenter
                    variant: "tonal"
                    text: I18n.tr("Install Beonux")
                    onClicked: InstallService.open()
                }
            }

            Row {
                width: parent.width
                spacing: Theme.spacingM

                DIcon {
                    id: web
                    anchors.verticalCenter: parent.verticalCenter
                    name: "web"
                    size: 34
                    color: Theme.primary
                }

                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    width: parent.width - web.width - chrome.width - parent.spacing * 2
                    spacing: 2

                    StyledText {
                        width: parent.width
                        text: I18n.tr("Browse the web", "welcome window tip title")
                        font.pixelSize: Theme.fontSizeMedium
                        font.weight: Theme.fontWeightMedium
                        color: Theme.surfaceText
                        wrapMode: Text.WordWrap
                    }

                    StyledText {
                        width: parent.width
                        text: root.chromeAbout[ChromeService.state] ?? root.chromeAbout[""]
                        font.pixelSize: Theme.fontSizeMedium
                        color: Theme.surfaceVariantText
                        wrapMode: Text.WordWrap
                    }
                }

                DButton {
                    id: chrome
                    anchors.verticalCenter: parent.verticalCenter
                    variant: "tonal"
                    busy: ChromeService.state === "installing"
                    enabled: !busy
                    text: ChromeService.state === "ready" ? I18n.tr("Open Chrome") : I18n.tr("Install Chrome")
                    reserveText: I18n.tr("Install Chrome")
                    onClicked: ChromeService.state === "ready" ? ChromeService.open() : ChromeService.install()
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
