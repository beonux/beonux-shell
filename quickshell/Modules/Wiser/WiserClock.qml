import QtQuick
import QtQuick.Shapes
import Quickshell
import qs.Common
import "WiserClock.js" as Clock

// A watch with the real time. The arc on its edge runs from now to the end.
// The hands are the four bars of the x of Beonux. They never touch, so there is no hub.
Item {
    id: root

    // when the arc ends, in milliseconds as Date.now()
    property real until: 0
    // The large one has every minute and a second hand, and its hands begin as the x.
    property bool large: false
    property date now: new Date()
    // from the x, 0, to the time, 1
    property real settled: large && !Theme.reduceMotion ? 0 : 1

    readonly property real unit: width / 100
    readonly property real thick: large ? 2.5 : 3.4
    readonly property real hour: Clock.between(Clock.x.hour, Clock.hourAngle(now), settled)
    readonly property real minute: Clock.between(Clock.x.minute, Clock.minuteAngle(now), settled)

    implicitWidth: 89
    implicitHeight: width

    // The second hand beats eight times a second, as in a mechanical watch. A frame for each would cost far more.
    Timer {
        interval: Theme.reduceMotion ? 1000 : 125
        repeat: true
        running: root.large && root.visible
        onTriggered: root.now = new Date()
    }

    SystemClock {
        precision: SystemClock.Minutes
        enabled: !root.large && root.visible
        onDateChanged: root.now = new Date()
    }

    SequentialAnimation {
        running: root.large && !Theme.reduceMotion

        PauseAnimation {
            duration: 1000
        }
        NumberAnimation {
            target: root
            property: "settled"
            from: 0
            to: 1
            duration: 800
            easing.type: Easing.InOutCubic
        }
    }

    // One line from the middle outwards, in hundredths of the clock.
    component Bar: Item {
        id: bar

        property real from
        property real to
        property real thickness: root.thick
        property color color: WiserPalette.hands

        anchors.fill: parent

        Rectangle {
            x: root.width / 2 - width / 2
            y: root.unit * (50 - bar.to - bar.thickness / 2)
            width: root.unit * bar.thickness
            height: root.unit * (bar.to - bar.from + bar.thickness)
            radius: width / 2
            color: bar.color
            antialiasing: true
        }
    }

    component Hand: Item {
        id: hand

        property real angle
        property real other
        property real length
        readonly property real tail: Clock.tail(angle, other)

        anchors.fill: parent

        Bar {
            rotation: hand.angle
            from: root.thick * 0.96
            to: 13 + (hand.length - 13) * root.settled
        }

        Bar {
            visible: hand.tail > 0
            rotation: hand.angle + 180
            from: root.thick * 0.96
            to: from + (13 - 4.5 * root.settled - from) * hand.tail
        }
    }

    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeColor: WiserPalette.rim
            strokeWidth: root.unit * (root.large ? 0.5 : 1)
            fillGradient: RadialGradient {
                centerX: root.width / 2
                centerY: root.width * 0.38
                centerRadius: root.width * 0.68
                focalX: centerX
                focalY: centerY

                GradientStop {
                    position: 0
                    color: WiserPalette.faceTop
                }
                GradientStop {
                    position: 1
                    color: WiserPalette.faceEdge
                }
            }

            PathAngleArc {
                centerX: root.width / 2
                centerY: root.width / 2
                radiusX: root.unit * 48
                radiusY: root.unit * 48
                sweepAngle: 360
            }
        }

        ShapePath {
            strokeColor: WiserPalette.accent
            strokeWidth: root.unit * (root.large ? 2.2 : 4.2)
            fillColor: "transparent"
            capStyle: ShapePath.FlatCap

            PathAngleArc {
                centerX: root.width / 2
                centerY: root.width / 2
                radiusX: root.unit * 44.8
                radiusY: root.unit * 44.8
                startAngle: Clock.minuteAngle(root.now) - 90
                sweepAngle: Clock.arc(root.until - root.now)
            }
        }
    }

    Repeater {
        model: root.large ? 60 : 12

        Bar {
            required property int index
            readonly property int mark: root.large ? index : index * 5
            readonly property bool strong: mark % 5 === 0

            rotation: mark * 6
            // never thinner than one pixel, or it breaks up into dots
            thickness: !strong ? Math.max(0.28, 1 / root.unit) : (root.large ? 1.1 : 1.4)
            to: 41.2 - thickness / 2
            from: to - (mark % 15 === 0 ? 8 : (strong ? 5.5 : 2.4)) + thickness
            opacity: strong ? 1 : 0.72
        }
    }

    Hand {
        angle: root.hour
        other: root.minute
        length: 24
    }

    Hand {
        angle: root.minute
        other: root.hour
        length: 39.5
    }

    Bar {
        visible: root.large && root.settled === 1 && !Theme.reduceMotion
        rotation: Clock.secondAngle(root.now)
        thickness: 0.5
        from: 12
        to: 41
        color: WiserPalette.accent
    }
}
