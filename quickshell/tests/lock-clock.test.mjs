import assert from "node:assert/strict";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const Spec = loadScript(new URL("../Common/settings/SettingsSpec.js", import.meta.url));

test("the clock of the lock and sign-in screens stays in one place", () => {
    for (const key of ["lockScreenWidgetInstances", "greeterWidgetInstances"]) {
        const clocks = Spec.SPEC[key].def.filter(widget => widget.widgetType === "desktopClock");
        assert.equal(clocks.length, 1, key);
        assert.equal(clocks[0].config.autoPosition, false, key);
        assert.equal(clocks[0].config.style, "expressive", key);
    }
    assert.equal(Spec.lockWidgetDefaults()[0].config.autoPosition, false);
});
