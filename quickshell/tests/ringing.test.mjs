import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Ringing = loadScript(new URL("../Common/Ringing.js", import.meta.url));
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("an alarm and a timer are read with the time that Clock shows", () => {
    assert.deepEqual({ ...Ringing.read('{"kind":"alarm","time":"07:30"}') }, { "isTimer": false, "time": "07:30" });
    assert.deepEqual({ ...Ringing.read('{"kind":"timer","time":"25:00"}') }, { "isTimer": true, "time": "25:00" });
});

test("the name of an alarm never reaches the lock screen", () => {
    assert.deepEqual(Object.keys(Ringing.read('{"kind":"alarm","time":"07:30","name":"Doctor"}')), ["isTimer", "time"]);
});

test("a file that is empty, half written or strange counts as silence", () => {
    for (const text of ["", "{", "null", "3", "[]", '{"kind":"bell","time":"07:30"}', '{"kind":"alarm"}', '{"kind":"alarm","time":""}', '{"kind":"alarm","time":730}', `{"kind":"alarm","time":"${"7".repeat(17)}"}`])
        assert.equal(Ringing.read(text), null, text);
});

test("the main button gives an alarm more time and ends a timer", () => {
    const card = read("../Modules/Lock/LockRinging.qml");
    assert.match(card, /answer\(root\.isTimer\)[\s\S]*answer\(!root\.isTimer\)/);
    assert.match(read("../Services/RingingService.qml"), /isLater \? "later" : "stop"/);
});

test("a card is gone once it is answered, also when Clock is not there any more", () => {
    const answer = read("../Services/RingingService.qml").match(/function answer\(isLater\) \{([\s\S]*?)\n    \}/)[1];
    assert.match(answer, /execDetached[\s\S]*call = null;/);
});

test("typing goes to the password after an answer", () => {
    assert.match(read("../Modules/Lock/LockRinging.qml"), /RingingService\.answer\(isLater\);\s*answered\(\);/);
    assert.match(read("../Modules/Lock/LockScreenContent.qml"), /LockRinging \{[^}]*onAnswered: Qt\.callLater\(\(\) => root\.focusPasswordField\(\)\)/);
});

test("the clock and the date step aside for the card, and the password stays", () => {
    const layer = read("../Modules/Plugins/WidgetEditLayer.qml");
    const [, body] = layer.match(/function shows\(type\) \{([\s\S]*?)\n    \}/);
    const shows = (clockSteps, type) => new Function("clockSteps", "shownTypes", "type", body)(clockSteps, [], type);
    assert.deepEqual(["desktopClock", "lockDate", "lockAuth", "lockPower"].map(type => shows(true, type)), [false, false, true, true]);
    assert.equal(shows(false, "desktopClock"), true);
    assert.match(layer, /clockSteps: lockScreen && !greeter && !editMode && RingingService\.rings/);
});
