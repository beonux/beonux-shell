pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services
import qs.Widgets
import "../../Common/ClockPlace.js" as ClockPlace

// The one question of the first start: where this computer is, so that the clock is right.
Row {
    id: root

    spacing: Theme.spacingM

    DIcon {
        id: drawing
        name: "schedule"
        size: 34
        color: Theme.primary
    }

    Column {
        width: parent.width - drawing.width - parent.spacing
        spacing: Theme.spacingS

        Column {
            width: parent.width
            spacing: 2

            StyledText {
                width: parent.width
                text: I18n.tr("Set your clock", "welcome window question title")
                font.pixelSize: Theme.fontSizeMedium
                font.weight: Theme.fontWeightMedium
                color: Theme.surfaceText
                wrapMode: Text.WordWrap
            }

            StyledText {
                width: parent.width
                text: {
                    if (ClockPlaceService.failed)
                        return I18n.tr("The clock was not changed. Try again.", "welcome window, the time zone could not be set");
                    if (ClockPlaceService.zone)
                        return I18n.tr("The time is now that of %1.", "welcome window, %1 is a city").arg(ClockPlace.cityOf(ClockPlaceService.zone, PlaceNames.names));
                    return I18n.tr("Choose a city in your time zone.", "welcome window question");
                }
                font.pixelSize: Theme.fontSizeMedium
                color: Theme.surfaceVariantText
                wrapMode: Text.WordWrap
            }
        }

        DDropdown {
            id: picker
            width: parent.width
            compactMode: true
            enableFuzzySearch: true
            focusPolicy: Qt.StrongFocus
            Accessible.name: I18n.tr("Set your clock", "welcome window question title")
            emptyText: I18n.tr("Choose a city", "welcome window, before a city was chosen")
            options: ClockPlaceService.places.map(zone => ClockPlace.nameOf(zone, PlaceNames.names))
            optionSearchTexts: ClockPlaceService.places.map(zone => ClockPlace.searchOf(zone, PlaceNames.names))
            optionValues: ClockPlaceService.places
            onValueChanged: zone => ClockPlaceService.choose(zone)
        }

        // The menu writes its own value, so the real one is written back, also after a failure.
        Binding {
            target: picker
            property: "currentValue"
            value: ClockPlaceService.zone
        }

        Connections {
            target: ClockPlaceService
            function onFailedChanged() {
                picker.currentValue = ClockPlaceService.zone;
            }
        }
    }
}
