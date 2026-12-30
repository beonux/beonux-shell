.pragma library

function path(schema, key) {
    return "/" + schema.replace(/\./g, "/") + "/" + key;
}

// gsettings reaches whichever backend its own GLib links, not necessarily the
// dconf store GTK apps read, and it exits 0 either way.
function backendIsDconf() {
    return "[ \"${GSETTINGS_BACKEND:-dconf}\" = dconf ]";
}

function commandToRead(schema, key) {
    return "{ { " + backendIsDconf() + " && dconf read " + path(schema, key) + " 2>/dev/null | grep .; } || gsettings get " + schema + " " + key + " 2>/dev/null; } | tr -d \"'\"";
}

function shellQuote(text) {
    return "'" + String(text).replace(/'/g, "'\\''") + "'";
}

// GVariant text form of a string, which both dconf write and gsettings set parse.
function variantString(value) {
    return "'" + String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
}

function setCmd(schema, key, value) {
    return writeCmd(schema, key, shellQuote(variantString(value)));
}

// A number with a fraction. Without the point, dconf would keep a whole number, which no app reads.
function setNumberCmd(schema, key, value) {
    return writeCmd(schema, key, Number(value).toFixed(2));
}

function writeCmd(schema, key, variant) {
    return "{ " + backendIsDconf() + " && dconf write " + path(schema, key) + " " + variant + " 2>/dev/null; } || gsettings set " + schema + " " + key + " " + variant;
}
