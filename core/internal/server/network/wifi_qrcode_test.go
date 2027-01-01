package network

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// standIn puts a program named qrc in front of the real one.
func standIn(t *testing.T, script string) {
	t.Helper()
	dir := t.TempDir()
	require.NoError(t, os.WriteFile(filepath.Join(dir, "qrc"), []byte("#!/bin/sh\ncat >/dev/null\n"+script+"\n"), 0o755))
	t.Setenv("PATH", dir+string(os.PathListSeparator)+os.Getenv("PATH"))
}

func TestTextQRCodeIsPrivate(t *testing.T) {
	runtime := t.TempDir()
	t.Setenv("XDG_RUNTIME_DIR", runtime)
	standIn(t, "printf picture")

	path, err := generateTextQRCode("WIFI:T:WPA;S:home;P:secret;;")
	require.NoError(t, err)

	dir := filepath.Join(runtime, "dms", "qrcode")
	assert.Equal(t, dir, filepath.Dir(path))
	info, err := os.Stat(path)
	require.NoError(t, err)
	assert.Equal(t, os.FileMode(0o600), info.Mode().Perm())
	assert.True(t, isValidQRCodePath(path))
	info, err = os.Stat(dir)
	require.NoError(t, err)
	assert.Equal(t, os.FileMode(0o700), info.Mode().Perm())
}

func TestTheNameOfAPictureSaysNothingAboutItsText(t *testing.T) {
	t.Setenv("XDG_RUNTIME_DIR", t.TempDir())
	assert.NotEqual(t, newQRCodePath(), newQRCodePath())
}

func TestARefusedTextLeavesNoPicture(t *testing.T) {
	runtime := t.TempDir()
	t.Setenv("XDG_RUNTIME_DIR", runtime)
	standIn(t, `echo "qrc: data too long" >&2; exit 1`)

	_, err := generateTextQRCode("too long")
	assert.ErrorContains(t, err, "data too long")
	_, err = os.Stat(filepath.Join(runtime, "dms", "qrcode"))
	assert.ErrorIs(t, err, os.ErrNotExist)
}

func TestAPictureThatCannotGetItsNameIsRemoved(t *testing.T) {
	runtime := t.TempDir()
	t.Setenv("XDG_RUNTIME_DIR", runtime)
	standIn(t, "printf picture")
	path := newQRCodePath()
	require.NoError(t, os.MkdirAll(filepath.Join(path, "a folder in its place"), 0o700))

	assert.Error(t, saveQRCodePNG("x", path))
	_, err := os.Stat(path + ".tmp")
	assert.ErrorIs(t, err, os.ErrNotExist)
}

func TestOnlyQRCodePathsInTheRuntimeFolderAreValid(t *testing.T) {
	runtime := t.TempDir()
	t.Setenv("XDG_RUNTIME_DIR", runtime)

	assert.True(t, isValidQRCodePath(newQRCodePath()))
	for _, path := range []string{
		"/tmp/dank-wifi-qrcode-home-themed.png",
		filepath.Join(runtime, "dms", "qrcode", "..", "settings.png"),
		filepath.Join(runtime, "dms", "qrcode", "sub", "x.png"),
		filepath.Join(runtime, "dms", "qrcode", "x.txt"),
	} {
		assert.False(t, isValidQRCodePath(path), path)
	}
}
