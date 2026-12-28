.pragma library

// The place in the dock that is kept for a web browser. It is an entry of its own until a browser is there.
const place = "org.beonux.Browser";

// The apps that a mimeapps.list names for web pages, the preferred one first.
function chosen(text) {
    let inDefaults = false;
    for (const line of (text || "").split("\n")) {
        if (line.startsWith("["))
            inDefaults = line.trim() === "[Default Applications]";
        else if (inDefaults && line.startsWith("x-scheme-handler/https="))
            return line.slice(line.indexOf("=") + 1).split(";").map(id => id.trim().replace(/\.desktop$/, "")).filter(id => id);
    }
    return [];
}

// The person's browser: the first of their choices that is installed, then any browser, then none.
function browser(lists, apps) {
    const installed = new Set(apps.map(app => app.id));
    for (const text of lists) {
        const found = chosen(text).find(id => installed.has(id) && id !== place);
        if (found)
            return found;
    }
    const others = apps.filter(app => app.id !== place && Array.from(app.categories || []).includes("WebBrowser"));
    return others.map(app => app.id).sort()[0] ?? "";
}
