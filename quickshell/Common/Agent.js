.pragma library

// An agent is a program that works for a person and sees the desktop, and uses it if the person lets it. The window manager decides whether it may;
// this only turns what it says into the question, and into the capsule with the Stop button.

// Whether there is a question that the person has not answered.
function asks(agent) {
    return agent?.state === "asked";
}

// Whether an agent has a yes: it works, or it waits because the person uses the computer.
function there(agent) {
    return agent?.state === "working" || agent?.state === "paused";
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
