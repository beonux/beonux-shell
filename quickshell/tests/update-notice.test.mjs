import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Notice = loadScript(new URL("../Services/UpdateNotice.js", import.meta.url));
const Spec = loadScript(new URL("../Common/settings/SettingsSpec.js", import.meta.url));
const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const words = updates => ({ ...Notice.words(updates) });
const app = { name: "org.gnome.Maps", backend: "flatpak" };

test("the notice names the version of Beonux, and counts apps", () => {
    assert.deepEqual(words([app, { name: "beonux", backend: "beonux", toVersion: "0.0.2" }]), { key: "beonux", value: "0.0.2" });
    assert.deepEqual(words([app]), { key: "one", value: 1 });
    assert.deepEqual(words([app, app]), { key: "many", value: 2 });
});

test("a person is told once a day at most that an update is ready", () => {
    assert.equal(Spec.SPEC.updaterNotify.def, true);
    assert.equal(Spec.SPEC.updaterIntervalSeconds.def, 86400);
    assert.equal(Spec.SPEC.updaterNotifyMinSeconds.def, 86400);
});

test("the settings do not ask for a name that is not there", () => {
    // The start screen left the shell, and its flag with it.
    for (const file of ["../Common/SettingsData.qml", "../Common/SessionData.qml", "../Common/Theme.qml"])
        assert.doesNotMatch(read(file), /isGreeterMode/, file);
});
