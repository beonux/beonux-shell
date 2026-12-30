.pragma library

// What a tray icon calls itself, on one line. Its texts come from another program and may hold HTML.
function plain(text) {
    return String(text || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").split("\n").map(line => line.trim()).filter(line => line !== "").join(", ");
}

function describe(item) {
    if (!item)
        return "";
    const name = plain(item.tooltipTitle) || plain(item.title) || plain(item.id);
    const more = plain(item.tooltipDescription);
    return more && more !== name ? `${name}: ${more}` : name;
}
