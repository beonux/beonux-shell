import assert from "node:assert/strict";
import test from "node:test";
import { loadScript } from "./qml-script.mjs";

const formats = loadScript(new URL("../Common/WallpaperFormats.js", import.meta.url));

test("isVideo reads the file extension only", () => {
    const cases = [["/home/me/Videos/rain.MP4", true], ["file:///home/me/a b/loop.mkv", true], ["/home/me/sea.png", false], ["/home/me/movie.mp4.d/still", false], ["/home/me/noext", false], ["#1e1e2e", false], ["", false]];
    for (const [path, expected] of cases)
        assert.equal(formats.isVideo(path), expected, path);
});

test("only pictures that the image can draw are offered", () => {
    // Without qt6-imageformats, Qt draws these and shows a substitute for the rest.
    assert.deepEqual([...formats.extensions(false)].sort(), ["bmp", "gif", "jpeg", "jpg", "png", "svg"]);
    assert.equal(formats.nameFilters(true).includes("*.webp"), false);
});
