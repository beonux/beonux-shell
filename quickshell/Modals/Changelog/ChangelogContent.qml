pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets
import qs.Modules.Settings.Widgets

Column {
    id: root

    readonly property var features: [
        {
            "icon": "palette",
            "shape": "flower",
            "hoverShape": "sunny",
            "accent": "purple",
            "heading": I18n.tr("Dusk and Porcelain"),
            "description": I18n.tr("Choose deep tones or soft light. Each has its own wallpaper.", "release highlight description"),
            "target": "theme"
        },
        {
            "icon": "contrast",
            "shape": "cookie9",
            "hoverShape": "sunny",
            "accent": "blue",
            "heading": I18n.tr("Accessibility"),
            "description": I18n.tr("Increase contrast, reduce transparency or reduce motion, each on its own.", "release highlight description"),
            "target": "accessibility"
        },
        {
            "icon": "view_column",
            "shape": "clover4",
            "hoverShape": "cookie4",
            "accent": "green",
            "heading": I18n.tr("Workspaces"),
            "description": I18n.tr("Scroll between apps with niri and pick a numbered workspace from the bar.", "release highlight description"),
            "target": "dankbar_settings"
        },
        {
            "icon": "apps",
            "shape": "softBurst",
            "hoverShape": "flower",
            "accent": "pink",
            "heading": I18n.tr("Launcher"),
            "description": I18n.tr("Type part of an app's name and press Enter to open it.", "release highlight description"),
            "target": "launcher"
        },
        {
            "icon": "tune",
            "shape": "cookie6",
            "hoverShape": "gem",
            "accent": "orange",
            "heading": I18n.tr("Control Center"),
            "description": I18n.tr("Adjust the volume, silence notifications or switch to light mode in one place.", "release highlight description"),
            "target": "dankbar_widgets"
        },
        {
            "icon": "dock_to_bottom",
            "shape": "puffy",
            "hoverShape": "clover8",
            "accent": "teal",
            "heading": I18n.tr("Dock"),
            "description": I18n.tr("Keep your favourite apps at the bottom of the screen.", "release highlight description"),
            "target": "dock_general"
        }
    ]

    readonly property var additions: [
        {
            "icon": "interests",
            "accent": "teal",
            "title": I18n.tr("Icons"),
            "subtitle": I18n.tr("Every icon is a Beonux drawing, with a set for Dusk and one for Porcelain.", "release highlight description"),
            "target": "theme_icons"
        },
        {
            "icon": "text_fields",
            "accent": "purple",
            "title": I18n.tr("Fonts"),
            "subtitle": I18n.tr("Beonux Sans for reading, Beonux Sans Mono for the terminal.", "release highlight description"),
            "target": "theme_fonts"
        },
        {
            "icon": "keyboard",
            "accent": "blue",
            "title": I18n.tr("Keyboard shortcuts"),
            "subtitle": I18n.tr("See the shortcuts, or set your own.", "release highlight description"),
            "target": "keybinds"
        }
    ]

    spacing: Theme.spacingL

    ChangelogHero {
        width: parent.width
    }

    Grid {
        id: grid

        readonly property real cardWidth: (width - columnSpacing * (columns - 1)) / columns
        readonly property real cellHeight: {
            let tallest = 0;
            for (const card of children)
                tallest = Math.max(tallest, card.implicitHeight ?? 0);
            return tallest;
        }

        width: parent.width
        columns: 3
        rowSpacing: Theme.spacingS
        columnSpacing: Theme.spacingS
        layoutDirection: I18n.isRtl ? Qt.RightToLeft : Qt.LeftToRight

        Repeater {
            model: root.features

            delegate: FeatureCard {
                required property var modelData

                width: grid.cardWidth
                height: grid.cellHeight
                iconName: modelData.icon
                shape: modelData.shape
                hoverShape: modelData.hoverShape
                accent: modelData.accent
                heading: modelData.heading
                description: modelData.description
                onClicked: PopoutService.openSettingsWithTab(modelData.target)
            }
        }
    }

    SettingsCard {
        title: I18n.tr("More in %1", "changelog card title, %1 is a version").arg(ShellVersionService.semverVersion.replace(/^v/, ""))

        Repeater {
            model: root.additions

            delegate: SettingsRow {
                id: addition

                required property var modelData

                readonly property var accentPair: Theme.accent(modelData.accent)

                title: modelData.title
                subtitle: modelData.subtitle
                resetKeys: []
                clickable: true
                showChevron: true
                onClicked: PopoutService.openSettingsWithTab(modelData.target)

                leading: Rectangle {
                    width: SettingsMetrics.navIconSize
                    height: width
                    radius: Theme.fullRadius(width, height)
                    color: addition.accentPair?.container ?? Theme.primaryContainer

                    DIcon {
                        anchors.centerIn: parent
                        name: addition.modelData.icon
                        size: Theme.iconSizeMedium
                        color: addition.accentPair?.onContainer ?? Theme.onPrimaryContainer
                    }
                }
            }
        }
    }

    Column {
        width: parent.width
        visible: ChangelogService.release !== null
        spacing: 0

        SettingsSectionLabel {
            text: I18n.tr("What changed", "changelog section heading listing the changes in a release")
        }

        ReleaseNotesCard {
            width: parent.width
            release: ChangelogService.release
            showTitle: false
        }
    }
}
