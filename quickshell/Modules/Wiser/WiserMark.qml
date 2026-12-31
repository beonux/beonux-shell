import QtQuick
import QtQuick.Shapes

// The tree of The Wiser One in its ring. While a timer runs, the ring is as long as the time that is left.
Shape {
    id: root

    property color color: "black"
    property real share: 1

    readonly property real unit: width / 24

    implicitWidth: 16
    implicitHeight: 16
    preferredRendererType: Shape.CurveRenderer

    component Line: ShapePath {
        strokeColor: root.color
        strokeWidth: 1.6 * root.unit
        fillColor: "transparent"
        capStyle: ShapePath.RoundCap
        joinStyle: ShapePath.RoundJoin
        scale: Qt.size(root.unit, root.unit)
    }

    component Ring: Line {
        id: ring

        property real sweep: 360

        PathAngleArc {
            centerX: 12
            centerY: 12
            radiusX: 9.5
            radiusY: 9.5
            startAngle: -90
            sweepAngle: ring.sweep
        }
    }

    Ring {
        strokeColor: Qt.alpha(root.color, root.share < 1 ? 0.34 : 0)
    }

    Ring {
        sweep: 360 * root.share
    }

    Line {
        PathSvg {
            path: "M12 21.5V13M12 15.5c0-2.2-1.5-3.3-3.6-3.8M12 13.5c0-1.8 1-3 2.7-3.9"
        }
    }

    ShapePath {
        strokeColor: "transparent"
        fillColor: root.color
        scale: Qt.size(root.unit, root.unit)

        PathSvg {
            path: "M8.7 12.3C6.6 12.6 5.4 11 5.5 8.8c2.2.1 3.6 1.5 3.2 3.5zM12.1 9.6C10.4 8.4 10.6 6.3 12.2 4.8c1.5 1.6 1.6 3.6-.1 4.8zM14.5 10.1C14.3 8 15.9 6.8 18.1 7c-.1 2.2-1.6 3.5-3.6 3.1z"
        }
    }
}
