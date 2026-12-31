.pragma library

// The quote of the day. wiserone.com counts the same way, so both show the same one on the same day.

// 1 January 1970, counted in days since the first of January of the year 1.
const epochDay = 719163;

// The days are those of world time, as on the website.
function dayNumber(date) {
    return epochDay + Math.floor(date.getTime() / 86400000);
}

// The quotes of the file. One that Beonux leaves out is null there: its place counts, so the days after it stay the same.
function read(text) {
    try {
        const quotes = JSON.parse(text);
        return Array.isArray(quotes) ? quotes : [];
    } catch (error) {
        return [];
    }
}

// The words for this day in this language, or nothing without a quote. A place that is left out gives the next quote.
function ofDay(quotes, date, language) {
    const day = dayNumber(date);
    for (let step = 0; step < quotes.length; step++) {
        const quote = quotes[(day + step) % quotes.length];
        if (quote)
            return quote[language] || quote.en;
    }
    return "";
}
