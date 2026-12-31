import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const DailyQuote = loadScript(new URL("../Common/DailyQuote.js", import.meta.url));
const text = readFileSync(new URL("../assets/quotes.json", import.meta.url), "utf8");
const quotes = DailyQuote.read(text);
const day = (year, month, date, hour = 12) => new Date(Date.UTC(year, month - 1, date, hour));

test("a day has the quote that wiserone.com shows on it", () => {
    // Read from the website on 31 December 2026, which writes the apostrophe straight.
    assert.equal(DailyQuote.ofDay(quotes, day(2026, 12, 31), "en"), "Telling people who tried hard that it isn’t good enough is the worst part of the job. You do it anyway.");
    assert.equal(DailyQuote.dayNumber(day(1970, 1, 1)), 719163);
});

test("the quote changes at midnight of world time and not before", () => {
    const at = (date, hour) => DailyQuote.ofDay(quotes, day(2026, 12, date, hour), "en");
    assert.equal(at(30, 0), at(30, 23));
    assert.notEqual(at(30, 23), at(31, 0));
});

test("a place that is left out gives the next quote and moves no other day", () => {
    const some = [{ "en": "a" }, null, null, { "en": "d" }];
    const first = Math.ceil(719163 / 4) * 4 - 719163;
    const shown = [0, 1, 2, 3, 4].map(step => DailyQuote.ofDay(some, new Date((first + step) * 86400000), "en"));
    assert.deepEqual(shown, ["a", "d", "d", "d", "a"]);
});

test("a language without its own words reads the English ones", () => {
    assert.equal(DailyQuote.ofDay([{ "en": "Yes", "fr": "Oui" }], day(2027, 1, 1), "fr"), "Oui");
    assert.equal(DailyQuote.ofDay([{ "en": "Yes", "fr": "Oui" }], day(2027, 1, 1), "de"), "Yes");
});

test("a file that is broken or empty shows no quote and stops nothing", () => {
    for (const broken of ["", "{", "{}", "[]", "[null]"])
        assert.equal(DailyQuote.ofDay(DailyQuote.read(broken), day(2027, 1, 1), "en"), "");
});

test("no quote speaks of death and each has both languages", () => {
    assert.equal(quotes.length, 228);
    const kept = quotes.filter(quote => quote);
    assert.equal(kept.length, 219);
    const death = /\b(die[sd]?|dying|dead|death|kill\w*|grave|funeral|bur(y|ied)|mourir|meur\w*|mort\w*|tuer|tombe|enterr\w*)\b/i;
    for (const quote of kept) {
        assert.ok(quote.en && quote.fr, quote.en);
        assert.doesNotMatch(quote.en, death);
        assert.doesNotMatch(quote.fr, death);
        assert.ok(quote.en.length <= 150 && quote.fr.length <= 150, quote.en);
    }
});

test("a French sign never stands alone at the start of a line", () => {
    for (const quote of quotes.filter(quote => quote)) {
        assert.doesNotMatch(quote.fr, /[^\u00a0][:;?!»]|«[^\u00a0]|\u202f/, quote.fr);
    }
});
