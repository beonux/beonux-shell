.pragma library

// The apps by name, and by id when two share one. The list comes in another order at each start.
function byName(apps) {
    const key = app => [(app.name || "").toLowerCase(), app.id || ""];
    const before = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    return Array.from(apps).sort((a, b) => before(key(a)[0], key(b)[0]) || before(key(a)[1], key(b)[1]));
}
