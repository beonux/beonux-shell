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
