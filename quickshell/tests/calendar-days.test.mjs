import assert from "node:assert/strict";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Days = loadScript(new URL("../Common/CalendarDays.js", import.meta.url));
const first = new Date(2026, 11, 28);
const last = new Date(2027, 0, 3);
const event = more => ({ "id": "a", "title": "Lunch", "place": "", "notes": "", "all_day": false, "from": "2026-12-30T12:30", "to": "2026-12-30T13:15", ...more });
const read = (...events) => Days.byDate(JSON.stringify(events), first, last);

test("an event stands on its day with its times", () => {
    const days = read(event({ "place": "Café", "notes": "see https://beonux.com/menu now" }));
    assert.deepEqual(Object.keys(days), ["2026-12-30"]);
    const [lunch] = days["2026-12-30"];
    assert.deepEqual([lunch.title, lunch.location, lunch.url], ["Lunch", "Café", "https://beonux.com/menu"]);
    assert.deepEqual([lunch.start.getHours(), lunch.start.getMinutes(), lunch.end.getHours(), lunch.end.getMinutes()], [12, 30, 13, 15]);
    assert.ok(!lunch.allDay && !lunch.isMultiDay && lunch.readOnly);
});

test("a trip of three days stands on each of them, over the end of the year", () => {
    const days = read(event({ "all_day": true, "from": "2026-12-31", "to": "2027-01-02" }));
    assert.deepEqual(Object.keys(days), ["2026-12-31", "2027-01-01", "2027-01-02"]);
    assert.ok(Object.values(days).every(([trip]) => trip.allDay && trip.isMultiDay));
});

test("a night is cut at midnight", () => {
    const days = read(event({ "from": "2026-12-30T22:00", "to": "2026-12-31T06:00" }));
    assert.equal(days["2026-12-30"][0].end.getHours(), 23);
    assert.deepEqual([days["2026-12-31"][0].start.getHours(), days["2026-12-31"][0].end.getHours()], [0, 6]);
});

test("what ends at midnight is not on the next day", () => {
    assert.deepEqual(Object.keys(read(event({ "to": "2026-12-31T00:00" }))), ["2026-12-30"]);
    assert.deepEqual(Object.keys(read(event({ "from": "2026-12-31T00:00", "to": "2026-12-31T00:00" }))), ["2026-12-31"]);
});

test("days that nobody asked for are left out", () => {
    const days = read(event({ "all_day": true, "from": "2026-01-01", "to": "2030-01-01" }));
    assert.equal(Object.keys(days).length, 7);
    assert.deepEqual(Object.keys(days)[0], "2026-12-28");
});

test("a time that cannot be read is no event", () => {
    assert.deepEqual(Object.keys(read(event({ "from": "soon" }), event({ "to": "2026-12-29T00:00" }))), []);
    assert.throws(() => Days.byDate("not a list", first, last));
});
