import QtQuick
import qs.Common
import qs.DCommon.Widgets
import qs.Services

// The quote of the day in lines of about the same length, so that no word stands alone on the last one.
StyledText {
    id: root

    property real room: 300

    // All words on one line, shared out over the lines that they need, with a little to spare for where they break.
    readonly property int needed: Math.max(1, full.lineCount)
    readonly property real balanced: Math.min(room, measure.advanceWidth / needed * 1.13)

    width: probe.lineCount <= full.lineCount ? balanced : room
    text: DailyQuoteService.words
    visible: text !== ""
    color: WiserPalette.ink
    wrapMode: Text.WordWrap
    lineHeightMode: Text.FixedHeight

    TextMetrics {
        id: measure
        font: root.font
        text: root.text
    }

    component Trial: StyledText {
        visible: false
        text: root.text
        font: root.font
        wrapMode: Text.WordWrap
    }

    Trial {
        id: full
        width: root.room
    }

    Trial {
        id: probe
        width: root.balanced
    }
}
