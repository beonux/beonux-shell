package sysupdate

import (
	"os"
	"reflect"
	"strings"
	"testing"
)

func TestFlatpakUpdateLinesBecomeEachPackageOnce(t *testing.T) {
	flatseal := Package{
		Name:        "Flatseal",
		Repo:        RepoFlatpak,
		Backend:     "flatpak",
		FromVersion: "2.3.1",
		Ref:         "com.github.tchx84.Flatseal//stable",
	}
	platform := Package{Name: "org.freedesktop.Platform", Repo: RepoFlatpak, Backend: "flatpak", Ref: "org.freedesktop.Platform//25.08"}
	installed := map[string]flatpakInstalledEntry{flatseal.Ref: {version: "2.3.1"}}

	for _, tt := range []struct {
		name, input string
		want        []Package
	}{
		{name: "nothing is waiting"},
		{name: "as Flatpak 1.18.6 writes it", input: "com.github.tchx84.Flatseal\tstable\tFlatseal\n", want: []Package{flatseal}},
		{name: "no name", input: "org.freedesktop.Platform\t25.08\t\n", want: []Package{platform}},
		{name: "in two stores", input: "org.freedesktop.Platform\t25.08\norg.freedesktop.Platform\t25.08\n", want: []Package{platform}},
		{name: "a line of another kind", input: "Looking for updates…\n", want: nil},
	} {
		t.Run(tt.name, func(t *testing.T) {
			if got := parseFlatpakUpdates(tt.input, installed); !reflect.DeepEqual(got, tt.want) {
				t.Errorf("parseFlatpakUpdates() = %#v\nwant %#v", got, tt.want)
			}
		})
	}
}

func TestFlatpakCheckFindsUpdatesAndReportsASilentStore(t *testing.T) {
	const app = "[ \"$1\" = list ] && printf 'dev.vencord.Vesktop\\t1\\tstable\\n' && exit 0\n"
	// "flatpak update" loads the whole catalogue of the store when nothing is waiting.
	const store = `[ "$1 $2" = "remote-ls --updates" ] || exit 9
printf 'dev.vencord.Vesktop\tstable\tVesktop\n'`

	for _, tt := range []struct {
		name    string
		script  string
		wantRef string
		wantErr string
	}{
		{name: "an update is waiting", script: app + store, wantRef: "dev.vencord.Vesktop//stable"},
		{
			name:    "the store does not answer",
			script:  app + "echo 'error: Unable to load summary from remote flathub' >&2\nexit 1",
			wantErr: "Unable to load summary",
		},
	} {
		t.Run(tt.name, func(t *testing.T) {
			dir := t.TempDir()
			t.Setenv("PATH", dir)
			writeUpdateExecutable(t, dir, "flatpak", tt.script)

			pkgs, err := flatpakBackend{}.CheckUpdates(t.Context())
			if tt.wantErr != "" {
				if err == nil || !strings.Contains(err.Error(), tt.wantErr) {
					t.Errorf("err = %v, want %q (a failed check must not read as up to date)", err, tt.wantErr)
				}
				return
			}
			if err != nil || len(pkgs) != 1 || pkgs[0].Ref != tt.wantRef {
				t.Errorf("pkgs = %#v, err = %v, want %s", pkgs, err, tt.wantRef)
			}
		})
	}
}

func TestFlatpakWithoutAppsAsksNoStore(t *testing.T) {
	for _, tt := range []struct {
		name, list string
		asks       bool
	}{
		{name: "nothing is installed", list: "exit 0"},
		{name: "flatpak cannot say", list: "exit 1", asks: true},
	} {
		t.Run(tt.name, func(t *testing.T) {
			dir := t.TempDir()
			t.Setenv("PATH", dir)
			writeUpdateExecutable(t, dir, "flatpak", "[ \"$1\" = list ] && "+tt.list+"\n: > "+dir+"/asked\nexit 0")
			pkgs, err := flatpakBackend{}.CheckUpdates(t.Context())
			if err != nil || len(pkgs) != 0 {
				t.Fatalf("pkgs = %#v, err = %v, want nothing", pkgs, err)
			}
			if _, err := os.Stat(dir + "/asked"); (err == nil) != tt.asks {
				t.Errorf("the store was asked: %v, want %v", err == nil, tt.asks)
			}
		})
	}
}
