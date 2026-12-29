// An agent sees the desktop only after a person said yes, and the way to stop it is always there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const Agent = loadScript(new URL("../Common/Agent.js", import.meta.url));
const plain = value => JSON.parse(JSON.stringify(value));
const agent = state => ({ serial: 3, name: "Codex", program: "/usr/bin/codex", state });

test("a question and the stop button are never there without an agent", () => {
    assert.deepEqual([null, agent("asked"), agent("working"), agent("paused")].map(Agent.asks), [false, true, false, false]);
    assert.deepEqual([null, agent("asked"), agent("working"), agent("paused")].map(Agent.there), [false, false, true, true]);
    assert.deepEqual([null, agent("working"), agent("paused")].map(Agent.waits), [false, false, true]);
});

test("the window manager is told what the person chose", () => {
    assert.deepEqual(plain(Agent.answer(agent("asked"), false)), { BeonuxAgent: { Answer: { serial: 3, yes: false } } });
    assert.deepEqual(plain([Agent.stop, Agent.goOn]), [{ BeonuxAgent: "Stop" }, { BeonuxAgent: "Resume" }]);
});

test("no is the answer that a hasty Return or Escape gives", () => {
    const question = read("Modules/Agent/AgentQuestion.qml");
    assert.match(question, /namespace: "beonux:agent"/, "the window manager looks for this name");
    assert.match(question, /onEscapePressed: root\.answer\(false\)/);
    const [no, yes] = question.split("DButton {").slice(1);
    assert.match(no, /forceActiveFocus[\s\S]*root\.answer\(false\)/);
    assert.match(yes, /enabled: !read\.running[\s\S]*root\.answer\(true\)/);
    assert.doesNotMatch(yes, /focus: true/);
});

test("a name that an agent chose is shown as plain text", () => {
    for (const name of ["AgentQuestion", "AgentCapsule"]) {
        const file = read(`Modules/Agent/${name}.qml`);
        const texts = file.split("StyledText {").slice(1);
        assert.ok(texts.length > 0);
        assert.ok(texts.every(text => text.includes("textFormat: Text.PlainText")), name);
    }
});

test("stop is on every screen and in no list that a person can empty", () => {
    const shell = read("DMSShell.qml");
    assert.match(shell, /Agent\.there\(NiriService\.agent\) \? Quickshell\.screens : \[\]/);
    assert.ok(!read("Modules/DBar/WidgetModel.js").includes("agent"));
});

test("a film shows the cup without touching the person's own switch", () => {
    assert.match(read("Services/NiriService.qml"), /case 'BeonuxAwake':\s+awakeApp = event\.BeonuxAwake\.app \?\? "";/);
    assert.match(read("Common/settings/BarWidgetDefaults.js"), /showIdleInhibitorIcon: true/);
    assert.match(read("Modules/DBar/Widgets/ControlCenterButton.qml"), /showIdleInhibitorIcon && \(SessionService\.idleInhibited \|\| NiriService\.awakeApp !== ""\)/);
});
