.pragma library
.import "CalendarDays.js" as Days

// SPDX-License-Identifier: MIT OR Apache-2.0
// What comes next, as the card under the clock shows it: from Beonux Calendar and Beonux Clock.

// The first events in the answer to `beonux-calendar list` that are not over, each once, the soonest first.
function nextEvents(answer, now, count) {
    const seen = {};
    return JSON.parse(answer).map(event => {
        const from = Days.moment(event.from);
        const to = Days.moment(event.to);
        const allDay = event.all_day === true;
        return {
            "title": event.title || "",
            "from": from,
            "end": allDay && to ? Days.dayAfter(to, 1) : to,
            "allDay": allDay,
            "key": `${event.id} ${event.from}`
        };
    }).filter(event => {
        const isNew = !seen[event.key];
        seen[event.key] = true;
        return isNew && event.from && event.end && (event.end > now || event.from >= now);
    }).sort((one, other) => one.from - other.from || Number(other.allDay) - Number(one.allDay)).slice(0, count);
}

// How many days after the day of `now` a moment is. What began before is still on today.
function daysUntil(moment, now) {
    const day = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.max(0, Math.round((day(moment) - day(now)) / 86400000));
}

// The cities in the answer to `beonux-clock status --json`. "clock" holds the time there as if it were the time here.
function cities(answer, now, count) {
    return JSON.parse(answer).cities.slice(0, count).map(city => {
        const there = new Date(now.getTime() + city.offset * 1000);
        const clock = new Date(there.getUTCFullYear(), there.getUTCMonth(), there.getUTCDate(), there.getUTCHours(), there.getUTCMinutes());
        const day = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
        return {
            "name": city.city,
            "clock": clock,
            "day": Math.round((day(clock) - day(now)) / 86400000)
        };
    });
}
