import QtQuick
import Quickshell.Io
import qs.Common
import qs.Services
import qs.DCommon.Widgets
import "../Common/PamStack.js" as PamStack
import "../Common/PasswordWindow.js" as PasswordWindow

DDialog {
    id: root

    property var currentFlow: PolkitService.agent?.flow
    property string passwordInput: ""
    property bool isLoading: false
    property bool awaitingFprintForPassword: false
    // The system asks in English. Its usual question is ours to translate; another one stays as it is.
    readonly property string inputPromptLabel: {
        const prompt = (root.currentFlow?.inputPrompt ?? "").replace(/[\s:]+$/, "");
        return prompt === "Password" ? "" : prompt;
    }
    // Beonux: an administrator may be somebody else than the person who is signed in.
    readonly property string passwordLabel: {
        const account = PasswordWindow.accountName(root.currentFlow?.selectedIdentity);
        return account === "" ? I18n.tr("Password") : I18n.tr("Password of %1").arg(account);
    }
    readonly property string purpose: {
        const message = root.currentFlow?.message ?? "";
        const program = PasswordWindow.programToRun(message);
        return program === "" ? message : I18n.tr("An administrator password is needed to run %1").arg(program);
    }
    readonly property int lockedMinutes: PamStack.lockedMinutes(root.currentFlow?.supplementaryMessage ?? "")
    readonly property bool isLocked: lockedMinutes >= 0
    readonly property string systemMessage: {
        const minutes = root.lockedMinutes;
        if (!root.isLocked)
            return root.currentFlow?.supplementaryMessage ?? "";
        return minutes > 0 ? I18n.tr("Too many wrong passwords. Minutes until you can try again: %1").arg(minutes) : I18n.tr("Too many wrong passwords. Wait before you try again");
    }

    property string polkitEtcPamText: ""
    property string polkitLibPamText: ""
    property string systemAuthPamText: ""
    property string commonAuthPamText: ""
    property string passwordAuthPamText: ""
    readonly property bool polkitPamHasFprint: {
        const polkitText = polkitEtcPamText !== "" ? polkitEtcPamText : polkitLibPamText;
        if (!polkitText)
            return false;
        return PamStack.moduleEnabled(polkitText, "pam_fprintd") || (polkitText.includes("system-auth") && PamStack.moduleEnabled(systemAuthPamText, "pam_fprintd")) || (polkitText.includes("common-auth") && PamStack.moduleEnabled(commonAuthPamText, "pam_fprintd")) || (polkitText.includes("password-auth") && PamStack.moduleEnabled(passwordAuthPamText, "pam_fprintd"));
    }

    signal cancelRequested
    signal closeRequested
    signal authenticationSucceeded

    focus: true

    title: I18n.tr("Authentication Required")
    Accessible.description: root.purpose
    iconName: "lock"
    acceptEnabled: !root.isLoading
    onRejected: cancelAuth()
    onAccepted: submitAuth()

    function focusPasswordField() {
        passwordField.forceActiveFocus();
    }

    function reset() {
        passwordInput = "";
        isLoading = false;
        awaitingFprintForPassword = false;
    }

    function _commitSubmit() {
        isLoading = true;
        awaitingFprintForPassword = false;
        currentFlow.submit(passwordInput);
        passwordInput = "";
    }

    function submitAuth() {
        if (!currentFlow || isLoading)
            return;
        if (!currentFlow.isResponseRequired) {
            awaitingFprintForPassword = true;
            return;
        }
        // PAM would count an empty answer as a wrong password.
        if (passwordInput === "")
            return;
        _commitSubmit();
    }

    function cancelAuth() {
        awaitingFprintForPassword = false;
        cancelRequested();
    }

    Connections {
        target: root.currentFlow
        enabled: root.currentFlow !== null

        function onIsResponseRequiredChanged() {
            if (!root.currentFlow.isResponseRequired)
                return;
            if (root.awaitingFprintForPassword && root.passwordInput !== "") {
                root._commitSubmit();
                return;
            }
            root.awaitingFprintForPassword = false;
            root.isLoading = false;
            passwordField.forceActiveFocus();
        }

        function onAuthenticationSucceeded() {
            root.authenticationSucceeded();
            root.closeRequested();
        }

        function onAuthenticationFailed() {
            root.isLoading = false;
        }

        function onAuthenticationRequestCancelled() {
            root.closeRequested();
        }
    }

    FileView {
        path: "/etc/pam.d/polkit-1"
        printErrors: false
        onLoaded: root.polkitEtcPamText = text()
        onLoadFailed: root.polkitEtcPamText = ""
    }

    FileView {
        path: "/usr/lib/pam.d/polkit-1"
        printErrors: false
        onLoaded: root.polkitLibPamText = text()
        onLoadFailed: root.polkitLibPamText = ""
    }

    FileView {
        path: "/etc/pam.d/system-auth"
        printErrors: false
        onLoaded: root.systemAuthPamText = text()
        onLoadFailed: root.systemAuthPamText = ""
    }

    FileView {
        path: "/etc/pam.d/common-auth"
        printErrors: false
        onLoaded: root.commonAuthPamText = text()
        onLoadFailed: root.commonAuthPamText = ""
    }

    FileView {
        path: "/etc/pam.d/password-auth"
        printErrors: false
        onLoaded: root.passwordAuthPamText = text()
        onLoadFailed: root.passwordAuthPamText = ""
    }

    // Beonux: it names what is asked for, such as a website, so it is as easy to read as the title.
    StyledText {
        text: root.purpose
        textFormat: Text.PlainText
        font.pixelSize: Theme.fontSizeMedium
        color: Theme.onSurface
        width: parent.width
        wrapMode: Text.Wrap
        visible: text !== ""
    }

    StyledText {
        text: root.systemMessage
        font.pixelSize: Theme.fontSizeSmall
        color: root.isLocked || (root.currentFlow?.supplementaryIsError ?? false) ? Theme.error : Theme.onSurfaceVariant
        width: parent.width
        wrapMode: Text.Wrap
        visible: text !== ""
    }

    DTextField {
        id: passwordField

        width: parent.width
        outlined: true
        controlHeight: Theme.fieldHeightLarge
        labelText: root.inputPromptLabel || root.passwordLabel
        isError: PolkitService.authFailed
        supportingText: isError && !root.isLocked ? I18n.tr("Authentication failed - try again") : ""
        leftIconName: root.polkitPamHasFprint ? "fingerprint" : "lock"
        font.pixelSize: Theme.fontSizeMedium
        textColor: Theme.surfaceText
        text: root.passwordInput
        showPasswordToggle: !(root.currentFlow?.responseVisible ?? false)
        echoMode: (root.currentFlow?.responseVisible ?? false) || passwordVisible ? TextInput.Normal : TextInput.Password
        placeholderText: ""
        enabled: !root.isLoading
        onTextEdited: root.passwordInput = text
        onAccepted: root.submitAuth()
    }

    actions: [
        DButton {
            maximumWidth: root.actionWidth
            wrapText: true
            text: I18n.tr("Cancel")
            variant: "tonal"
            onClicked: root.cancelAuth()
        },
        DButton {
            maximumWidth: root.actionWidth
            wrapText: true
            text: I18n.tr("Authenticate", "verb, polkit password dialog submit button")
            enabled: !root.isLoading
            busy: root.isLoading
            onClicked: root.submitAuth()
        }
    ]
}
