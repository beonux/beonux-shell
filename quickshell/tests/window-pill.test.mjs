import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Pill = loadScript(new URL("../Common/WindowPill.js", import.meta.url));
const plain = value => JSON.parse(JSON.stringify(value));

const window = (id, cluster, status = "idle") => ({
    id,
    beonux: { status, cluster, actions: [{ action: "yield", label: "Yield to Background", keys: "Super+Alt+Y" }] }
});

test("a window offers what the window manager says, with its key and a symbol", () => {
    const [row, ...others] = plain(Pill.rows([window(1, 1)], 1));
    assert.deepEqual(others, []);
    assert.equal(row.label, "");
    assert.deepEqual(row.offers, [{ name: "yield", label: "Yield to Background", key: "Y", icon: "visibility_off", all: false }]);
    assert.deepEqual(plain(Pill.request(row.offers[0], 1)), { Action: { WindowAction: { id: 1, action: "yield" } } });
});

test("a status that waits for a person has words", () => {
    assert.equal(Pill.rows([window(1, 1, "awaiting_approval")], 1)[0].label, "Waits for you");
    assert.equal(Pill.rows([window(1, 1, "error")], 1)[0].icon, "error");
});

test("windows that belong together have a row for all of them", () => {
    const rows = plain(Pill.rows([window(1, 1), window(2, 1), window(3, 3)], 2));
    assert.equal(rows[1].label, "2 windows");
    assert.deepEqual(rows[1].offers.map(o => o.name), ["park", "promote", "commit"]);
    assert.deepEqual(plain(Pill.request(rows[1].offers[0], 2)), { Action: { ClusterAction: { id: 2, action: "park" } } });
});

test("every word of the pill is there in French", () => {
    const french = JSON.parse(readFileSync(new URL("../translations/poexports/fr.json", import.meta.url), "utf8"));
    // The words of the window manager, crates/makiniri-desk/src/status.rs, then those of this file.
    const words = ["Width", "Keep in view", "Let it scroll", "Hide", "Close", "Put back", "Got it", "Approve", "Show changes", "Stop the agent",
        ...plain(Pill.rows([window(1, 1), window(2, 1)], 1))[1].offers.map(offer => offer.label)];
    for (const word of words)
        assert.ok(french[word]?.[word], word);
});

test("no pill for a window that is gone, or of another window manager", () => {
    assert.deepEqual(plain(Pill.rows([], 1)), []);
    assert.deepEqual(plain(Pill.rows([{ id: 1 }], 1)), []);
    assert.equal(Pill.symbol("new"), "bolt");
});

test("the pill is over the middle of its window and on the screen", () => {
    assert.equal(Pill.left({ x: 100, width: 800 }, 400, 1920, 8), 300);
    assert.equal(Pill.left({ x: -700, width: 800 }, 400, 1920, 8), 8);
    assert.equal(Pill.left({ x: 1800, width: 800 }, 400, 1920, 8), 1512);
});
