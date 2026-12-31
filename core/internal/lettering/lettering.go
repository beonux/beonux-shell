// Package lettering draws text into a picture with the font of Beonux.
package lettering

import (
	"image"
	"math"
	"os"
	"sync"

	"golang.org/x/image/font"
	"golang.org/x/image/font/opentype"
	"golang.org/x/image/math/fixed"
)

// Where the package beonux-fonts puts it.
const file = "/usr/share/fonts/beonux-sans/beonux-sans.ttf"

// The height of the text at scale 1.
const size = 13

// Lettering draws text at one size.
type Lettering struct{ face font.Face }

var (
	known      = map[int]*Lettering{}
	lock       sync.Mutex
	parsedFont = sync.OnceValue(func() *opentype.Font { return readFont(file) })
)

func readFont(path string) *opentype.Font {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil
	}
	parsed, err := opentype.Parse(data)
	if err != nil {
		return nil
	}
	return parsed
}

// For gives the font at a scale, or nil when this computer does not have it.
func For(scale int) *Lettering {
	lock.Lock()
	defer lock.Unlock()
	if before, ok := known[scale]; ok {
		return before
	}
	known[scale] = newLettering(parsedFont(), scale)
	return known[scale]
}

func newLettering(parsed *opentype.Font, scale int) *Lettering {
	var made *Lettering
	if parsed != nil {
		how := &opentype.FaceOptions{Size: float64(size * scale), DPI: 72, Hinting: font.HintingNone}
		if face, err := opentype.NewFace(parsed, how); err == nil {
			made = &Lettering{face}
		}
	}
	return made
}

// Width is the room that a text needs.
func (l *Lettering) Width(text string) int {
	return font.MeasureString(l.face, text).Ceil()
}

// Draw blends a text into a picture of four bytes a pixel, in the middle of a line that starts at (x, y). The colour
// has the order of the bytes.
func (l *Lettering) Draw(data []byte, stride, width, height, x, y, line int, text string, colour [3]uint8) {
	capital, _, _ := l.face.GlyphBounds('H')
	base := y + (line+(-capital.Min.Y).Round())/2
	dot := fixed.P(x, base)
	last := rune(-1)
	for _, ch := range text {
		if last >= 0 {
			dot.X += l.face.Kern(last, ch)
		}
		area, mask, from, advance, ok := l.face.Glyph(dot, ch)
		if ok {
			blend(data, stride, area.Intersect(image.Rect(0, 0, width, height)), mask, from.Sub(area.Min), colour)
		}
		dot.X += advance
		last = ch
	}
}

// blend puts a colour where the mask is, as much as the mask says.
func blend(data []byte, stride int, area image.Rectangle, mask image.Image, shift image.Point, colour [3]uint8) {
	for y := area.Min.Y; y < area.Max.Y; y++ {
		for x := area.Min.X; x < area.Max.X; x++ {
			_, _, _, cover := mask.At(x+shift.X, y+shift.Y).RGBA()
			off := y*stride + x*4
			if cover == 0 || off+3 >= len(data) {
				continue
			}
			share := float64(cover) / 0xffff
			for i, part := range colour {
				data[off+i] = uint8(math.Round(float64(data[off+i])*(1-share) + float64(part)*share))
			}
			data[off+3] = 255
		}
	}
}
