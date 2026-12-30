import QtQuick
import "../../../Common/TrayName.js" as TrayName

// The name of a tray icon, while a pointer or a finger rests on it.
PillTooltip {
    id: root

    autoHover: false

    function showFor(trayItem, anchor) {
        const name = TrayName.describe(trayItem);
        if (name === "" || blocked)
            return;
        anchorItem = anchor;
        show(name, anchor);
    }

    // The next icon may be entered before this one is left.
    function hideFor(anchor) {
        if (anchorItem === anchor)
            hide();
    }

    onBlockedChanged: if (blocked)
        hide()
}
