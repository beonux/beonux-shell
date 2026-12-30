pragma ComponentBehavior: Bound

import QtQuick
import qs.Common
import "../../../Common/Format.js" as Format

CcTile {
    id: root

    required property real untilMs
    // The app that turned this on by itself.
    property string appName: ""

    signal durationSelected(int minutes)

    subtitle: {
        if (!active)
            return "";
        if (appName !== "")
            return I18n.tr("%1 keeps the screen on", "status of Keep Awake, %1 is an app such as Video Player").arg(appName);
        if (untilMs <= 0)
            return I18n.tr("On");
        return I18n.tr("Until %1", "standalone tile status, %1 is a clock time").arg(Format.formatUntil(untilMs, SettingsData.use24HourClock));
    }
    showExpand: true

    expandedContent: Component {
        CcDurationActions {
            onSelected: minutes => root.durationSelected(minutes)
        }
    }
}
