.pragma library

// An agent is a program that works for a person and sees the desktop, and uses it if the person lets it. The window manager decides whether it may;
// this only turns what it says into the question, and into the capsule with the Stop button.

// Whether there is a question that the person has not answered.
function asks(agent) {
    return agent?.state === "asked";
}

// The terminal that the question is about: its title. Empty when it is about the whole desktop.
function terminal(agent) {
    return agent?.terminal ?? "";
}

// Whether an agent has a yes: it works, it waits because the person uses the computer, or it asks for a terminal too.
function there(agent) {
    return agent?.state === "working" || agent?.state === "paused" || asks(agent) && terminal(agent) !== "";
}

function waits(agent) {
    return agent?.state === "paused";
}

// Whether it clicks and types too, or asks for that.
function uses(agent) {
    return agent?.use === true;
}

function answer(agent, yes, use) {
    return { BeonuxAgent: { Answer: { serial: agent.serial, yes: yes, use: use === true } } };
}

const stop = { BeonuxAgent: "Stop" };
const goOn = { BeonuxAgent: "Resume" };
