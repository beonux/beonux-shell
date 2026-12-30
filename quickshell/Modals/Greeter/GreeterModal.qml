import QtQuick
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets

// A short welcome at the first sign-in. Settings also opens it, and the system check.
DFloatingWindow {
    id: root

    property bool checking: false

    // Golden, and inside the bar and the dock: 55 and 13 on each side.
    readonly property int modalWidth: widthWithin(checking ? 987 : 432, 89)
    readonly property int modalHeight: heightWithin(checking ? 610 : 699, 136)

    signal greeterCompleted

    function show() {
        checking = FirstLaunchService.requestedStartPage === 1;
        visible = true;
    }

    function finish() {
        FirstLaunchService.markFirstLaunchComplete();
        visible = false;
        greeterCompleted();
    }

    objectName: "greeterModal"
    title: checking ? I18n.tr("System check") : I18n.tr("Welcome", "greeter modal window title")
    implicitWidth: modalWidth
    implicitHeight: modalHeight
    minimumSize: Qt.size(modalWidth, modalHeight)
    maximumSize: Qt.size(modalWidth, modalHeight)
    visible: false

    // However it is closed, it has been seen.
    onClosed: finish()

    // It lies above the other windows, so it goes when a person has opened one.
    Connections {
        target: FirstLaunchService
        enabled: root.visible && !root.checking

        function onAppOpened() {
            root.finish();
        }
    }

    FocusScope {
        anchors.fill: parent
        focus: true

        Keys.onEscapePressed: root.finish()
        Keys.onReturnPressed: root.finish()
        Keys.onEnterPressed: root.finish()

        DWindowHeader {
            id: headerRow
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            controls: windowControls
            title: root.checking ? root.title : ""
            onCloseRequested: root.finish()
        }

        Loader {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: headerRow.bottom
            anchors.bottom: closeButton.top
            sourceComponent: root.checking ? doctorPage : welcomePage
        }

        DButton {
            id: closeButton
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: Theme.spacingL
            text: root.checking ? I18n.tr("Close") : I18n.tr("Get Started", "greeter first page button")
            buttonHeight: Theme.buttonHeightM
            onClicked: root.finish()
        }
    }

    FloatingWindowControls {
        id: windowControls
        targetWindow: root
    }

    Component {
        id: welcomePage
        GreeterWelcomePage {}
    }

    Component {
        id: doctorPage
        GreeterDoctorPage {}
    }
}
