.pragma library

const appId = "com.google.Chrome";

// Exit code of the script when Flathub cannot be reached.
const offline = 20;

// Exit code when the disk has less room than Chrome needs: 1.9 GB with its runtime, and some to spare.
const full = 21;
const roomKb = 2500000;

// Chrome comes from Flathub into the home of the person who asked for it, so no password is needed.
const script = `flatpak info ${appId} >/dev/null 2>&1 && exit 0
[ "$(df -Pk "$HOME" | awk 'NR == 2 { print $4 }')" -ge ${roomKb} ] || exit ${full}
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo || exit ${offline}
flatpak remote-info --user flathub ${appId} >/dev/null || exit ${offline}
exec flatpak install --user -y --noninteractive flathub ${appId}`;

function stateAfter(exitCode) {
    return exitCode === 0 ? "ready" : exitCode === offline ? "offline" : exitCode === full ? "full" : "failed";
}
