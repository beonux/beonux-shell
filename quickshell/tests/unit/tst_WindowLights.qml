import QtQuick
import QtTest
import "../../Modals/Settings" as Settings

Item {
    width: 200
    height: 60

    Settings.WindowLights {
        id: lights
        x: 10
        y: 10
        closeColor: "#FF7A6B"
        hideColor: "#F2B451"
        maximizeColor: "#5AD08F"
        inactiveColor: "#404050"
        focusColor: "#ACB2FF"
        closeText: "Close"
        hideText: "Hide"
        maximizeText: "Maximize"
    }

    SignalSpy {
        id: closeSpy
        target: lights
        signalName: "closeRequested"
    }
    SignalSpy {
        id: hideSpy
        target: lights
        signalName: "hideRequested"
    }
    SignalSpy {
        id: maximizeSpy
        target: lights
        signalName: "maximizeRequested"
    }

    TestCase {
        name: "WindowLights"
        when: windowShown

        function init() {
            closeSpy.clear();
            hideSpy.clear();
            maximizeSpy.clear();
            lights.windowActive = true;
        }

        function button(name) {
            const item = findChild(lights, name);
            verify(item, name);
            return item;
        }

        function test_order_and_colours() {
            const close = button("closeWindow");
            const hide = button("hideWindow");
            const maximize = button("maximizeWindow");
            verify(close.x < hide.x && hide.x < maximize.x);
            compare(close.dotColor, "#ff7a6b");
            compare(hide.dotColor, "#f2b451");
            compare(maximize.dotColor, "#5ad08f");
        }

        function test_each_asks_for_its_own_action() {
            mouseClick(button("closeWindow"));
            compare([closeSpy.count, hideSpy.count, maximizeSpy.count], [1, 0, 0]);
            mouseClick(button("hideWindow"));
            compare([closeSpy.count, hideSpy.count, maximizeSpy.count], [1, 1, 0]);
            mouseClick(button("maximizeWindow"));
            compare([closeSpy.count, hideSpy.count, maximizeSpy.count], [1, 1, 1]);
        }

        function test_theKeyboardReachesEachButton() {
            button("closeWindow").forceActiveFocus(Qt.TabFocusReason);
            verify(button("closeWindow").visualFocus);
            keyClick(Qt.Key_Tab);
            verify(button("hideWindow").activeFocus);
            keyClick(Qt.Key_Return);
            compare(hideSpy.count, 1);
        }

        // Colour alone must not carry the meaning.
        function test_names_and_signs() {
            compare(button("closeWindow").Accessible.name, "Close");
            compare(button("hideWindow").Accessible.name, "Hide");
            compare(button("maximizeWindow").Accessible.name, "Maximize");
            lights.parent.forceActiveFocus();
            mouseMove(lights.parent, 190, 55);
            tryVerify(() => !lights.showSigns);
            mouseMove(button("hideWindow"));
            tryVerify(() => lights.showSigns);
            mouseMove(lights.parent, 190, 55);
        }

        function test_grey_when_another_window_is_in_use() {
            lights.windowActive = false;
            mouseMove(lights.parent, 190, 55);
            tryCompare(button("closeWindow"), "dotColor", "#404050");
        }
    }
}
