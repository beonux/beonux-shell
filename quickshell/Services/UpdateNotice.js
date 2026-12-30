.pragma library

// What the notice says when updates are ready. Beonux itself comes first, with its version.
function words(updates) {
    const own = updates.find(update => update.backend === "beonux");
    if (own)
        return { key: "beonux", value: own.toVersion };
    return { key: updates.length === 1 ? "one" : "many", value: updates.length };
}
