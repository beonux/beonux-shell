import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../Services/MprisController.qml", import.meta.url), "utf8");
const body = name => source.match(new RegExp(`^    function ${name}\\([^)]*\\)[^{]*\\{\\n[\\s\\S]*?^    \\}`, "m"))[0].replace(/\): \w+ \{/, ") {");

function press(key, { active = null, players = [], last = "" }) {
    const heard = [];
    const player = ({ identity, canPlay = true, canTogglePlaying = true }) => ({
        identity, canPlay, canTogglePlaying,
        play: () => heard.push(`${identity} plays`),
        togglePlaying: () => heard.push(`${identity} toggles`)
    });
    const state = vm.createContext({
        activePlayer: active && player(active),
        availablePlayers: players.map(player),
        SessionData: { lastPlayerIdentity: last }
    });
    for (const name of ["_playerAtRest", "play", "playPause"])
        vm.runInContext(body(name), state);
    state[key]();
    return heard;
}

const music = { identity: "Audio Player" };
const film = { identity: "Video Player" };

test("the play key starts a song again that has played to its end", () => {
    for (const key of ["play", "playPause"])
        assert.deepEqual(press(key, { players: [film, music], last: "Audio Player" }), ["Audio Player plays"], key);
});

test("the play key starts the next best player when the last one is gone or cannot play", () => {
    assert.deepEqual(press("playPause", { players: [film], last: "Audio Player" }), ["Video Player plays"]);
    assert.deepEqual(press("playPause", { players: [{ ...music, canPlay: false }, film], last: "Audio Player" }), ["Video Player plays"]);
});

test("the play key does nothing without a player that can play", () => {
    for (const key of ["play", "playPause"]) {
        assert.deepEqual(press(key, {}), []);
        assert.deepEqual(press(key, { players: [{ ...music, canPlay: false }] }), []);
    }
});

test("the play key goes to the player in the bar before every other", () => {
    assert.deepEqual(press("playPause", { active: film, players: [music, film], last: "Audio Player" }), ["Video Player toggles"]);
    assert.deepEqual(press("playPause", { active: { ...film, canTogglePlaying: false }, players: [music], last: "Audio Player" }), []);
    assert.deepEqual(press("play", { active: film, players: [music, film], last: "Audio Player" }), ["Video Player plays"]);
});
