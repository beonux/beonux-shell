.pragma library

// A guard asks before an agent calls one of the tools that the person gave it. The window manager decides whether an answer counts; this only
// turns the choice into the message.

const NO = "no";
const ONCE = "once";
// This tool, until the agent ends.
const SESSION = "session";

// Both names go in at once, so that a tool whose name holds a %2 keeps it.
function named(text, tool, server) {
    return text.replace(/%[12]/g, place => place === "%1" ? tool : server);
}

function answer(question, said) {
    return { BeonuxTool: { Answer: { serial: question.serial, said: said } } };
}
