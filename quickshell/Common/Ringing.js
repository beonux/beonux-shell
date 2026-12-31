.pragma library

// SPDX-License-Identifier: MIT OR Apache-2.0
// What rings in Beonux Clock, from the small file that is there while its card is.

// The kind and the time, or null when nothing rings or the file cannot be read. Other parts are left out:
// anybody can read a lock screen, so not even a name that came by mistake gets there.
function read(text) {
    let call = null;
    try {
        call = JSON.parse(text);
    } catch (error) {
        return null;
    }
    const isKnown = call !== null && (call.kind === "alarm" || call.kind === "timer");
    if (!isKnown || typeof call.time !== "string" || call.time === "" || call.time.length > 16)
        return null;
    return {
        "isTimer": call.kind === "timer",
        "time": call.time
    };
}
