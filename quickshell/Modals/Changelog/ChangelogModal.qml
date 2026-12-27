import QtQuick
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets

DFloatingWindow {
    id: root

    readonly property int modalWidth: widthWithin(987, 89)
    // Golden, and inside the bar and the dock: 55 and 13 on each side.
    readonly property int modalHeight: heightWithin(610, 136)

    signal changelogDismissed

    function show() {
        visible = true;
    }

    function dismiss() {
        ChangelogService.dismissChangelog();
        changelogDismissed();
        visible = false;
    }

    objectName: "changelogModal"
    title: I18n.tr("What's New", "changelog window title")
    implicitWidth: modalWidth
    implicitHeight: modalHeight
    minimumSize: Qt.size(modalWidth, modalHeight)
    maximumSize: Qt.size(modalWidth, modalHeight)
    visible: false

    onClosed: visible = false

    FocusScope {
        id: contentFocusScope
        anchors.fill: parent
        focus: true

        Keys.onEscapePressed: event => {
            root.dismiss();
            event.accepted = true;
        }

        Keys.onPressed: event => {
            switch (event.key) {
            case Qt.Key_Return:
            case Qt.Key_Enter:
                root.dismiss();
                event.accepted = true;
                break;
            }
        }

        DWindowHeader {
            id: headerRow
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            controls: windowControls
            title: root.title
            onCloseRequested: root.dismiss()
        }

        DFlickable {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: headerRow.bottom
            anchors.bottom: fabBar.top
            anchors.bottomMargin: Theme.windowInset
            clip: true
            contentHeight: mainColumn.height
            contentWidth: width

            ChangelogContent {
                id: mainColumn
                x: Theme.windowInset
                width: parent.width - Theme.windowInset * 2
            }
        }

        Row {
            id: fabBar
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: Theme.windowInset
            z: 2
            spacing: Theme.spacingM
            LayoutMirroring.enabled: I18n.isRtl

            DButton {
                id: notesButton
                anchors.verticalCenter: parent.verticalCenter
                text: I18n.tr("Release notes", "settings page and card title, notes for a DMS release")
                iconName: "article"
                buttonHeight: Theme.buttonHeightM
                variant: "tonal"
                onClicked: PopoutService.openSettingsWithTab("updater_changelog")
            }

            DButton {
                anchors.verticalCenter: parent.verticalCenter
                text: I18n.tr("Close")
                iconName: "check"
                buttonHeight: Theme.buttonHeightM
                onClicked: root.dismiss()
            }
        }
    }

    FloatingWindowControls {
        id: windowControls
        targetWindow: root
    }
}
