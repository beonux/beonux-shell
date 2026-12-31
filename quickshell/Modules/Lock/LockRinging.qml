import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services
import qs.Widgets

// Says on the lock screen why it rings, and stops it.
Rectangle {
    id: root

    // A press on a button takes the keyboard: the page gives it back to the password.
    signal answered

    readonly property var call: RingingService.call
    readonly property bool isTimer: call?.isTimer ?? false
    readonly property string title: isTimer ? I18n.tr("The time is up") : I18n.tr("Alarm")

    function answer(isLater) {
        RingingService.answer(isLater);
        answered();
    }

    width: 377
    height: content.implicitHeight + Theme.spacingL * 2
    radius: Theme.cornerRadiusXL
    color: Theme.surfaceContainer
    border.width: 1
    border.color: Theme.outline

    Accessible.role: Accessible.AlertMessage
    Accessible.name: root.title + ", " + (root.call?.time ?? "")

    Column {
        id: content

        anchors.left: parent.left
        anchors.right: parent.right
        anchors.margins: Theme.spacingL
        anchors.verticalCenter: parent.verticalCenter
        spacing: Theme.spacingM

        StyledText {
            width: parent.width
            horizontalAlignment: Text.AlignHCenter
            text: root.call?.time ?? ""
            font.pixelSize: Theme.fontSizeDisplay
            font.features: {
                "tnum": 1
            }
            color: Theme.surfaceText
        }

        StyledText {
            width: parent.width
            horizontalAlignment: Text.AlignHCenter
            text: root.title
            font.pixelSize: Theme.fontSizeLarge
            color: Theme.surfaceText
        }

        Row {
            anchors.horizontalCenter: parent.horizontalCenter
            spacing: Theme.spacingM

            // Most people want a little more sleep, and an end to a timer: that one is the main button, as in Clock.
            DButton {
                buttonHeight: Theme.minimumTouchTargetSize
                seenHeight: 44
                minimumWidth: 157
                variant: "tonal"
                text: root.isTimer ? I18n.tr("One minute more") : I18n.tr("Stop")
                onClicked: root.answer(root.isTimer)
            }

            DButton {
                buttonHeight: Theme.minimumTouchTargetSize
                seenHeight: 44
                minimumWidth: 157
                text: root.isTimer ? I18n.tr("Stop") : I18n.tr("9 minutes more")
                onClicked: root.answer(!root.isTimer)
            }
        }
    }
}
