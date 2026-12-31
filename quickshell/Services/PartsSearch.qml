pragma Singleton
pragma ComponentBehavior: Bound

import QtQuick
import Quickshell
import Quickshell.Io

// Whether the list of everything that Beonux is made of has something for the words in the launcher.
// beonux-inventory reads the list once and then answers one question for each line. It ends when nobody asks for a while.
Singleton {
    id: root

    // The question that was answered last, and how many parts it found.
    property string question: ""
    property int found: 0
    property string wanted: ""
    property bool missing: false

    signal answered

    // How many parts fit, as far as it is known now. `answered` says when more is known.
    function count(query: string): int {
        const words = query.trim();
        if (words.length < 3 || missing)
            return 0;
        if (words !== question && words !== wanted) {
            wanted = words;
            if (helper.running)
                helper.write(words + "\n");
            else
                start();
        }
        rest.restart();
        return words === question ? found : 0;
    }

    function start() {
        helper.stdinEnabled = true;
        helper.running = true;
    }

    function take(line: string) {
        try {
            const answer = JSON.parse(line);
            if (answer.question !== wanted)
                return;
            question = answer.question;
            found = answer.found;
        } catch (e) {
            return;
        }
        answered();
    }

    Timer {
        id: rest
        interval: 60000
        onTriggered: helper.stdinEnabled = false
    }

    Process {
        id: helper

        property bool began: false

        command: ["beonux-inventory", "--most", "1"]
        stdinEnabled: true
        onStarted: {
            began = true;
            write(root.wanted + "\n");
        }
        onRunningChanged: {
            if (running)
                return;
            // Without the program there is no such line in the launcher, and nobody asks again.
            root.missing = !began;
            began = false;
            root.wanted = root.question;
        }
        stdout: SplitParser {
            onRead: line => root.take(line)
        }
    }
}
