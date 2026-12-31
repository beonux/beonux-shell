.pragma library

const shellIds = ["org.quickshell", "dev.duxlabs.shell", "com.danklinux.dms"];

// Not an app: the windows of the desktop that open, save and print for an app, and those of the shell that
// no app of it has opened, such as the welcome.
function isHelper(toplevel, coreApps) {
    const appId = toplevel?.appId ?? "";
    if (shellIds.includes(appId))
        return !coreApps.some(app => app.name === toplevel.title);
    return appId.startsWith("xdg-desktop-portal");
}

// The app that a window belongs to. Chrome calls its windows google-chrome, and its app com.google.Chrome:
// the entry of the app names both. Not when two apps claim the name.
function ownerId(appId, entries) {
    const id = String(appId || "").toLowerCase();
    const list = Array.from(entries || []);
    if (!id || list.some(entry => String(entry?.id || "").toLowerCase() === id))
        return appId;
    // GTK gives a question the name of the program, not of the app whose window it belongs to.
    for (const nameOf of [entry => entry?.startupClass, programName]) {
        const owners = list.filter(entry => String(nameOf(entry) || "").toLowerCase() === id);
        if (owners.length)
            return owners.length === 1 ? owners[0].id : appId;
    }
    return appId;
}

// Nothing for an app that starts another program with words of its own, as the installer starts Terminal.
function programName(entry) {
    const [program, ...words] = Array.from(entry?.command || []);
    return words.every(word => word.startsWith("%")) ? String(program || "").split("/").pop() : "";
}

function windowIdentity(toplevel, appId, coreApps) {
    const core = shellIds.includes(toplevel.appId)
        ? coreApps.find(app => app.name === toplevel.title) ?? null : null;
    return { appId: core?.builtInPluginId ?? appId, coreAppData: core, isCoreApp: core !== null };
}

function pinnedItem(appId, coreAppData, isRunning, pinId) {
    return {
        uniqueKey: "pinned_" + appId, type: "pinned", appId, toplevel: null,
        isPinned: true, isRunning: isRunning ?? false, isCoreApp: coreAppData !== null,
        coreAppData, isInOverflow: false, folderDropItem: { id: pinId, type: "app" }
    };
}

function folderItem(appId, folder, windows) {
    const allWindows = windows ?? [];
    return {
        uniqueKey: appId, type: "folder", appId, folder,
        isPinned: true, isRunning: allWindows.length > 0, isInOverflow: false,
        allWindows, windowCount: allWindows.length,
        folderDropItem: { id: appId, type: "folder" }
    };
}

// Foldered apps count as pinned: their windows belong to the folder button.
function folderOwners(pins, moddedAppId) {
    const owners = new Map();
    for (const pin of pins) {
        if (!pin || !Array.isArray(pin.apps))
            continue;
        for (const app of pin.apps)
            owners.set(moddedAppId(app), "folder:" + pin.id);
    }
    return owners;
}

function separator(key) {
    return { uniqueKey: key, type: "separator", appId: "__SEPARATOR__", toplevel: null, isPinned: false, isRunning: false };
}

function overflow(items, maxPinned, maxRunning) {
    const pinned = items.filter(item => item.isPinned && item.type !== "launcher");
    const running = items.filter(item => item.isRunning && !item.isPinned);
    const hidden = new Set((maxPinned > 0 ? pinned.slice(maxPinned) : []).concat(maxRunning > 0 ? running.slice(maxRunning) : []).map(item => item.uniqueKey));
    if (!hidden.size)
        return { items: items.map(item => Object.assign({}, item, { isInOverflow: false })), count: 0 };
    const result = [];
    let separated = false;
    for (const item of items) {
        if (item.type === "separator")
            continue;
        if (item.type === "launcher") {
            result.push(item);
            continue;
        }
        if (!item.isPinned && !item.isRunning)
            continue;
        if (!item.isPinned && !separated && result.length) {
            result.push(separator("separator_overflow"));
            separated = true;
        }
        result.push(Object.assign({}, item, { isInOverflow: hidden.has(item.uniqueKey) }));
    }
    const separatorIndex = result.findIndex(item => item.type === "separator");
    result.splice(separatorIndex < 0 ? result.length : separatorIndex, 0, {
        uniqueKey: "overflow_toggle", type: "overflow-toggle", appId: "__OVERFLOW_TOGGLE__",
        toplevel: null, isPinned: false, isRunning: false, overflowCount: hidden.size
    });
    return { items: result, count: hidden.size };
}

function movePin(pins, items, from, to) {
    const source = items[from];
    const target = items[to];
    if (!source?.isPinned || !target?.isPinned || source.type === "launcher")
        return pins;
    const pinned = items.filter(item => item.isPinned && item.type !== "launcher");
    const sourceIndex = pinned.indexOf(source);
    const targetIndex = target.type === "launcher" ? items.slice(0, to).filter(item => item.isPinned && item.type !== "launcher").length : pinned.indexOf(target);
    if (sourceIndex < 0 || sourceIndex >= pins.length || targetIndex < 0 || sourceIndex === targetIndex)
        return pins;
    const result = pins.slice();
    result.splice(Math.min(targetIndex, result.length - 1), 0, result.splice(sourceIndex, 1)[0]);
    return result;
}
