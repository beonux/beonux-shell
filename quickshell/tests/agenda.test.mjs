import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { loadScript } from "./qml-script.mjs";

const Agenda = loadScript(new URL("../Common/Agenda.js", import.meta.url));
const now = new Date(2026, 11, 31, 12, 0);
const event = more => ({ "id": "a", "title": "Lunch", "all_day": false, "from": "2026-12-31T12:30", "to": "2026-12-31T13:15", ...more });
const titles = (events, count = 9) => Agenda.nextEvents(JSON.stringify(events), now, count).map(next => next.title);

test("the soonest event stands first and one that is over is gone", () => {
    assert.deepEqual([...titles([
        event({ "id": "b", "title": "Party", "from": "2027-01-01T20:00", "to": "2027-01-01T23:00" }),
        event(),
        event({ "id": "c", "title": "Breakfast", "from": "2026-12-31T08:00", "to": "2026-12-31T08:30" }),
        event({ "id": "d", "title": "Work", "from": "2026-12-31T09:00", "to": "2026-12-31T17:00" })
    ])], ["Work", "Lunch", "Party"]);
});

test("a day without times lasts until its midnight and stands before the times of that day", () => {
    const eve = event({ "id": "e", "title": "Eve", "all_day": true, "from": "2026-12-31", "to": "2026-12-31" });
    const before = event({ "id": "f", "title": "Before", "all_day": true, "from": "2026-12-30", "to": "2026-12-30" });
    assert.deepEqual([...titles([event(), before, eve])], ["Eve", "Lunch"]);
});

test("an event is listed once, a reminder without length counts, and what cannot be read is left out", () => {
    const reminder = event({ "id": "r", "title": "Call", "from": "2026-12-31T12:00", "to": "2026-12-31T12:00" });
    assert.deepEqual([...titles([event(), event(), reminder, event({ "id": "x", "from": "soon" })])], ["Call", "Lunch"]);
    assert.equal(titles([event(), reminder], 1).length, 1);
    assert.equal(Agenda.nextEvents(JSON.stringify([event({ "title": undefined })]), now, 1)[0].title, "");
});

test("the days until an event are counted by the calendar and not by hours", () => {
    assert.equal(Agenda.daysUntil(new Date(2027, 0, 1, 0, 5), new Date(2026, 11, 31, 23, 55)), 1);
    assert.equal(Agenda.daysUntil(new Date(2026, 11, 29), now), 0);
});

test("a city shows its own time, also on another day", () => {
    const noon = new Date(Date.UTC(2026, 11, 31, 12, 0));
    const status = JSON.stringify({ "cities": [{ "city": "Tokyo", "offset": 32400 }, { "city": "Kiritimati", "offset": 50400 }, { "city": "Paris", "offset": 3600 }] });
    const [tokyo, far, ...rest] = Agenda.cities(status, noon, 2);
    assert.equal(rest.length, 0);
    assert.deepEqual([tokyo.name, tokyo.clock.getHours(), tokyo.clock.getDate()], ["Tokyo", 21, 31]);
    assert.deepEqual([far.clock.getHours(), far.clock.getDate()], [2, 1]);
    const here = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    assert.equal(far.day, Math.round((here(far.clock) - here(noon)) / 86400000));
});

// The engine refuses a whole file when a part has the name of something in the language. The sum card was lost that way.
test("no part has a name that the language has already", () => {
    const root = fileURLToPath(new URL("..", import.meta.url));
    const taken = new Set([...Object.getOwnPropertyNames(globalThis), "print", "gc", "Qt", "qsTr", "qsTrId", "XMLHttpRequest"]);
    const named = text => [...text.matchAll(/^\s*id:\s*(\w+)/gm)].map(match => match[1]).filter(name => taken.has(name));
    assert.deepEqual(named("Item {\n    id: escape\n}"), ["escape"]);
    const files = globSync("**/*.qml", { cwd: root });
    assert.ok(files.length > 100);
    assert.deepEqual(files.flatMap(file => named(readFileSync(`${root}/${file}`, "utf8")).map(name => `${file}: ${name}`)), []);
});
