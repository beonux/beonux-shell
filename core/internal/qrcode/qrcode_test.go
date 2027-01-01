package qrcode

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// standIn puts a program named qrc in front of all others. It returns the folder in which it runs.
func standIn(t *testing.T, script string) string {
	t.Helper()
	dir := t.TempDir()
	path := filepath.Join(dir, "qrc")
	require.NoError(t, os.WriteFile(path, []byte("#!/bin/sh\ncd '"+dir+"'\n"+script+"\n"), 0o755))
	t.Setenv("PATH", dir+string(os.PathListSeparator)+os.Getenv("PATH"))
	return dir
}

func read(t *testing.T, dir, name string) string {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(dir, name))
	require.NoError(t, err)
	return string(data)
}

func TestTheTextIsNeverOnTheCommandLine(t *testing.T) {
	dir := standIn(t, `cat >text; printf '%s\n' "$@" >args; printf picture`)
	picture, err := Render("WIFI:T:WPA;S:home;P:secret;;", Options{Format: "png"})
	require.NoError(t, err)
	assert.Equal(t, "picture", string(picture))
	assert.Equal(t, "WIFI:T:WPA;S:home;P:secret;;\n", read(t, dir, "text"))
	assert.Equal(t, "--format=png\n", read(t, dir, "args"))
}

func TestEachOptionReachesTheProgram(t *testing.T) {
	dir := standIn(t, `cat >/dev/null; printf '%s\n' "$@" >args`)
	_, err := Render("x", Options{Format: "png", Level: "h", LeastVersion: 10, Size: 800, Ink: "#1d1d1f", Paper: "none", Shape: "circle", Logo: "-b.png"})
	require.NoError(t, err)
	assert.Equal(t, strings.Fields("--format=png --level=H --least-version=10 --size=800 --ink=#1d1d1f --paper=none --shape=circle --logo=-b.png"),
		strings.Fields(read(t, dir, "args")))
}

func TestARefusalIsToldInTheWordsOfTheProgram(t *testing.T) {
	standIn(t, `cat >/dev/null; echo half; echo "qrc: data too long" >&2; exit 1`)
	picture, err := Render("x", Options{})
	assert.Nil(t, picture)
	assert.EqualError(t, err, "data too long")
}

func TestASilentFailureIsStillAFailure(t *testing.T) {
	standIn(t, "exit 3")
	_, err := Render("x", Options{})
	assert.EqualError(t, err, "qrc: exit status 3")
}

func TestACodeThatTakesTooLongIsGivenUp(t *testing.T) {
	before := patience
	patience = 50 * time.Millisecond
	t.Cleanup(func() { patience = before })
	standIn(t, "exec sleep 5")
	_, err := Render("x", Options{})
	assert.EqualError(t, err, "qrc gave no answer within 50ms")
}

func TestAComputerWithoutTheProgramSaysSo(t *testing.T) {
	t.Setenv("PATH", t.TempDir())
	_, err := Render("x", Options{})
	assert.ErrorContains(t, err, "qrc")
}

func TestSignsOfANetworkNameAreMasked(t *testing.T) {
	assert.Equal(t, `WIFI:T:WPA;S:a\;b\,c\:d\"e\\;P:p\;w;;`, WiFiString("", `a;b,c:d"e\`, "p;w", false))
	assert.Equal(t, "WIFI:T:nopass;S:cafe;H:true;;", WiFiString("nopass", "cafe", "unused", true))
}

// The real program, where it is installed.
func TestTheRealProgramTakesEachOption(t *testing.T) {
	real := os.Getenv("BEONUX_QRC")
	if real == "" {
		t.Skip("BEONUX_QRC names no program")
	}
	t.Setenv("PATH", filepath.Dir(real))
	picture, err := Render("two lines\n", Options{Format: "png", Level: "Q", LeastVersion: 5, Size: 600, Ink: "#1d1d1f", Paper: "none", Shape: "circle"})
	require.NoError(t, err)
	assert.Equal(t, "\x89PNG", string(picture[:4]))
	drawn, err := Render("hello", Options{Format: "terminal"})
	require.NoError(t, err)
	assert.NotEmpty(t, drawn)
	_, err = Render(strings.Repeat("x", 4000), Options{Format: "png"})
	assert.EqualError(t, err, "data too long")
}
