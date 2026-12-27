.pragma library

// Half the golden number. Under it the text of the lock screen keeps 7 to 1, and its large clock 4.5 to 1,
// over any picture: dark ink over a black one, white over a white one (tests/lock-veil.test.mjs).
const ANY_PICTURE = 0.809;
const OUR_PICTURES = "/usr/share/beonux/wallpapers/";

// How strongly the lock screen covers the pictures behind it. Ours for the dark mode is dark enough for the
// strength chosen in the settings. Every other one gets at least what any picture needs.
function strength(light, pictures, chosen) {
    const ours = pictures.length > 0 && pictures.every(picture => picture.startsWith(OUR_PICTURES));
    return !light && ours ? chosen : Math.max(chosen, ANY_PICTURE);
}
