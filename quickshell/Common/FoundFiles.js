.pragma library

// SPDX-License-Identifier: MIT OR Apache-2.0
// What beonux-search answers, as the launcher takes it. The best file comes first.
function read(text, exitCode) {
    const nothing = {
        "files": [],
        "allowed": false,
        "error": true
    };
    if (exitCode !== 0)
        return nothing;
    try {
        const answer = JSON.parse(text);
        const files = answer.results.map((found, place) => ({
                    "path": found.path,
                    "score": answer.results.length - place,
                    "is_dir": false
                }));
        return {
            "files": files,
            "allowed": answer.files_allowed === true,
            "error": false
        };
    } catch (e) {
        return nothing;
    }
}

// The search that asks Beonux AI what found nothing, or nothing to ask. "trigger" is what a question starts with.
function question(mode, query, trigger) {
    const asked = query.trim();
    return trigger && mode === "all" && asked.length > 1 && !asked.startsWith(trigger) ? `${trigger} ${asked}` : "";
}

// Whether a search is a question to Beonux AI: it is in there, or it begins with its sign.
function isQuestion(query, plugin, trigger) {
    return plugin === "beonuxAI" || !!trigger && query.trim().startsWith(trigger);
}

// Whether a search is the text of a QR code, which can hold the password of a network.
function isCodeText(query, plugin, trigger) {
    return plugin === "dms_qr_generator" || !!trigger && query.trim().startsWith(`${trigger} `);
}

// Whether an empty search should offer to look in files too. A word of one letter is not looked for.
function offers(mode, query, available, allowed) {
    return available && !allowed && (mode === "all" || mode === "files") && query.trim().length > 1;
}
