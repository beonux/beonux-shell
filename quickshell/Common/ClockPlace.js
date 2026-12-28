.pragma library

// The time zones of the first question: a name that people read, and where the place is.

// The image starts in world time, which nobody has chosen.
const unset = ["", "UTC", "Etc/UTC"];

// The city of the weather until someone chooses one, as in SessionData.
const firstWeather = "London";

// `America/Argentina/Buenos_Aires` as people read it, spelled as in System Settings: "Buenos Aires, Argentina, America".
function nameOf(zone) {
    return zone.replace(/_/g, " ").split("/").reverse().join(", ");
}

// "Paris, Europe" is Paris in a sentence.
function cityOf(zone) {
    return nameOf(zone).split(",")[0];
}

// Every place in the answer of `timedatectl list-timezones`. A zone without a region, such as EST, is no place.
function placesIn(answer) {
    return answer.split("\n").map(line => line.trim()).filter(zone => zone.includes("/") && !zone.startsWith("Etc/")).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

// Degrees from `+4852` or `-0740023`: two or three digits, then minutes, then maybe seconds.
function degrees(text, digits) {
    const [whole, minutes, seconds] = [text.slice(1, 1 + digits), text.slice(1 + digits, 3 + digits), text.slice(3 + digits)];
    const size = Number(whole) + Number(minutes) / 60 + Number(seconds || 0) / 3600;
    return (text[0] === "-" ? -size : size).toFixed(4);
}

// "48.8667,2.3333" from the list of the system, zone.tab, or nothing when it does not know the zone.
function pointOf(zone, table) {
    const line = table.split("\n").map(row => row.split("\t")).find(row => row[2] === zone);
    const point = line?.[1].match(/^([+-]\d{4}(?:\d{2})?)([+-]\d{5}(?:\d{2})?)$/);
    return point ? `${degrees(point[1], 2)},${degrees(point[2], 3)}` : "";
}
