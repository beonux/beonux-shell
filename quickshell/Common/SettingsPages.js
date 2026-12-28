.pragma library

// Which page of System Settings answers for a place in the shell. The names on the left are those the shell
// has always used, so its code and people's own shortcuts keep working. An exact name wins over a beginning.
var exact = {
    "updater_changelog": "general",
    "theme_cursor": "accessibility",
    "wallpaper_cycling": "wallpaper",
    "wallpaper_folders": "wallpaper",
    "wallpaper_folder": "wallpaper",
    "personalization": "wallpaper",
    "surface_shadows": "appearance",
    "motion": "accessibility",
    "interface": "appearance",
    "sound_media": "sound",
    "media_player": "sound",
    "display_gamma": "displays",
    "display_config": "displays",
    "global_shortcuts": "keyboard",
    "keybinds": "keyboard",
    "input": "keyboard",
    "mouse_touchpad": "mouse",
    "power_sleep": "power",
    "network_wifi": "wifi",
    "network_wifi_connect": "wifi",
    "network_hotspot": "wifi",
    "user_accounts": "users",
    "user_create": "users",
    "security_accounts": "users",
    "security": "privacy",
    "lock_screen": "lock",
    "greeter": "lock",
    "greeter_auth": "lock",
    "window_rules": "windows",
    "screen_time": "screen-time",
    "screen-time": "screen-time",
    "break_reminders": "screen-time",
    "weather": "bar",
    "date_time": "bar",
    "workspaces": "windows",
    "bar_widget": "bar",
    "screenshot": "privacy",
    "clipboard": "privacy"
};

var beginnings = [["plugin", "plugins"], ["wallpaper", "wallpaper"], ["theme", "appearance"], ["appearance", "appearance"], ["dankbar", "bar"], ["dank", "bar"], ["bar", "bar"], ["dock", "dock"], ["desktop", "dock"], ["launcher", "launcher"], ["notification", "notifications"], ["wellbeing", "screen-time"], ["audio", "sound"], ["sound", "sound"], ["display", "displays"], ["keyboard", "keyboard"], ["power", "power"], ["battery", "power"], ["bluetooth", "bluetooth"], ["wifi", "wifi"], ["network", "network"], ["user", "users"], ["accessibility", "accessibility"], ["compositor", "windows"], ["printer", "printers"], ["privacy", "privacy"], ["focus", "focus"], ["mouse", "mouse"], ["windows", "windows"], ["lock", "lock"], ["ai", "ai"]];

// The page for a name. Anything else is on the General page.
function pageFor(name) {
    name = String(name || "").toLowerCase();
    if (Object.prototype.hasOwnProperty.call(exact, name))
        return exact[name];
    const found = beginnings.find(([start]) => name.startsWith(start));
    return found ? found[1] : "general";
}

// The page and the setting of "network:DNS server". A page alone has no setting.
function placeOf(found) {
    const at = found.indexOf(":");
    return at < 0 ? [pageFor(found)] : [pageFor(found.slice(0, at)), found.slice(at + 1)].filter(word => word);
}

// "reseau" finds "réseau": a mark is taken off its letter.
// The engine of Qt has no \p{L} in patterns, so what separates words is listed.
function words(text) {
    return String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[\s.,;:!?&()\/"'“”‘’-]+/).filter(word => word);
}

function weight(item, word) {
    const begins = text => words(text).some(other => other.startsWith(word));
    return begins(item.title) ? 3 : begins(item.words) ? 2 : begins(item.about) ? 1 : 0;
}

// What fits every word that was typed, the best first. Of two that fit as well, the shorter title says more of it. `all` is the list System Settings prints.
function search(all, query) {
    const typed = words(query);
    if (!typed.length)
        return [];
    const scored = all.map(item => {
        const each = typed.map(word => weight(item, word));
        return { item: item, score: each.includes(0) ? 0 : each.reduce((sum, n) => sum + n, 0) };
    });
    return scored.filter(one => one.score > 0).sort((a, b) => b.score - a.score || words(a.item.title).length - words(b.item.title).length).map(one => one.item);
}
