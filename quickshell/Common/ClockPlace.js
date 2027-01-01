.pragma library

// The time zones of the first question: a name that people read, and where the place is.

// The image starts in world time, which nobody has chosen.
const unset = ["", "UTC", "Etc/UTC"];

// The city of the weather until someone chooses one, as in SessionData.
const firstWeather = "London";

// `America/Argentina/Buenos_Aires` as people read it, spelled as in System Settings: "Buenos Aires, Argentina, America".
// The names are those of PlaceNames, for a language that has its own.
function nameOf(zone, names) {
    return zone.replace(/_/g, " ").split("/").reverse().map(part => names?.[part] ?? part).join(", ");
}

// What a search looks through: a person may know the place by the name that the system has.
function searchOf(zone, names) {
    return [...new Set([nameOf(zone, names), nameOf(zone)])].join(" ");
}

// "Paris, Europe" is Paris in a sentence.
function cityOf(zone, names) {
    return nameOf(zone, names).split(",")[0];
}

// Every place in the answer of `timedatectl list-timezones`. The answer also has old names, such as Brazil/Acre, and
// zones that are no place, such as EST. The list of the system, zone.tab, has each place once.
function placesIn(answer, table, names) {
    const known = new Set(table.split("\n").map(row => row.split("\t")[2]));
    return answer.split("\n").map(line => line.trim()).filter(zone => known.has(zone)).sort((a, b) => nameOf(a, names).localeCompare(nameOf(b, names)));
}

// Degrees from `+4852` or `-0740023`: two or three digits, then minutes, then maybe seconds.
function degrees(text, digits) {
    const [whole, minutes, seconds] = [text.slice(1, 1 + digits), text.slice(1 + digits, 3 + digits), text.slice(3 + digits)];
    const size = Number(whole) + Number(minutes) / 60 + Number(seconds || 0) / 3600;
    return (text[0] === "-" ? -size : size).toFixed(4);
}

// "48.8667,2.3333" from a row of the list of the system, zone.tab, or nothing when it names no place.
function pointIn(row) {
    const point = row?.[1]?.match(/^([+-]\d{4}(?:\d{2})?)([+-]\d{5}(?:\d{2})?)$/);
    return point ? `${degrees(point[1], 2)},${degrees(point[2], 3)}` : "";
}

// The place of a zone, or nothing when the list does not know it.
function pointOf(zone, table) {
    return pointIn(table.split("\n").map(row => row.split("\t")).find(row => row[2] === zone));
}

// The city at this place, or nothing. The list of the system knows it, so no service is asked.
function cityAt(latitude, longitude, table) {
    const row = table.split("\n").map(line => line.split("\t")).find(columns => {
        const point = pointIn(columns);
        const [north, east] = point.split(",").map(Number);
        return point && Math.abs(north - latitude) < 0.01 && Math.abs(east - longitude) < 0.01;
    });
    return row ? cityOf(row[2]) : "";
}
