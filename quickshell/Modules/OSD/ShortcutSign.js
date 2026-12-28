.pragma library

// The same shortcut again within this time shows nothing new, in milliseconds.
const AGAIN = 2000;

// What Super and a letter does in most apps, as Control and that letter.
const IN_APPS = {
    "A": "Select all",
    "C": "Copy",
    "F": "Find",
    "N": "New",
    "O": "Open",
    "P": "Print",
    "S": "Save",
    "V": "Paste",
    "W": "Close",
    "X": "Cut",
    "Z": "Undo"
};

// Whether this one is to be shown, after `before` ({keys, at}) at the time `now`.
function isNew(before, keys, now) {
    return !before || before.keys !== keys || now - before.at >= AGAIN;
}

// What it does, in English, and the number for its %1; no text when nobody has
// said what it does.
function words(keys, title) {
    const letter = /^Super\+([A-Z])$/.exec(keys);
    const text = title || (letter ? IN_APPS[letter[1]] ?? "" : "");
    const number = / (\d)$/.exec(text)?.[1] ?? "";
    return {
        "text": number ? text.replace(/\d$/, "%1") : text,
        "number": number
    };
}

// How wide the keys are side by side with this gap, and the words after them.
function width(caps, gap, words) {
    return caps.reduce((sum, cap) => sum + cap, Math.max(0, caps.length - 1) * gap) + words;
}
