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
    const said = (yes, use) => ({ BeonuxAgent: { Answer: { serial: 3, yes, use } } });
    assert.deepEqual(plain(Agent.answer(agent("asked"), false)), said(false, false));
    assert.deepEqual(plain(Agent.answer(agent("asked"), true, false)), said(true, false));
    assert.deepEqual(plain(Agent.answer(agent("asked"), true, true)), said(true, true));
    assert.deepEqual(plain([Agent.stop, Agent.goOn]), [{ BeonuxAgent: "Stop" }, { BeonuxAgent: "Resume" }]);
});

test("no is the answer that a hasty Return or Escape gives", () => {
    const question = read("Modules/Agent/AgentQuestion.qml");
    assert.match(question, /namespace: "beonux:agent"/, "the window manager looks for this name");
    assert.match(question, /onEscapePressed: root\.answer\(false, false\)/);
    const [use, look, no] = question.split("DButton {").slice(1);
    assert.match(no, /forceActiveFocus[\s\S]*root\.answer\(false, false\)/);
    assert.match(look, /enabled: !read\.running[\s\S]*root\.answer\(true, false\)/);
    assert.match(use, /visible: root\.offersUse[\s\S]*enabled: !read\.running[\s\S]*root\.answer\(true, true\)/);
    for (const yes of [use, look])
        assert.doesNotMatch(yes, /focus: true/);
});

test("a terminal is a question of its own, with the stop button still there", () => {
    const about = { ...agent("asked"), terminal: "~ - fish" };
    assert.deepEqual([null, agent("asked"), { ...agent("asked"), terminal: null }, about].map(Agent.terminal), ["", "", "", "~ - fish"]);
    assert.deepEqual([Agent.asks(about), Agent.there(about), Agent.waits(about)], [true, true, false]);
    const question = read("Modules/Agent/AgentQuestion.qml");
    assert.match(question, /offersUse: uses && terminal === ""/, "one yes, for this window");
    assert.match(question, /It can run any command as you/);
});

test("clicking is offered only to an agent that asked for it", () => {
    assert.deepEqual([null, agent("asked"), { ...agent("asked"), use: false }, { ...agent("asked"), use: true }].map(Agent.uses), [false, false, false, true]);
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
