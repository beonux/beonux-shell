package screenshot

import (
	"bufio"
	"net"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

// desktop answers as the window manager does, a connection for each question.
func desktop(t *testing.T, answers map[string]string) {
	t.Helper()
	path := filepath.Join(t.TempDir(), "s")
	listener, err := net.Listen("unix", path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { listener.Close() })
	t.Setenv("NIRI_SOCKET", path)
	go func() {
		for {
			conn, err := listener.Accept()
			if err != nil {
				return
			}
			line, _ := bufio.NewReader(conn).ReadString('\n')
			_, _ = conn.Write([]byte(answers[strings.Trim(line, "\"\n")] + "\n"))
			conn.Close()
		}
	}()
}

func TestTheWindowsThatAreSeenCanBeChosen(t *testing.T) {
	window := func(title, workspace, floating, corner string) string {
		return `{"title":"` + title + `","workspace_id":` + workspace + `,"is_floating":` + floating +
			`,"layout":{"tile_pos_in_workspace_view":` + corner + `,"window_size":[600,400]}}`
	}
	answers := map[string]string{
		"Windows": `{"Ok":{"Windows":[` + strings.Join([]string{
			window("on top", "2", "true", "[10.0,20.0]"),
			window("half out", "1", "false", "[-200.0,50.0]"),
			window("out of view", "1", "false", "[1000.0,50.0]"),
			window("on another workspace", "1", "false", "null"),
			window("put away", "null", "false", "null"),
			window("on a screen that is off", "3", "false", "[0.0,0.0]"),
		}, ",") + `]}}`,
		"Workspaces": `{"Ok":{"Workspaces":[{"id":1,"output":"A"},{"id":2,"output":"B"},{"id":3,"output":"C"}]}}`,
		"Outputs": `{"Ok":{"Outputs":{"A":{"logical":{"x":0,"y":0,"width":1000,"height":800}},` +
			`"B":{"logical":{"x":1000,"y":0,"width":1000,"height":800}},"C":{"logical":null}}}}`,
	}
	desktop(t, answers)
	t.Setenv("LC_ALL", "fr_FR.UTF-8")
	want := []SnapTarget{
		{Type: "fenêtre", X: 0, Y: 50, Width: 400, Height: 400},
		{Type: "fenêtre", X: 1010, Y: 20, Width: 600, Height: 400},
	}
	if got := NiriWindowTargets(); !reflect.DeepEqual(got, want) {
		t.Fatalf("%+v", got)
	}

	answers["Outputs"] = `{"Err":"no"}`
	desktop(t, answers)
	if got := NiriWindowTargets(); got != nil {
		t.Fatalf("no screens, and yet %+v", got)
	}
	t.Setenv("NIRI_SOCKET", "")
	if got := NiriWindowTargets(); got != nil {
		t.Fatalf("no desktop, and yet %+v", got)
	}
}
