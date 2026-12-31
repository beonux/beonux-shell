package screenshot

// The bar at the bottom names keys. A finger and the mouse press its entries too, so that nothing needs a keyboard.

const (
	hudCapture = "capture"
	hudCopy    = "copy"
	hudAdjust  = "adjust"
	hudCursor  = "cursor"
	hudCancel  = "cancel"
	// hudLeft is a press that began on the bar and slid away: it does nothing.
	hudLeft = "left"
)

// hudAt is the entry of the bar at this place of the surface, or "".
func (r *RegionSelector) hudAt(x, y float64) string {
	os := r.activeSurface
	if os == nil || os.output == nil || os.screenBuf == nil || os.logicalW == 0 || os.logicalH == 0 {
		return ""
	}
	scale := r.hudScale(os.output.effectiveScale())
	if scale <= 0 || r.selection.dragging {
		return ""
	}
	bx := int(x * float64(os.screenBuf.Width) / float64(os.logicalW))
	by := int(y * float64(os.screenBuf.Height) / float64(os.logicalH))
	// Down to the edge of the screen, for a finger that is not exact.
	left, top, width, height := r.hudDimensions(os.screenBuf.Width, os.screenBuf.Height, scale)
	if bx < left || bx >= left+width || by < top || by >= top+height+hudMargin*scale {
		return ""
	}
	// Each entry has half of the space on both of its sides, and the last one what is left.
	end, items := left+hudPadX*scale, r.hudItems()
	last := len(items) - 1
	for _, item := range items[:last] {
		end += item.width(scale) + hudSpace*scale
		if bx < end-hudSpace*scale/2 {
			return item.act
		}
	}
	return items[last].act
}

// hudPress notes a press on the bar. False when it is somewhere else.
func (r *RegionSelector) hudPress(x, y float64) bool {
	r.hudPressed = r.hudAt(x, y)
	return r.hudPressed != ""
}

// hudSlide forgets the entry when the press leaves it. True while the press belongs to the bar.
func (r *RegionSelector) hudSlide(x, y float64) bool {
	if r.hudPressed != "" && r.hudAt(x, y) != r.hudPressed {
		r.hudPressed = hudLeft
	}
	return r.hudPressed != ""
}

// hudRelease does what the entry says, as its key does. False when the press did not begin on the bar.
func (r *RegionSelector) hudRelease() bool {
	act := r.hudPressed
	r.hudPressed = ""
	switch act {
	case "":
		return false
	case hudCapture:
		r.confirmSelection()
	case hudCopy:
		if r.canConfirmSelection() {
			r.ctrlHeld = true
			r.handleKey("c", 1)
			r.ctrlHeld = false
		}
	case hudAdjust:
		state := uint32(1)
		if r.ctrlHeld {
			state = 0
		}
		r.handleKey("Control_L", state)
	case hudCursor:
		r.handleKey("p", 1)
	case hudCancel:
		r.handleKey("Escape", 1)
	}
	return true
}
