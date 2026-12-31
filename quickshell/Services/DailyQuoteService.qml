pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io
import qs.Common
import "../Common/DailyQuote.js" as DailyQuote

// The quote of the day from The Wiser One. The file is on this computer, and nothing is asked on the internet.
Singleton {
    id: root

    readonly property var quotes: DailyQuote.read(file.text())
    readonly property string words: DailyQuote.ofDay(quotes, clock.date, I18n.locale().name.split("_")[0])
    readonly property string author: "The Wiser One"

    FileView {
        id: file
        path: Paths.strip(Qt.resolvedUrl("../assets/quotes.json"))
        blockLoading: true
    }

    SystemClock {
        id: clock
        precision: SystemClock.Hours
    }
}
