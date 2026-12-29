import QtTest
import "../../Common/KeyUtils.js" as KeyUtils

TestCase {
    name: "KeyUtilsInetKeys"

    function test_inetFunctionKeysCaptureAndMatch_data() {
        return [
            {
                tag: "F13",
                f: "f13",
                name: "XF86Tools",
                qt: Qt.Key_Tools
            },
            {
                tag: "F14",
                f: "f14",
                name: "XF86Launch5",
                qt: Qt.Key_Launch5
            },
            {
                tag: "F15",
                f: "f15",
                name: "XF86Launch6",
                qt: Qt.Key_Launch6
            },
            {
                tag: "F16",
                f: "f16",
                name: "XF86Launch7",
                qt: Qt.Key_Launch7
            },
            {
                tag: "F17",
                f: "f17",
                name: "XF86Launch8",
                qt: Qt.Key_Launch8
            },
            {
                tag: "F18",
                f: "f18",
                name: "XF86Launch9",
                qt: Qt.Key_Launch9
            },
            {
                tag: "F20",
                f: "f20",
                name: "XF86AudioMicMute",
                qt: Qt.Key_MicMute
            },
            {
                tag: "F21",
                f: "f21",
                name: "XF86TouchpadToggle",
                qt: Qt.Key_TouchpadToggle
            },
            {
                tag: "F22",
                f: "f22",
                name: "XF86TouchpadOn",
                qt: Qt.Key_TouchpadOn
            },
            {
                tag: "F23",
                f: "f23",
                name: "XF86TouchpadOff",
                qt: Qt.Key_TouchpadOff
            }
        ];
    }

    function test_inetFunctionKeysCaptureAndMatch(data) {
        compare(KeyUtils.xkbKeyFromQtKey(data.qt, false, false, 0), data.name);
        compare(KeyUtils.qtKeyFromName(data.name), data.qt);
        verify(KeyUtils.qtKeysMatch(data.qt, KeyUtils.qtKeyFromName(data.f)), `${data.f} bind matches ${data.name} event`);
        verify(KeyUtils.qtKeysMatch(KeyUtils.qtKeyFromName(data.f), data.qt), `${data.name} bind matches ${data.f} event`);
        verify(KeyUtils.eventMatchesCombo({
            key: data.qt,
            modifiers: Qt.ControlModifier
        }, "Ctrl+" + data.f));
        verify(KeyUtils.eventMatchesCombo({
            key: data.qt,
            modifiers: Qt.ControlModifier
        }, "Ctrl+" + data.name));
    }
}
