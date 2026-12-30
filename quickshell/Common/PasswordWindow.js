.pragma library

// The program that wants to run as administrator, from the usual sentence of polkit. polkit has
// no French. Any other sentence names something else, and nothing of it may be lost.
function programToRun(message) {
    const usual = /^Authentication is needed to run `(.+)' as the super user$/.exec(message || "");
    return usual ? usual[1] : "";
}

// Whose password is wanted: the person's name, else the name of the account.
function accountName(identity) {
    if (!identity || identity.isGroup)
        return "";
    // The system keeps a room and a phone number behind the name, after commas.
    const full = (identity.displayName || "").split(",")[0].trim();
    // The label of the field has one line and does not end in dots.
    return full !== "" && full.length <= 24 ? full : identity.string || "";
}
