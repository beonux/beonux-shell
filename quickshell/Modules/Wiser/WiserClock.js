.pragma library

// The angles of the clock of The Wiser One, in degrees from twelve.

// The two long bars of the x in the wordmark of Beonux. The hands begin as this x.
const x = {
    hour: 317.3,
    minute: 42.7
};

function hourAngle(date) {
    return (date.getHours() % 12 + date.getMinutes() / 60 + date.getSeconds() / 3600) * 30;
}

function minuteAngle(date) {
    return (date.getMinutes() + date.getSeconds() / 60) * 6;
}

function secondAngle(date) {
    return (date.getSeconds() + date.getMilliseconds() / 1000) * 6;
}

// Part of the way from one angle to another, by the shorter side.
function between(from, to, part) {
    const turn = ((to - from) % 360 + 540) % 360 - 180;
    return from + turn * part;
}

// How much of its tail a hand shows. A tail that lies on the other hand would make that one look bent.
function tail(hand, other) {
    const apart = Math.abs(between(hand + 180, other, 1) - hand - 180);
    return apart < 45 ? 0 : Math.min(1, 0.4 + 0.6 * (apart - 45) / 17);
}

// How far round the minute hand still goes until the end: a whole round at most.
function arc(milliseconds) {
    return Math.max(0, Math.min(360, milliseconds / 10000));
}
