pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services
import qs.Widgets
import "../../Common/KeyUtils.js" as KeyUtils
import "ShortcutSign.js" as ShortcutSign

// The shortcut that was just used, for a moment, at the lower right.
DOSD {
    id: root

    property string keys: ""
    property string words: ""
    property var before: null
    property real signWidth: 0

    readonly property var caps: KeyUtils.formatKeyTokens(keys, "Super", "Mod", SettingsData.keybindsModifierStyle || "windows")

    osdKind: "shortcut"
    osdPosition: SettingsData.osdPositionOverrides?.shortcut ?? SettingsData.Position.Right
    osdWidth: Math.min(screenWidth - Theme.spacingM * 2, Theme.pxCeil(signWidth + Theme.spacingL * 2, dpr))
    osdHeight: Theme.osdHeight
    autoHideInterval: 1000
    animationDuration: Theme.motionMs(shouldBeVisible ? 89 : 233)

    Connections {
        target: NiriService

        function onShortcutUsed(keys, title) {
            if (root.screen?.name !== NiriService.currentOutput)
                return;
            const now = Date.now();
            const shows = ShortcutSign.isNew(root.before, keys, now);
            root.before = {
                "keys": keys,
                "at": now
            };
            if (!shows)
                return;
            const words = ShortcutSign.words(keys, title);
            root.keys = keys;
            const text = words.text ? I18n.tr(words.text, "shortcut") : "";
            root.words = words.number ? text.arg(words.number) : text;
            root.signWidth = measure.sum();
            root.show();
        }
    }

    component Sign: Row {
        spacing: Theme.spacingM

        // A row that no window shows does not lay itself out, so its own width is not known yet.
        function sum() {
            const widths = [];
            for (let i = 0; i < caps.count; i++)
                widths.push(caps.itemAt(i).implicitWidth);
            return ShortcutSign.width(widths, Theme.spacingXXS, label.text ? spacing + label.implicitWidth : 0);
        }

        Row {
            anchors.verticalCenter: parent.verticalCenter
            spacing: Theme.spacingXXS
            LayoutMirroring.enabled: false
            LayoutMirroring.childrenInherit: true

            Repeater {
                id: caps

                model: root.caps

                DKeycap {
                    required property string modelData

                    text: I18n.trContext("name on a key", modelData)
                }
            }
        }

        StyledText {
            id: label

            anchors.verticalCenter: parent.verticalCenter
            visible: root.words !== ""
            text: root.words
            font.pixelSize: Theme.fontSizeMedium
            font.weight: Theme.fontWeightMedium
            color: Theme.surfaceText
        }
    }

    Sign {
        id: measure
        visible: false
    }

    content: Item {
        anchors.fill: parent

        Sign {
            anchors.centerIn: parent
        }
    }
}
