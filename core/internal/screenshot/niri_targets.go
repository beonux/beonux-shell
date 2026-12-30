package screenshot

import (
	"encoding/json"
	"fmt"
	"math"
	"os"
	"sort"
)

type niriScreen struct {
	Logical *struct {
		X      float64 `json:"x"`
		Y      float64 `json:"y"`
		Width  float64 `json:"width"`
		Height float64 `json:"height"`
	} `json:"logical"`
}

type niriPlace struct {
	WorkspaceID *int `json:"workspace_id"`
	IsFloating  bool `json:"is_floating"`
	Layout      struct {
		Corner *[2]float64 `json:"tile_pos_in_workspace_view"`
		Size   [2]float64  `json:"window_size"`
	} `json:"layout"`
}

// NiriWindowTargets lists the windows that are seen, the ones on top last. It is empty where the
// compositor does not tell where they stand.
func NiriWindowTargets() []SnapTarget {
	socket := os.Getenv("NIRI_SOCKET")
	if socket == "" {
		return nil
	}
	var windows struct{ Windows []niriPlace }
	var workspaces struct {
		Workspaces []struct {
			ID     int    `json:"id"`
			Output string `json:"output"`
		}
	}
	var outputs struct{ Outputs map[string]niriScreen }
	for name, into := range map[string]any{"Windows": &windows, "Workspaces": &workspaces, "Outputs": &outputs} {
		reply, err := askNiri(socket, name)
		if err == nil {
			err = json.Unmarshal(reply, into)
		}
		if err != nil {
			fmt.Fprintf(os.Stderr, "Windows cannot be chosen: %v\n", err)
			return nil
		}
	}
	on := make(map[int]niriScreen, len(workspaces.Workspaces))
	for _, ws := range workspaces.Workspaces {
		on[ws.ID] = outputs.Outputs[ws.Output]
	}
	return niriTargets(windows.Windows, on)
}

func niriTargets(windows []niriPlace, on map[int]niriScreen) []SnapTarget {
	sort.SliceStable(windows, func(i, j int) bool { return !windows[i].IsFloating && windows[j].IsFloating })
	var targets []SnapTarget
	for _, w := range windows {
		if w.Layout.Corner == nil || w.WorkspaceID == nil || on[*w.WorkspaceID].Logical == nil {
			continue
		}
		screen := on[*w.WorkspaceID].Logical
		left, top := math.Max(0, w.Layout.Corner[0]), math.Max(0, w.Layout.Corner[1])
		right := math.Min(screen.Width, w.Layout.Corner[0]+w.Layout.Size[0])
		bottom := math.Min(screen.Height, w.Layout.Corner[1]+w.Layout.Size[1])
		if right <= left || bottom <= top {
			continue
		}
		targets = append(targets, SnapTarget{
			Type: say("window"),
			X:    screen.X + left, Y: screen.Y + top, Width: right - left, Height: bottom - top,
		})
	}
	return targets
}
