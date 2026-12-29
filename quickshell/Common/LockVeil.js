.pragma library

// Half the golden number. Under it the text of the lock screen keeps 7 to 1, and its large clock 4.5 to 1,
// over any picture: dark ink over a black one, white over a white one (tests/lock-veil.test.mjs).
const ANY_PICTURE = 0.809;
// Only this one is dark all over. The photos beside it have a bright sun, snow or white cloth.
const OUR_PICTURE = "/usr/share/beonux/wallpapers/beonux-dark.png";

// How strongly the lock screen covers the pictures behind it. Ours for the dark mode is dark enough for the
// strength chosen in the settings. Every other one gets at least what any picture needs.
function strength(light, pictures, chosen) {
    const ours = pictures.length > 0 && pictures.every(picture => picture === OUR_PICTURE);
    return !light && ours ? chosen : Math.max(chosen, ANY_PICTURE);
}
