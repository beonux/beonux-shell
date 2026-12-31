// An agent calls a tool only after a person said so. The guard asks, the window manager judges, and this card is what the person sees.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const Tool = loadScript(new URL("../Common/ToolQuestion.js", import.meta.url));
const card = read("Modules/Agent/ToolQuestion.qml");

test("the window manager is told which answer a person chose for a tool", () => {
    const said = word => JSON.parse(JSON.stringify(Tool.answer({ serial: 7 }, word)));
    for (const word of [Tool.NO, Tool.ONCE, Tool.SESSION])
        assert.deepEqual(said(word), { BeonuxTool: { Answer: { serial: 7, said: word } } });
    assert.deepEqual([Tool.NO, Tool.ONCE, Tool.SESSION], ["no", "once", "session"]);
});

test("a hasty Return or Escape allows no tool", () => {
    assert.match(card, /namespace: "beonux:tool"/, "the window manager looks for this name");
    assert.match(card, /onEscapePressed: root\.answer\(Tool\.NO\)/);
    const [session, once, no] = card.split("DButton {").slice(1);
    assert.match(no, /forceActiveFocus[\s\S]*root\.answer\(Tool\.NO\)/);
    assert.match(once, /enabled: !read\.running[\s\S]*root\.answer\(Tool\.ONCE\)/);
    assert.match(session, /enabled: !read\.running[\s\S]*root\.answer\(Tool\.SESSION\)/);
    for (const yes of [session, once])
        assert.doesNotMatch(yes, /focus: true/);
});

test("nothing that an agent gives a tool is read as markup or takes the place of a name", () => {
    const texts = card.split("StyledText {").slice(1);
    assert.equal(texts.length, 5);
    assert.ok(texts.every(text => text.includes("textFormat: Text.PlainText")));
    assert.equal(Tool.named("The tool %1 of %2", "a%2%1", "files"), "The tool a%2%1 of files");
    assert.match(card, /Tool\.named\(I18n[^\n]*root\.question\.tool, root\.question\.server\)/);
});

test("the card is there exactly while a question is open", () => {
    assert.match(read("DMSShell.qml"), /active: NiriService\.toolQuestion !== null/);
    assert.match(read("Services/NiriService.qml"), /case 'BeonuxToolChanged':\s+toolQuestion = event\.BeonuxToolChanged\.question;/);
});
