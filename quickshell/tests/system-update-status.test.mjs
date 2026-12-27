import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Services/SystemUpdateService.qml", import.meta.url), "utf8");
const body = source.match(/^    function idleStatus\(\) \{\n[\s\S]*?^    \}/m)[0];
const failed = source.match(/readonly property bool checkFailed: (.*)/)[1];

function title(state) {
    const scope = vm.createContext({ I18n: { tr: (text) => text }, errorCode: "", lastCheckUnix: 0, lastSuccessUnix: 0, noRelease: false, ...state });
    scope.checkFailed = vm.runInContext(failed, scope);
    vm.runInContext(body, scope);
    return scope.idleStatus().title;
}

test("only a check that worked says up to date", () => {
    assert.equal(title({ lastCheckUnix: 5, lastSuccessUnix: 5 }), "Up to date");
    assert.equal(title({}), "Not checked yet");
    assert.equal(title({ lastCheckUnix: 5, lastSuccessUnix: 5, noRelease: true }), "No updates yet");
    assert.equal(title({ lastCheckUnix: 5, lastSuccessUnix: 5, errorCode: "offline" }), "Can't check for updates");
    // A check in the background fails without an error code.
    assert.equal(title({ lastCheckUnix: 9, lastSuccessUnix: 5 }), "Can't check for updates");
});
