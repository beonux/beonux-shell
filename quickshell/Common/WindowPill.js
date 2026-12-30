.pragma library

// What the pill of a window says. The window manager decides when it is seen, where, and what it offers
// now; this only gives each offer its symbol and finds room for the pill.

const symbols = {
    acknowledge: "check", approve: "check_circle", diff: "compare_arrows", yield: "visibility_off",
    terminate: "cancel", width: "width", pin: "push_pin", pop_out: "open_in_new", dismiss: "close",
    spawn_agent: "add", split_column: "view_column", archive: "archive",
    park: "visibility_off", promote: "fullscreen", commit: "check_circle"
};

// A status that waits for a person has words and a symbol, never only a colour.
const statuses = {
    awaiting_approval: { label: "Waits for you", icon: "hourglass_empty", tone: "warning" },
    error: { label: "Failed", icon: "error", tone: "error" }
};

const group = [["park", "Hide all"], ["promote", "Show all"], ["commit", "Accept and close all"]];

function symbol(name) {
    return symbols[name] ?? "bolt";
}

// The rows of the pill for this window: its own offers, then those for all that belong together.
function rows(windows, id) {
    const window = windows.find(w => w.id === id);
    if (!window?.beonux)
        return [];
    const status = statuses[window.beonux.status] ?? null;
    const own = window.beonux.actions.map(a => ({ name: a.action, label: a.label, key: a.keys.split("+").pop(), icon: symbol(a.action), all: false }));
    const found = [{ label: status?.label ?? "", icon: status?.icon ?? "", tone: status?.tone ?? "", offers: own }];
    const count = windows.filter(w => w.beonux?.cluster === window.beonux.cluster).length;
    if (count > 1) {
        const all = group.map(([name, label]) => ({ name, label, key: "", icon: symbol(name), all: true }));
        found.push({ label: `${count} windows`, icon: "layers", tone: "", offers: all });
    }
    return found;
}

function request(offer, id) {
    return { Action: { [offer.all ? "ClusterAction" : "WindowAction"]: { id, action: offer.name } } };
}

// The left edge: over the middle of the window, and never past the edges of the screen.
function left(pill, width, screenWidth, space) {
    const middle = pill.x + pill.width / 2 - width / 2;
    return Math.round(Math.max(space, Math.min(middle, screenWidth - width - space)));
}
