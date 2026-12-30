package lettering

import (
	"os"
	"path/filepath"
	"testing"

	"golang.org/x/image/font/gofont/goregular"
)

func written(t *testing.T, data []byte) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "font.ttf")
	if err := os.WriteFile(path, data, 0o600); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestAFontThatCannotBeReadIsNone(t *testing.T) {
	for _, path := range []string{filepath.Join(t.TempDir(), "missing"), written(t, []byte("no font"))} {
		if newLettering(readFont(path), 1) != nil {
			t.Errorf("%s gave a font", path)
		}
	}
	if first, second := For(1), For(1); first != second {
		t.Error("the font was read twice")
	}
}

// The text keeps to its line and width at every scale, and its edges are smooth: that is what the letters of dots lacked.
func TestTextIsSmoothAndStaysInItsRoom(t *testing.T) {
	const w, h, x = 400, 60, 10
	parsed := readFont(written(t, goregular.TTF))
	for _, scale := range []int{1, 2, 3} {
		l := newLettering(parsed, scale)
		data := make([]byte, w*h*4)
		text := "Échap"
		l.Draw(data, w*4, w, h, x, 5, 12*scale, text, [3]uint8{10, 200, 250})
		full, soft := 0, 0
		for at := 0; at < len(data); at += 4 {
			if data[at+1] == 0 {
				continue
			}
			if px := at / 4 % w; px < x-1 || px > x+l.Width(text) {
				t.Fatalf("scale %d: a point at %d is outside", scale, px)
			}
			if data[at+1] == 200 && data[at] == 10 && data[at+2] == 250 {
				full++
			} else {
				soft++
			}
		}
		if full == 0 || soft == 0 {
			t.Errorf("scale %d: %d full points and %d soft ones", scale, full, soft)
		}
	}
	if l := newLettering(parsed, 1); l.Width("iiii") >= l.Width("MMMM") {
		t.Error("every letter has the same width")
	}
}

func TestTextOutsideThePictureIsCut(t *testing.T) {
	l := newLettering(readFont(written(t, goregular.TTF)), 2)
	data := make([]byte, 20*10*4)
	for _, at := range [][2]int{{-15, -8}, {15, 5}, {500, 500}} {
		l.Draw(data, 20*4, 20, 10, at[0], at[1], 24, "Wide text", [3]uint8{255, 255, 255})
	}
}
