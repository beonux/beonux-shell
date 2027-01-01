.pragma library

function numberOrNull(v) {
    return (v === null || v === undefined || Number.isNaN(v)) ? null : v;
}

// Value behind a sort/column key; null when the field is absent.
function rawValue(key, row) {
    switch (key) {
    case "cpu": return numberOrNull(row.cpu);
    case "memory": return numberOrNull(row.memoryKB);
    case "gpu": return numberOrNull(row.gpu);
    case "vram": return numberOrNull(row.vramKB);
    case "diskRead": return numberOrNull(row.diskRead);
    case "diskWrite": return numberOrNull(row.diskWrite);
    case "disk": {
        const r = numberOrNull(row.diskRead), w = numberOrNull(row.diskWrite);
        return (r === null && w === null) ? null : (r ?? 0) + (w ?? 0);
    }
    case "net": {
        const rx = numberOrNull(row.netRx), tx = numberOrNull(row.netTx);
        return (rx === null && tx === null) ? null : (rx ?? 0) + (tx ?? 0);
    }
    case "gpuVideo": return numberOrNull(row.gpuVideo);
    case "netRx": return numberOrNull(row.netRx);
    case "netTx": return numberOrNull(row.netTx);
    case "status": return row.status ? row.status : null;
    case "threads": return numberOrNull(row.threads);
    case "nice": return numberOrNull(row.nice);
    case "cpuTime": return numberOrNull(row.pticks);
    case "pid": return numberOrNull(row.pid);
    case "name": return (row.appName || row.command || "").toLowerCase();
    case "user": return row.username ? row.username : null;
    }
    return null;
}

// A thread of the kernel: PID 2 and its children. Nobody can end or pause one.
function isKernelThread(row) {
    return row?.pid === 2 || row?.ppid === 2;
}

// Absent values sort last in both directions; ties fall back to PID ascending.
function compare(key, ascending) {
    return (a, b) => {
        const x = rawValue(key, a), y = rawValue(key, b);
        if ((x === null) !== (y === null))
            return x === null ? 1 : -1;
        let c = 0;
        if (x !== null)
            c = typeof x === "string" ? x.localeCompare(y) : x - y;
        if (c !== 0)
            return ascending ? c : -c;
        return (a.pid ?? 0) - (b.pid ?? 0);
    };
}
