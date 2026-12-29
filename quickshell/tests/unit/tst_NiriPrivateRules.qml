import QtQuick
import QtTest
import "../../Services" as Services

Item {
    Services.NiriPrivateRules {
        id: rules
    }

    SignalSpy {
        id: changes
        target: rules
        signalName: "contentChanged"
    }

    TestCase {
        name: "NiriPrivateRules"

        function init() {
            rules.hideMessages = false;
            rules.passwordTitle = "Authentication";
            changes.clear();
        }

        // The rules without the words at the top: [kind, what it names, what it is left out of].
        function read() {
            const found = [];
            const left = rules.content.replace(/^(\S+) \{\n((?:    match .*\n)+)    block-out-from "(.*)"\n\}\n/gm, (_, kind, matches, from) => {
                found.push([kind, matches.match(/"\^[^"]*\$"/g).map(name => name.slice(2, -2)), from]);
                return "";
            });
            compare(left.replace(/^(\/\/.*)?\n/gm, ""), "");
            return found;
        }

        function test_a_password_is_never_shared_and_on_no_picture() {
            const secret = [["window-rule", ["dev\\\\.duxlabs\\\\.shell", "Authentication"], "screen-capture"], ["layer-rule", ["dms:polkit-auth-surface", "dms:wifi-password", "dms:wifi-qrcode", "dms:bluetooth-pairing"], "screen-capture"]];
            compare(read(), secret);
            rules.hideMessages = true;
            compare(read().slice(0, 2), secret);
        }

        function test_messages_follow_the_switch_each_time() {
            for (let turn = 1; turn <= 3; turn++) {
                rules.hideMessages = true;
                compare(read()[2], ["layer-rule", ["dms:notification-popup", "dms:notification-center-modal", "dms:clipboard", "dms:popout-private"], "screencast"]);
                rules.hideMessages = false;
                compare(read().length, 2);
                compare(changes.count, 2 * turn);
            }
        }

        function test_the_window_is_known_before_and_after_the_language_is_loaded() {
            rules.passwordTitle = "Authentification";
            compare(changes.count, 1);
            const app = "dev\\\\.duxlabs\\\\.shell";
            compare(read()[0][1], [app, "Authentication", app, "Authentification"]);
        }
    }
}
