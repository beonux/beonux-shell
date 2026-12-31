.pragma library

// SPDX-License-Identifier: MIT OR Apache-2.0
// What Beonux Calendar says about its events, as the card under the clock wants them: a list for each day.

// "2026-12-30" or "2026-12-30T09:05", in the time of this computer.
function moment(text) {
    const parts = String(text).match(/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?$/);
    return parts ? new Date(Number(parts[1]), parts[2] - 1, Number(parts[3]), Number(parts[4] || 0), Number(parts[5] || 0)) : null;
}

function keyOf(day) {
    const two = number => String(number).padStart(2, "0");
    return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}

function dayAfter(day, count) {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + count);
}

// One entry of the card. It starts and ends within its day.
function onDay(event, day, from, to) {
    const next = dayAfter(day, 1);
    return {
        "id": `${event.id} ${event.from}`,
        "title": event.title || "",
        "start": from > day ? from : day,
        "end": to < next ? to : new Date(next - 1),
        "location": event.place || "",
        "description": event.notes || "",
        "url": (`${event.place} ${event.notes}`.match(/https?:\/\/\S+/) || [""])[0],
        "calendar": "",
        "color": "",
        "allDay": event.all_day === true,
        "isMultiDay": keyOf(from) !== keyOf(to),
        "readOnly": true
    };
}

// The last moment of an event. What ends at midnight is over on that day.
function overAt(event, from, to) {
    return event.all_day || to - from === 0 ? to : new Date(to - 1);
}

// Every day with its events, in the answer to `beonux-calendar list FIRST LAST`. Days outside of these are left out.
function byDate(answer, first, last) {
    const days = {};
    for (const event of JSON.parse(answer)) {
        const from = moment(event.from);
        const to = moment(event.to);
        if (!from || !to || to < from)
            continue;
        const over = overAt(event, from, to);
        let day = dayAfter(from > first ? from : first, 0);
        for (; day <= over && day <= last; day = dayAfter(day, 1)) {
            const key = keyOf(day);
            days[key] = (days[key] || []).concat(onDay(event, day, from, to));
        }
    }
    return days;
}
