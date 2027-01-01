import QtQuick
import qs.Services

// Whether a pointer is on the area. Where a finger was, Qt keeps one until a mouse moves,
// so after a touch only a pointer that moves counts.
Item {
    id: root

    required property MouseArea area
    readonly property bool hovered: area.containsMouse && (NiriService.touchedOutput === "" || moved)
    property bool moved: false
    property point rested

    function place() {
        return area.mapToItem(null, area.mouseX, area.mouseY);
    }

    function rest() {
        moved = false;
        rested = place();
    }

    function move() {
        const now = place();
        moved = moved || !area.pressed && Math.hypot(now.x - rested.x, now.y - rested.y) > 8;
    }

    Connections {
        target: root.area
        function onEntered() {
            root.rest();
        }
        function onPressedChanged() {
            root.rest();
        }
        function onPositionChanged() {
            root.move();
        }
    }
}
