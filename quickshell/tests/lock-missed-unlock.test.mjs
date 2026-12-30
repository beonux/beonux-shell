import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Modules/Lock/Lock.qml", import.meta.url), "utf8");
const body = name => source.match(new RegExp(`^    function ${name}\\([^)]*\\) \\{\\n[\\s\\S]*?^    \\}`, "m"))[0].replace(/(\w+): bool/g, "$1");

function lock(integration = true) {
    const sent = [];
    const state = vm.createContext({
        unlockUnsent: false, releasing: false, shouldLock: false, pendingLock: false, lockInitiatedLocally: false, lockPowerOffArmed: false, powerOffOnLock: false,
        handleLoginctlCustomLock: () => false,
        SettingsData: { loginctlLockIntegration: integration },
        SessionService: { active: true },
        DMSService: {
            isConnected: false,
            setLockedHint: locked => sent.push(["hint", locked]),
            lockSession: () => sent.push(["lock"]),
            unlockSession: done => { sent.push(["unlock"]); state.answer = done; }
        }
    });
    for (const name of ["notifyLoginctl", "sendMissedUnlock", "followLoginctlLock"])
        vm.runInContext(body(name), state);
    return { state, sent };
}

// Dux Shell issue 4020.
test("an unlock while the backend is away is told when it is back, and does not lock again", () => {
    const { state, sent } = lock();
    state.notifyLoginctl(false);
    state.sendMissedUnlock();
    assert.deepEqual(sent, [], "nobody is there yet");
    state.DMSService.isConnected = true;
    state.sendMissedUnlock();
    assert.deepEqual(sent, [["hint", false], ["unlock"]]);
    state.followLoginctlLock();
    assert.equal(state.shouldLock, false, "the old news does not lock");
    state.answer();
    state.sendMissedUnlock();
    assert.equal(sent.length, 2, "told once");
    state.followLoginctlLock();
    assert.equal(state.shouldLock, true, "a lock asked for later does");
});

test("a person who locks again in the meantime stays locked", () => {
    const { state, sent } = lock();
    state.notifyLoginctl(false);
    state.notifyLoginctl(true);
    state.DMSService.isConnected = true;
    state.sendMissedUnlock();
    assert.deepEqual(sent, []);
    state.followLoginctlLock();
    assert.equal(state.shouldLock, true);
});

test("nothing is kept when the system is not to know, or was told", () => {
    const { state } = lock(false);
    state.notifyLoginctl(false);
    assert.equal(state.unlockUnsent, false);
    const other = lock();
    other.state.DMSService.isConnected = true;
    other.state.notifyLoginctl(false);
    assert.deepEqual([other.state.unlockUnsent, other.sent], [false, [["unlock"]]]);
    assert.match(source, /target: DMSService\n\n\s+function onConnectionStateChanged\(\) \{\n\s+root\.sendMissedUnlock\(\);/);
});
