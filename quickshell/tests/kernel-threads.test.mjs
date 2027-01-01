import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const sort = {};
vm.runInNewContext(read("../Services/ProcessSort.js").replace(/^\.pragma library$/m, ""), sort);
const view = read("../Modules/ProcessList/ProcessesView.qml");

/// The rows that the list shows, worked out by the code of the view itself.
function shown(processes, { searchText = "", processFilterTypes = ["user", "system"], onlineOnly = false } = {}) {
    const body = view.match(/readonly property var filteredProcesses: \{\n([\s\S]*?)\n    \}\n/)[1];
    const context = {
        active: true, searchText, processFilterTypes, onlineOnly, ProcessSort: sort,
        filtered: searchText.length > 0 || processFilterTypes.length === 1 || onlineOnly,
        DgopService: { allProcesses: processes, currentSort: "pid", processComparator: () => (a, b) => a.pid - b.pid },
        ProcessListMetrics: { appGroups: list => list.slice(), appEntry: () => null },
        UserInfoService: { username: "beonux" }
    };
    return Array.from(vm.runInNewContext(`(() => {\n${body}\n})()`, context), p => p.command);
}

const processes = [
    { pid: 1, ppid: 0, command: "systemd", username: "root" },
    { pid: 2, ppid: 0, command: "kthreadd", username: "root" },
    { pid: 40, ppid: 2, command: "kworker/0:1", username: "root" },
    { pid: 900, ppid: 1, command: "chrome", username: "beonux" }
];

test("the list leaves the threads of the kernel out at first", () => {
    assert.deepEqual(shown(processes), ["systemd", "chrome"]);
});

test("System and a search still find the threads of the kernel", () => {
    assert.deepEqual(shown(processes, { processFilterTypes: ["system"] }), ["systemd", "kthreadd", "kworker/0:1"]);
    assert.deepEqual(shown(processes, { searchText: "kworker" }), ["kworker/0:1"]);
});
