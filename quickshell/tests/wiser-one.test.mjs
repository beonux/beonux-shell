import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const clock = loadScript(new URL("../Modules/Wiser/WiserClock.js", import.meta.url));
const dates = loadScript(new URL("../Common/DateOnly.js", import.meta.url));
const spec = readFileSync(new URL("../Common/settings/SettingsSpec.js", import.meta.url), "utf8");
const service = readFileSync(new URL("../Services/BreakReminderService.qml", import.meta.url), "utf8");
const plain = value => JSON.parse(JSON.stringify(value));

test("the hands of the watch show the time", () => {
    const time = new Date(2026, 11, 31, 22, 9, 30, 500);
    assert.equal(clock.hourAngle(time), (10 + 9.5 / 60) * 30);
    assert.equal(clock.minuteAngle(time), 57);
    assert.equal(clock.secondAngle(time), 183);
});

test("the hands leave the x of Beonux by the shorter way", () => {
    assert.equal(clock.between(clock.x.hour, 20, 0), 317.3);
    assert.ok(Math.abs(clock.between(clock.x.hour, 20, 1) - 380) < 1e-9);
    assert.ok(Math.abs(clock.between(clock.x.minute, 350, 1) + 10) < 1e-9);
});

test("a tail never lies on the other hand", () => {
    assert.equal(clock.tail(0, 180), 0);
    assert.equal(clock.tail(46.5, 198), 0);
    assert.equal(clock.tail(0, 135), 0.4);
    assert.ok(Math.abs(clock.tail(0, 126.5) - 0.7) < 1e-9);
    assert.equal(clock.tail(0, 118), 1);
    assert.equal(clock.tail(350, 10), 1);
    assert.equal(clock.tail(clock.x.hour, clock.x.minute), 1);
});

test("the arc is as long as the way of the minute hand until the end", () => {
    assert.equal(clock.arc(5 * 60000), 30);
    assert.equal(clock.arc(90 * 60000), 360);
    assert.equal(clock.arc(-1), 0);
});

test("a month stands under the names of its days whatever day a week begins with", () => {
    const monday = plain(dates.monthCells(new Date(2026, 11, 31, 12), 1));
    assert.deepEqual(monday.slice(0, 7).map(cell => cell.weekday), [1, 2, 3, 4, 5, 6, 0]);
    assert.deepEqual(monday.slice(7, 10).map(cell => cell.text), ["", "1", "2"]);
    assert.equal(monday.length, 7 + 1 + 31);
    assert.deepEqual(monday.filter(cell => cell.today).map(cell => cell.text), ["31"]);
    const sunday = plain(dates.monthCells(new Date(2027, 1, 3, 12), 0));
    assert.deepEqual(sunday.slice(7, 9).map(cell => cell.text), ["", "1"]);
    assert.equal(sunday.at(-1).text, "28");
});

test("the break timer starts off with the usual rhythm of work and rest", () => {
    const value = name => spec.match(new RegExp(`\\b${name}: \\{\\s+def: (\\w+)`))[1];
    assert.equal(value("wellbeingBreaksEnabled"), "false");
    assert.deepEqual(["Interval", "Duration", "sBeforeLong"].map(name => Number(value(`wellbeingBreak${name}`))), [25, 300, 3]);
    assert.equal(value("wellbeingLongBreakDuration"), "15");
});

test("a break waits while others see the screen unless the person asks for it", () => {
    assert.match(service, /if \(microphoneActive \|\| PrivacyService\.seenByOthers\)\s+return true;/);
    const now = service.slice(service.indexOf("function breakNow()"), service.indexOf("function advance()"));
    assert.doesNotMatch(now, /suppressed/);
});

test("a paused timer stays paused behind a locked screen", () => {
    assert.match(service, /if \(phase === "paused" && enabled\)\s+return;/);
    assert.match(service, /if \(sessionLocked && phase !== "paused"\)\s+stop\(\);/);
});
