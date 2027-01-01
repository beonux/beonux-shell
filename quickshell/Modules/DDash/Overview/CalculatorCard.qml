pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import qs.Widgets
import qs.Modules.DDash

// A sum typed under the clock. Beonux Calculator works it out, so both say the same; Return takes the answer along.
Card {
    id: root

    property string answer: ""
    property string fault: ""
    property bool copied: false
    readonly property string sum: field.text.trim()
    readonly property var app: DesktopEntries.applications.values.find(entry => entry.id === "org.beonux.Calculator") ?? null

    entryId: "calculator"
    pad: Theme.spacingM
    focusTarget: root
    activeFocusOnTab: interactive
    blocksTabNavigation: field.inputFocused || field.activeFocus
    Accessible.name: I18n.tr("Calculator")

    function handleKeyEvent(event) {
        if (![Qt.Key_Return, Qt.Key_Enter, Qt.Key_Space].includes(event.key))
            return false;
        field.forceActiveFocus();
        return true;
    }

    function ask() {
        copied = false;
        if (sum === "") {
            answer = fault = "";
            return;
        }
        if (asks.running)
            return;
        asks.asked = sum;
        asks.command = ["beonux-calculator", "sum", sum];
        asks.running = true;
    }

    function take() {
        if (answer === "" || asks.running)
            return;
        Quickshell.execDetached([Proc.dmsBin, "cl", "copy", answer.replace(/^≈ /, "")]);
        copied = true;
    }

    Process {
        id: asks

        property string asked: ""

        stdout: StdioCollector {
            id: said
        }
        stderr: StdioCollector {
            id: why
        }

        onExited: exitCode => {
            if (root.sum !== asked) {
                Qt.callLater(root.ask);
                return;
            }
            root.answer = exitCode === 0 ? said.text.trim() : "";
            root.fault = exitCode === 0 ? "" : why.text.trim();
        }
    }

    Column {
        id: rows
        anchors.left: parent.left
        anchors.right: open.left
        anchors.rightMargin: Theme.spacingS
        anchors.verticalCenter: parent.verticalCenter
        spacing: Theme.spacingXS

        DTextField {
            id: field
            width: parent.width
            height: DashMetrics.taskInputHeight
            cornerRadius: Theme.fullRadius(width, height)
            font.pixelSize: Theme.fontSizeMedium
            leftIconName: "calculate"
            leftIconSize: Theme.iconSizeSmall
            placeholderText: I18n.tr("Type a sum")
            hidePlaceholderOnFocus: false
            keyForwardTargets: [leavesField]
            onTextChanged: root.ask()
            onAccepted: root.take()

            Item {
                id: leavesField

                Keys.onEscapePressed: event => {
                    event.accepted = true;
                    if (field.text !== "")
                        field.text = "";
                    else
                        root.forceActiveFocus();
                }
            }
        }

        // The answer is a button as well: a finger has no Return.
        Item {
            width: parent.width
            height: Math.max(Theme.minimumTouchTargetSize, result.implicitHeight)

            StyledText {
                id: result
                anchors.left: parent.left
                anchors.right: hint.left
                anchors.margins: Theme.spacingM
                anchors.verticalCenter: parent.verticalCenter
                text: root.answer === "" ? root.fault : root.answer.startsWith("≈") ? root.answer : "= " + root.answer
                font.pixelSize: root.answer !== "" ? Theme.fontSizeLarge : Theme.fontSizeSmall
                color: root.answer !== "" ? Theme.surfaceText : Theme.onSurfaceVariant
                elide: Text.ElideRight
                maximumLineCount: 1
            }

            StyledText {
                id: hint
                anchors.right: parent.right
                anchors.rightMargin: Theme.spacingM
                anchors.verticalCenter: parent.verticalCenter
                visible: root.answer !== ""
                text: root.copied ? I18n.tr("Copied!") : I18n.tr("Copy")
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.primary
            }

            StateLayer {
                cornerRadius: Theme.cornerRadiusS
                disabled: root.answer === "" || !root.interactive
                onClicked: root.take()
            }
        }
    }

    DActionButton {
        id: open
        anchors.right: parent.right
        // On the line of the field. The answer below it has none.
        y: rows.y + field.y + (field.height - height) / 2
        visible: root.app !== null
        buttonSize: Theme.minimumTouchTargetSize
        iconName: "open_in_new"
        iconColor: Theme.onSurfaceVariant
        Accessible.name: I18n.tr("Open Calculator")
        onClicked: {
            PopoutService.closeDankDash();
            SessionService.launchDesktopEntry(root.app);
        }
    }
}
