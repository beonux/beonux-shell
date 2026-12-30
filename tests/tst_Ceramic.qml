import QtQuick
import QtTest
import "../quickshell/Modules/Settings"
import "../build/shell/Common/Beonux.js" as Beonux
import "../build/shell/DCommon/Widgets/Symbols.js" as Symbols

TestCase {
    name: "Ceramic"
    when: windowShown
    width: 360
    height: 200
    visible: true

    Finish {
        id: preview
        width: 180
        tones: Beonux.palette(false, false)
        textSize: Beonux.tokens.sizes.text_px.body
        onClicked: checked = !checked
    }

    function test_eachModeHasItsColours() {
        compare(preview.text, "Dusk")
        compare(preview.tones.primary, "#ACB2FF")
        compare(Beonux.palette(true, false).name, "Porcelain")
        compare(Beonux.palette(true, false).background, "#F2ECE3")
        compare(Beonux.palette(false, true).surfaceText, "#FFFFFF")
        compare(Beonux.palette(true, true).surfaceText, "#000000")
    }

    function test_aKeyAndTheMouseChooseTheCard() {
        preview.forceActiveFocus()
        keyClick(Qt.Key_Space)
        verify(preview.checked)
        mouseClick(preview)
        verify(!preview.checked)
    }

    function test_labelsNameBeonuxAndCommandsStay() {
        compare(Beonux.label("DMS Settings %1"), "Beonux Settings %1")
        compare(Beonux.label("DMS_SHELL_DIR"), "DMS_SHELL_DIR")
        compare(Beonux.label("dms ipc call"), "dms ipc call")
        compare(Beonux.label("Control Center"), "Control centre")
    }

    function test_anUnknownSymbolHasNoPath() {
        compare(Symbols.path("close"), "file:///usr/share/icons/beonux/symbolic/actions/window-close-symbolic.svg")
        compare(Symbols.path("__proto__"), "")
        compare(Symbols.path("unknown"), "")
    }
}
