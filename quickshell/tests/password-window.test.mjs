// The password window says whose password it wants and what it is for, in the person's language.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import test from "node:test";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const words = vm.createContext({});
vm.runInContext(read("Common/PasswordWindow.js").replace(/^\.pragma.*$/m, ""), words);

test("the usual sentence of the system gives its program", () => {
    const sentence = program => `Authentication is needed to run \`${program}' as the super user`;
    assert.equal(words.programToRun(sentence("/usr/bin/true")), "/usr/bin/true");
    assert.equal(words.programToRun(sentence("/opt/it's here/a b")), "/opt/it's here/a b");
});

test("any other sentence stays as the system says it", () => {
    for (const other of [null, "", "Sign in to example.org", "Authentication is needed to run `/usr/bin/true' as user mail", "Authentication is needed to run `a\nb' as the super user"])
        assert.equal(words.programToRun(other), "", String(other));
});

test("the account is called by its name, and a group is no account", () => {
    assert.equal(words.accountName({ string: "seb", displayName: "Seb Martin", isGroup: false }), "Seb Martin");
    assert.equal(words.accountName({ string: "seb", displayName: "Seb Martin,,,", isGroup: false }), "Seb Martin");
    assert.equal(words.accountName({ string: "seb", displayName: ",,,", isGroup: false }), "seb");
    assert.equal(words.accountName({ string: "seb", displayName: "S".repeat(25), isGroup: false }), "seb", "too long for the label");
    assert.equal(words.accountName({ string: "seb", displayName: "", isGroup: false }), "seb");
    assert.equal(words.accountName({ string: "wheel", displayName: "wheel", isGroup: true }), "");
    assert.equal(words.accountName(null), "");
});

test("the window shows both, in English and French", () => {
    const content = read("Modals/PolkitAuthContent.qml");
    const french = JSON.parse(read("translations/poexports/fr.json"));
    for (const text of ["Password of %1", "An administrator password is needed to run %1"]) {
        assert.ok(content.includes(`I18n.tr("${text}")`), text);
        assert.match(french[text][text], /%1/);
    }
    assert.doesNotMatch(content, /text: root\.currentFlow\?\.message/);
});

test("Beonux signs its notifications with a capital letter", () => {
    const root = new URL("../..", import.meta.url).pathname;
    const files = execFileSync("git", ["-C", root, "ls-files", "quickshell/Services", "quickshell/Modules", "core/internal/notify", "core/internal/screenshot"], { encoding: "utf8" });
    const signed = /"-a", "beonux"|appName = "beonux"|^\s*"beonux",$/m;
    const wrong = files.split("\n").filter(name => /\.(qml|go)$/.test(name) && signed.test(readFileSync(`${root}/${name}`, "utf8")));
    assert.deepEqual(wrong, []);
    assert.match(read("Modules/Notifications/NotificationCard.qml"), /\["Beonux", "beonux", "niri"\]\.includes\(notificationData\?\.appName\)/);
});
