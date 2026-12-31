package screenshot

import "testing"

// hudSelector has one screen of 1280 by 800 points with two pixels in each point.
func hudSelector() (*RegionSelector, *OutputSurface) {
	os := &OutputSurface{
		output:    &WaylandOutput{scale: 2, fractionalScale: 2},
		screenBuf: &ShmBuffer{Width: 2560, Height: 1600, Stride: 2560 * 4},
		logicalW:  1280, logicalH: 800,
		wlSurface: newTestSurface(100),
	}
	return &RegionSelector{running: true, surfaces: []*OutputSurface{os}, activeSurface: os}, os
}

// placeOf is the middle of an entry, in points.
func placeOf(t *testing.T, r *RegionSelector, act string) (float64, float64) {
	t.Helper()
	left, right := -1, -1
	for x := range 1280 {
		if r.hudAt(float64(x), 760) == act {
			if left < 0 {
				left = x
			}
			right = x
		}
	}
	if right-left < 43 {
		t.Fatalf("%s is %d wide, less than a finger needs", act, right-left+1)
	}
	return float64(left+right) / 2, 760
}

func tapHUD(t *testing.T, r *RegionSelector, os *OutputSurface, act string) {
	t.Helper()
	x, y := placeOf(t, r, act)
	r.handleTouchDown(os.wlSurface, 1, x, y)
	r.handleTouchMotion(1, x+1, y)
	r.handleTouchUp(1)
}

func TestWithoutAScreenThereIsNoBar(t *testing.T) {
	if act := (&RegionSelector{}).hudAt(640, 760); act != "" {
		t.Errorf("got %q", act)
	}
}

func TestTheBarIsAwayWhileAFrameIsDrawn(t *testing.T) {
	r, _ := hudSelector()
	r.selection.dragging = true
	if act := r.hudAt(640, 760); act != "" {
		t.Errorf("got %q", act)
	}
}

func TestTheBarIsHighEnoughForAFinger(t *testing.T) {
	r, _ := hudSelector()
	high := 0
	for y := range 780 {
		if r.hudAt(640, float64(y)) != "" {
			high++
		}
	}
	if high < 44 {
		t.Fatalf("the bar is %d high, less than 44", high)
	}
}

func TestAFingerPressesTheBar(t *testing.T) {
	r, os := hudSelector()
	r.handleTouchDown(os.wlSurface, 1, 100, 100)
	r.handleTouchMotion(1, 400, 300)
	r.handleTouchUp(1)
	chosen := r.selection

	tapHUD(t, r, os, hudCursor)
	if !r.showCapturedCursor {
		t.Fatal("the pointer is not shown")
	}
	tapHUD(t, r, os, hudAdjust)
	if !r.ctrlHeld {
		t.Fatal("the area cannot be moved")
	}
	tapHUD(t, r, os, hudAdjust)
	if r.ctrlHeld {
		t.Fatal("moving does not end")
	}
	if r.selection != chosen || !r.running {
		t.Fatal("the bar changed the area")
	}
	tapHUD(t, r, os, hudCancel)
	if r.running || !r.cancelled {
		t.Fatal("it was not cancelled")
	}
}

func TestAFingerTakesThePicture(t *testing.T) {
	for _, act := range []string{hudCapture, hudCopy} {
		r, os := hudSelector()
		tapHUD(t, r, os, act)
		if !r.running {
			t.Fatalf("%s without an area ends the tool", act)
		}
		r.screenshoter = &Screenshoter{config: Config{Geometry: true}}
		r.handleTouchDown(os.wlSurface, 1, 100, 100)
		r.handleTouchMotion(1, 400, 300)
		r.handleTouchUp(1)
		tapHUD(t, r, os, act)
		if r.running || r.cancelled || r.copyOnly != (act == hudCopy) || r.ctrlHeld {
			t.Fatalf("%s: running %v, cancelled %v, copy %v", act, r.running, r.cancelled, r.copyOnly)
		}
	}
}

func TestAPressThatLeavesTheBarDoesNothing(t *testing.T) {
	r, os := hudSelector()
	x, y := placeOf(t, r, hudCancel)
	r.handleTouchDown(os.wlSurface, 1, x, y)
	r.handleTouchMotion(1, x, y-200)
	r.handleTouchMotion(1, x, y)
	r.handleTouchUp(1)
	if !r.running || r.selection.hasSelection {
		t.Fatal("it was cancelled, or an area was drawn")
	}
	r.handleTouchDown(os.wlSurface, 1, x, y)
	r.handleTouchCancel()
	if !r.running || r.hudPressed != "" {
		t.Fatal("a lost finger cancelled the tool")
	}
}

func TestATapChoosesTheWindow(t *testing.T) {
	r, os := hudSelector()
	r.snapTargets = []SnapTarget{{X: 100, Y: 100, Width: 600, Height: 400}}
	r.handleTouchDown(os.wlSurface, 1, 300, 200)
	r.handleTouchUp(1)
	if _, _, _, w, h := r.selectionDeviceRect(); w < 1190 || h < 790 {
		t.Fatalf("the area is %d by %d pixels, not the window", w, h)
	}
	r.handleTouchDown(os.wlSurface, 1, 1000, 600)
	r.handleTouchUp(1)
	if r.selection.hasSelection {
		t.Fatal("a tap beside every window leaves an area of one point")
	}
}

func TestAFingerDrawsAnAreaOverAWindowWhenOneIsRemembered(t *testing.T) {
	r, os := hudSelector()
	r.selection = SelectionState{hasSelection: true, fromPreSelect: true, surface: os}
	r.hoveredTarget = &SnapTarget{X: 50, Y: 50, Width: 800, Height: 600}
	r.handleTouchDown(os.wlSurface, 1, 100, 100)
	r.handleTouchMotion(1, 400, 300)
	r.handleTouchUp(1)
	if r.hasConfirmableHover() {
		t.Fatal("the window under the pointer wins over the drawn area")
	}
	if s := r.selection; s.anchorX != 100 || s.currentX != 400 || s.anchorY != 100 || s.currentY != 300 {
		t.Fatalf("the area is %+v", s)
	}
}

func TestTheSizeNeverLiesOnTheBarNorOffTheScreen(t *testing.T) {
	r, os := hudSelector()
	bar := r.hudRect(os, os.screenBuf)
	if bar.empty() {
		t.Fatal("there is no bar")
	}
	for _, area := range [][4]float64{
		{200, 100, 1000, 716}, {200, 100, 1000, 799}, {0, 0, 1279, 799}, {300, 0, 900, 730}, {200, 100, 600, 300},
	} {
		r.selection = SelectionState{
			hasSelection: true, surface: os,
			anchorX: area[0], anchorY: area[1], currentX: area[2], currentY: area[3],
		}
		label := r.overlayFor(os, os.screenBuf).label
		if !label.intersect(bar).empty() {
			t.Errorf("area %v: the size at %v lies on the bar at %v", area, label, bar)
		}
		if label.empty() || label != label.clampTo(os.screenBuf.Width, os.screenBuf.Height) {
			t.Errorf("area %v: the size at %v is not wholly on the screen", area, label)
		}
	}
	r.selection.dragging = true
	if !r.hudRect(os, os.screenBuf).empty() {
		t.Error("the bar is away while an area is drawn")
	}
}
