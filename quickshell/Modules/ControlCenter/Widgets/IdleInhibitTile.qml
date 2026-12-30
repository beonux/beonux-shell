import QtQuick
import qs.Common
import qs.Services

CcTimedModeTile {
    iconName: "local_cafe"
    title: active ? I18n.tr("Keeping Awake") : I18n.tr("Keep Awake")
    active: SessionService.idleInhibited || NiriService.awakeApp !== ""
    appName: SessionService.idleInhibited ? "" : NiriService.awakeName
    untilMs: SessionData.idleInhibitedUntil

    onClicked: SessionService.toggleIdleInhibit(widgetData?.durationMinutes)
    onDurationSelected: minutes => SessionService.enableIdleInhibit(minutes)
}
