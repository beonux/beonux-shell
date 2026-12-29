package screenshot

import (
	"encoding/json"
	"os"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Without a file of colours the tool was light blue, a colour that Beonux does not have.
func TestThePictureToolHasOurColoursWithoutAFile(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	t.Setenv("XDG_CACHE_HOME", t.TempDir())
	require.Nil(t, loadColorsFile())
	style := loadOverlayStyle()
	accent := [3]uint8{style.AccentR, style.AccentG, style.AccentB}
	assert.Contains(t, [][3]uint8{{0xAC, 0xB2, 0xFF}, {0x3E, 0x42, 0x9A}}, accent)

	for _, theme := range []ThemeColors{ourColors.Dark, ourColors.Light} {
		for _, hex := range []string{theme.Background, theme.OnSurface, theme.Primary} {
			_, ok := parseHexColor(hex)
			assert.True(t, ok, hex)
		}
	}
}

func TestAFileOfColoursWins(t *testing.T) {
	cache := t.TempDir()
	t.Setenv("HOME", cache)
	t.Setenv("XDG_CACHE_HOME", cache)
	path := getColorsFilePath()
	require.NoError(t, os.MkdirAll(path[:len(path)-len("/dms-colors.json")], 0o755))
	same := ThemeColors{Background: "#010203", OnSurface: "#040506", Primary: "#070809"}
	data, err := json.Marshal(ColorsFile{Colors: ColorScheme{Dark: same, Light: same}})
	require.NoError(t, err)
	require.NoError(t, os.WriteFile(path, data, 0o644))
	style := loadOverlayStyle()
	assert.Equal(t, uint8(7), style.AccentR)
}
