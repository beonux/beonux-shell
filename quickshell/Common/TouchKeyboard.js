.pragma library

// The keyboard on the screen. What its keys say is asked of the window manager, so it is the person's own
// layout. This only puts the keys where they are on a real keyboard, and says what a touch asks for.

const wide = 15;
const back = 14, tab = 15, enter = 28, space = 57, escape = 1, up = 103, left = 105, right = 106, down = 108;

// Keys that say nothing in any layout: their place, a word or a symbol, and how wide they are.
function named(name, code, share, icon) {
    return { name, code, share, icon: icon || "", says: null };
}

function signs(says, from, to) {
    const row = [];
    for (let code = from; code <= to; code++) {
        if (says[code])
            row.push({ name: "", code, share: 1, icon: "", says: says[code].says, waits: says[code].waits || [] });
    }
    return row;
}

// Room without a key, so that the letters stay where they are.
function room(share) {
    return Object.assign(named("", 0, share), { gone: true });
}

// The five rows, from what the window manager told. The next layout has a key only when there is one. For one
// field, as a password, there are no keys for moving about.
function rows(told, field) {
    const says = {};
    for (const key of told.keys)
        says[key.code] = key;
    const other = told.layouts > 1 ? [named("Next layout", 0, 1.25, "language")] : [];
    const wideSpace = 8 - (other.length ? 1.25 : 0);
    return [
        [...signs(says, 41, 41), ...signs(says, 2, 13), named("Backspace", back, 2, "backspace")],
        [field ? room(1.5) : named("Tab", tab, 1.5), ...signs(says, 16, 27), named("Enter", enter, 1.5, "keyboard_return")],
        [field ? room(1.5) : named("Esc", escape, 1.5), ...signs(says, 30, 40), ...signs(says, 43, 43), named("AltGr", 0, 1.5)],
        [named("Shift", 0, 2), ...signs(says, 86, 86), ...signs(says, 44, 53), named("Shift", 0, 2)],
        field ? [named("Hide keyboard", 0, 1.5, "keyboard_hide"), room(1.5), ...other, named("Space", space, wideSpace), room(4)]
            : [named("Hide keyboard", 0, 1.5, "keyboard_hide"), named("Ctrl", 0, 1.5), ...other, named("Space", space, wideSpace),
            named("Left", left, 1, "arrow_back"), named("Up", up, 1, "arrow_upward"),
            named("Down", down, 1, "arrow_downward"), named("Right", right, 1, "arrow_forward")]
    ];
}

const nothing = { shift: 0, third: false, ctrl: false };

// Shift is for one key, for all after a second touch, and gone after a third.
function hold(held, name) {
    switch (name) {
    case "Shift":
        return Object.assign({}, held, { shift: (held.shift + 1) % 3 });
    case "AltGr":
        return Object.assign({}, held, { third: !held.third });
    case "Ctrl":
        return Object.assign({}, held, { ctrl: !held.ctrl });
    }
    return null;
}

function isHeld(held, name) {
    return name === "Shift" ? held.shift > 0 : name === "AltGr" ? held.third : name === "Ctrl" && held.ctrl;
}

function level(held) {
    return (held.shift > 0 ? 1 : 0) + (held.third ? 2 : 0);
}

function says(key, held) {
    return key.says ? key.says[level(held)] || "" : key.name;
}

// What to ask for when this key is touched; null when it says nothing now.
function request(key, held) {
    if (key.says && !says(key, held))
        return null;
    return { Action: { TypeKey: { code: key.code, level: level(held), ctrl: held.ctrl } } };
}

const marks = { "`": "\u0300", "´": "\u0301", "^": "\u0302", "~": "\u0303", "¯": "\u0304", "˘": "\u0306", "˙": "\u0307",
    "¨": "\u0308", "˚": "\u030a", "˝": "\u030b", "ˇ": "\u030c", "¸": "\u0327", "˛": "\u0328" };

// The letter with the accent that waited for it, or both one after the other when there is no such letter.
function joined(accent, sign) {
    const letter = (sign + (marks[accent] || "")).normalize("NFC");
    return !accent || letter.length === 1 ? letter : accent + sign;
}

// The same as `write` for a key with a sign on it.
function writeSign(key, held, waiting) {
    const sign = key.says ? says(key, held) : "";
    if (sign && !waiting && key.waits[level(held)])
        return { text: "", asks: "", waiting: sign };
    return { text: sign ? joined(waiting, sign) : "", asks: "", waiting: sign ? "" : waiting };
}

// What a key does in a field that has no real keyboard: the text it writes, what it asks for, and the accent
// that waits for the next letter.
function write(key, held, waiting) {
    if (key.code === back)
        return { text: "", asks: waiting ? "" : "backspace", waiting: "" };
    if (key.code === enter)
        return { text: waiting, asks: "accept", waiting: "" };
    if (key.code === space)
        return { text: waiting || " ", asks: "", waiting: "" };
    return writeSign(key, held, waiting);
}

// What is still held after a key was typed.
function after(held) {
    return { shift: held.shift === 2 ? 2 : 0, third: false, ctrl: false };
}

// These go on while the finger stays, as on any keyboard.
function repeats(key) {
    return [back, left, up, right, down].includes(key.code);
}

const gap = 6;

// The whole keyboard, five rows of keys.
function full(width) {
    return 5 * (height(width) + gap) + gap;
}

// A key is as wide as the screen lets it be, and lower by the golden ratio, but a finger always finds it.
function height(width) {
    return Math.max(44, Math.min(55, Math.round(width / wide / 1.618)));
}
