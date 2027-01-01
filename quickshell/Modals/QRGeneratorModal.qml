import QtQuick
import QtQuick.Layouts
import Quickshell
import qs.Modals.Common
import qs.Modals.FileBrowser
import qs.Common
import qs.Services
import qs.DCommon.Widgets

DModal {
    id: root
    visible: false
    layerNamespace: "dms:qr-generator"

    property bool disablePopupTransparency: true
    property bool generating: false
    property string qrCodePath: ""
    property string initialText: ""
    property string _pendingPayload: ""
    property string _generatingPayload: ""
    property string _displayedPayload: ""
    property int _asked: 0
    modalWidth: 420
    modalHeight: 440
    onBackgroundClicked: hide()
    onOpened: {
        Qt.callLater(() => {
            modalFocusScope.forceActiveFocus();
            const item = contentLoader.item;
            if (!item)
                return;
            item.saveBrowserLoader = saveBrowserLoader;
            if (item.textInput) {
                item.textInput.text = initialText;
                item.textInput.forceActiveFocus();
            }
            if (initialText.length > 0) {
                _pendingPayload = initialText;
                generateQR(initialText);
            }
        });
    }

    function show(text) {
        deleteQrCodeFile(qrCodePath);
        _asked++;
        generating = false;
        initialText = text || "";
        _pendingPayload = "";
        _generatingPayload = "";
        _displayedPayload = "";
        qrCodePath = "";
        open();
    }

    function hide() {
        _asked++;
        genTimer.stop();
        deleteQrCodeFile(qrCodePath);
        qrCodePath = "";
        close();
    }

    function deleteQrCodeFile(path) {
        if (path.length > 0)
            DMSService.sendRequest("network.delete-qrcode", {
                path: path
            });
    }

    Timer {
        id: genTimer
        interval: Timing.debounceLong
        repeat: false
        onTriggered: root.generateQR(root._pendingPayload)
    }

    function generateQR(text) {
        const trimmed = (text || "").trim();
        if (trimmed.length === 0 || trimmed === _displayedPayload || generating)
            return;

        _generatingPayload = trimmed;
        generating = true;
        const asked = _asked;

        DMSService.sendRequest("network.generate-qrcode", {
            text: trimmed
        }, response => {
            // The window was closed meanwhile, so nobody else would delete the picture.
            if (asked !== root._asked) {
                root.deleteQrCodeFile(response.result || "");
                return;
            }
            root.generating = false;
            if (response.error) {
                const tooLong = String(response.error).includes("data too long");
                ToastService.showError(tooLong ? I18n.tr("This text is too long for a QR code. Use a shorter one.", "toast") : I18n.tr("The QR code was not made. Try again.", "toast"), tooLong ? "" : String(response.error));
                return;
            }
            if (!response.result)
                return;
            if (root._generatingPayload !== root._pendingPayload.trim()) {
                root.deleteQrCodeFile(response.result);
                genTimer.restart();
                return;
            }

            const old = root.qrCodePath;
            root._displayedPayload = root._generatingPayload;
            root.qrCodePath = response.result;
            root.deleteQrCodeFile(old);
        });
    }

    function onTextChanged(text) {
        _pendingPayload = text;
        const trimmed = text.trim();
        if (trimmed.length === 0 || trimmed === _displayedPayload) {
            genTimer.stop();
            return;
        }
        genTimer.restart();
    }

    LazyLoader {
        id: saveBrowserLoader
        active: false

        FileBrowserSurfaceModal {
            id: saveBrowser

            browserTitle: I18n.tr("Save QR Code")
            bucket: "qrcode"
            filters: ["*.png"]
            mode: "save"
            defaultName: "qrcode.png"
            onAccepted: paths => Quickshell.execDetached(["cp", "-f", root.qrCodePath, paths[0]])
        }
    }

    content: Component {
        Item {
            id: contentItem

            property alias textInput: textInput
            property var saveBrowserLoader: null

            anchors.fill: parent

            Column {
                anchors.fill: parent
                anchors.margins: Theme.spacingL
                spacing: Theme.spacingL

                RowLayout {
                    id: modalTitle
                    width: parent.width

                    StyledText {
                        text: I18n.tr("QR Generator")
                        font.pixelSize: Theme.fontSizeLarge
                        color: Theme.surfaceText
                        font.weight: Theme.fontWeightMedium
                        Layout.alignment: Qt.AlignLeft
                        Layout.fillWidth: true
                    }

                    DActionButton {
                        iconName: "close"
                        Accessible.name: I18n.tr("Close")
                        iconSize: Theme.iconSize - 4
                        iconColor: Theme.surfaceText
                        onClicked: root.hide()
                        Layout.alignment: Qt.AlignRight
                    }
                }

                DTextField {
                    id: textInput
                    width: parent.width
                    placeholderText: I18n.tr("Enter text to encode")
                    showClearButton: true
                    focus: true
                    onTextEdited: root.onTextChanged(text)
                    Keys.onEscapePressed: event => {
                        event.accepted = true;
                        root.hide();
                    }
                }

                Rectangle {
                    id: qrContainer
                    color: "#ffffff"
                    radius: Theme.cornerRadius
                    height: Math.min(parent.height - parent.spacing - modalTitle.height - textInput.height - parent.spacing * 4, 260)
                    width: height
                    anchors.horizontalCenter: parent.horizontalCenter
                    opacity: 0

                    Behavior on opacity {
                        NumberAnimation {
                            duration: Theme.expressiveDurations.expressiveFastEffects
                            easing.type: Easing.BezierSpline
                            easing.bezierCurve: Theme.expressiveCurves.expressiveFastEffects
                        }
                    }

                    Image {
                        id: qrCodeImg
                        anchors.fill: parent
                        source: root.qrCodePath
                        fillMode: Image.PreserveAspectFit
                        asynchronous: true
                        cache: false

                        onSourceChanged: qrContainer.opacity = 0
                        onStatusChanged: {
                            if (status === Image.Ready)
                                qrContainer.opacity = 1;
                        }
                    }
                }

                RowLayout {
                    width: parent.width
                    visible: root.qrCodePath.length > 0
                    Layout.alignment: Qt.AlignHCenter

                    Item {
                        Layout.fillWidth: true
                    }

                    DButton {
                        text: I18n.tr("Save")
                        iconName: "save"
                        backgroundColor: Theme.chipSurface
                        textColor: Theme.surfaceText
                        onClicked: {
                            contentItem.saveBrowserLoader.active = true;
                            if (contentItem.saveBrowserLoader.item) {
                                contentItem.saveBrowserLoader.item.open();
                            }
                        }
                    }

                    DButton {
                        text: I18n.tr("Copy")
                        iconName: "content_copy"
                        onClicked: {
                            if (root.qrCodePath.length > 0)
                                DMSService.sendRequest("clipboard.copyFileContents", {
                                    filePath: root.qrCodePath,
                                    mimeType: "image/png",
                                    private: true
                                });
                        }
                    }

                    Item {
                        Layout.fillWidth: true
                    }
                }
            }
        }
    }
}
