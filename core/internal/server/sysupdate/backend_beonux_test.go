package sysupdate

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

// fakeCommands puts only the given shell scripts on PATH.
func fakeCommands(t *testing.T, scripts map[string]string) {
	t.Helper()
	dir := t.TempDir()
	for name, body := range scripts {
		if err := os.WriteFile(filepath.Join(dir, name), []byte("#!/bin/sh\n"+body+"\n"), 0o755); err != nil {
			t.Fatal(err)
		}
	}
	t.Setenv("PATH", dir)
}

func TestCheckupdatesFailureIsNotUpToDate(t *testing.T) {
	tests := []struct {
		name, script string
		want         string
		fails        bool
	}{
		{"updates", "echo 'mesa 1-1 -> 2-1'", "mesa 1-1 -> 2-1\n", false},
		{"none", "exit 2", "", false},
		{"cannot fetch", "echo '==> ERROR: Cannot fetch updates' >&2; exit 1", "", true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fakeCommands(t, map[string]string{"checkupdates": tt.script})
			got, err := pacmanRepoUpdates(context.Background())
			if got != tt.want || (err != nil) != tt.fails {
				t.Errorf("got %q, %v", got, err)
			}
		})
	}
}

func TestBeonuxImageDoesNotUsePacman(t *testing.T) {
	fakeCommands(t, map[string]string{"beonux-update": "", "busctl": "", "pacman": "", "paru": ""})
	if got := Select(context.Background()).System; got == nil || got.ID() != "beonux" {
		t.Errorf("selected %v, want beonux", got)
	}
}

func TestBeonuxCheckOffersTheNewVersionAndReportsBusFailures(t *testing.T) {
	tests := []struct {
		name, script string
		want         []Package
		fails        string
	}{
		{"new version", `echo '{"type":"s","data":["0.0.2"]}'`,
			[]Package{{Name: "beonux", Repo: RepoSystem, Backend: "beonux", ToVersion: "0.0.2", NeedsReboot: true}}, ""},
		{"none", `echo '{"type":"s","data":[""]}'`, nil, ""},
		{"no release", "echo 'Call failed: Protocol error' >&2; exit 1", nil, "Protocol error"},
		{"not understood", "echo nonsense", nil, "not understood"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fakeCommands(t, map[string]string{"busctl": tt.script})
			got, err := beonuxBackend{}.CheckUpdates(context.Background())
			markRebootPackages(got)
			for i := range got {
				got[i].FromVersion = ""
			}
			if !reflect.DeepEqual(got, tt.want) {
				t.Errorf("got %+v, want %+v", got, tt.want)
			}
			if (err != nil) != (tt.fails != "") || (err != nil && !strings.Contains(err.Error(), tt.fails)) {
				t.Errorf("error %v, want %q", err, tt.fails)
			}
		})
	}
}

func TestAVersionThatFailedItsTrialIsNotOfferedAgain(t *testing.T) {
	note := filepath.Join(t.TempDir(), "failed-version")
	before := failedVersionFile
	t.Cleanup(func() { failedVersionFile = before })
	failedVersionFile = note
	for _, tt := range []struct {
		note, offered string
		want          int
	}{{"", "0.0.2", 1}, {"0.0.2\nthe login screen keeps restarting\n", "0.0.2", 0}, {"0.0.2\n", "0.0.3", 1}} {
		if tt.note != "" {
			if err := os.WriteFile(note, []byte(tt.note), 0o644); err != nil {
				t.Fatal(err)
			}
		}
		fakeCommands(t, map[string]string{"busctl": `echo '{"type":"s","data":["` + tt.offered + `"]}'`})
		got, err := beonuxBackend{}.CheckUpdates(context.Background())
		if err != nil || len(got) != tt.want {
			t.Errorf("%q after the note %q: %v, %v", tt.offered, tt.note, got, err)
		}
	}
}

func TestBeonuxUpgradeTriesTheUpdateOnce(t *testing.T) {
	record := filepath.Join(t.TempDir(), "called")
	fakeCommands(t, map[string]string{"beonux-update": `echo "$@" >> ` + record})
	update := []Package{{Name: "beonux", Repo: RepoSystem, Backend: "beonux", ToVersion: "0.0.2"}}
	for _, opts := range []UpgradeOptions{
		{AttachStdio: true},
		{AttachStdio: true, Targets: update, DryRun: true},
		{AttachStdio: true, Targets: update},
	} {
		if err := (beonuxBackend{}).Upgrade(context.Background(), opts, nil); err != nil {
			t.Fatal(err)
		}
	}
	got, _ := os.ReadFile(record)
	if want := "--try-once --dry-run\n--try-once\n"; string(got) != want {
		t.Errorf("called with %q, want %q", got, want)
	}
}

func TestBeonuxUpgradeNeedsNoTerminal(t *testing.T) {
	opts := UpgradeOptions{Targets: []Package{{Name: "beonux", Repo: RepoSystem, Backend: "beonux", ToVersion: "0.0.2"}}}
	for _, tt := range []struct {
		name, script, want string
		dismissed          bool
	}{
		{"installed", `[ "$*" = "/usr/libexec/beonux-settings-helper version try" ]`, "", false},
		{"dismissed", "exit 126", "exit status 126", true},
		{"failed", "echo 'No update was found.' >&2; exit 1", "No update was found. (exit status 1)", false},
	} {
		t.Run(tt.name, func(t *testing.T) {
			fakeCommands(t, map[string]string{"pkexec": tt.script, "kitty": "exit 3"})
			var log []string
			err := beonuxBackend{}.Upgrade(context.Background(), opts, func(line string) { log = append(log, line) })
			if got := fmt.Sprint(err); (tt.want == "" && err != nil) || (tt.want != "" && got != tt.want) {
				t.Errorf("got %q, want %q", got, tt.want)
			}
			if isAuthDismissed(err) != tt.dismissed {
				t.Errorf("dismissed: %v", !tt.dismissed)
			}
			if tt.name == "failed" && !reflect.DeepEqual(log, []string{"No update was found."}) {
				t.Errorf("log %q", log)
			}
		})
	}
	if (beonuxBackend{}).RunsInTerminal() {
		t.Error("the shell would show a terminal that is not there")
	}
}

func TestBeonuxReleaseSourceComesFromTheTransferFiles(t *testing.T) {
	dir := t.TempDir()
	body := "[Source]\nType=url-file\nPath=https://example.org/latest\n[Target]\nPath=/EFI/Linux\n"
	if err := os.WriteFile(filepath.Join(dir, "90-uki.transfer"), []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
	if got := releaseSource(dir); got != "https://example.org/latest" {
		t.Errorf("got %q", got)
	}
	if got := releaseSource(t.TempDir()); got != "" {
		t.Errorf("without files got %q", got)
	}
}

func TestBeonuxSourceProbeTellsNoReleaseFromOffline(t *testing.T) {
	answer := http.StatusNotFound
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/SHA256SUMS" {
			t.Errorf("asked for %s", r.URL.Path)
		}
		w.Header().Set("Location", "/elsewhere")
		w.WriteHeader(answer)
	}))
	check := func() error { return askSource(context.Background(), server.URL) }

	if err := check(); !errors.Is(err, errNoRelease) {
		t.Errorf("no release: %v", err)
	}
	for _, answer = range []int{http.StatusFound, http.StatusInternalServerError} {
		if err := check(); err != nil {
			t.Errorf("%d: %v", answer, err)
		}
	}
	server.Close()
	if err := check(); !errors.Is(err, errOffline) {
		t.Errorf("unreachable: %v", err)
	}
}

func TestNoReleaseIsKnownWithoutTheService(t *testing.T) {
	server := httptest.NewServer(http.NotFoundHandler())
	defer server.Close()
	before := sysupdateDir
	sysupdateDir = t.TempDir()
	defer func() { sysupdateDir = before }()
	if err := os.WriteFile(filepath.Join(sysupdateDir, "90-uki.transfer"), []byte("Path="+server.URL+"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	record := filepath.Join(t.TempDir(), "asked")
	fakeCommands(t, map[string]string{"busctl": "echo asked > " + record})
	if _, err := (beonuxBackend{}).CheckUpdates(context.Background()); !errors.Is(err, errNoRelease) {
		t.Errorf("got %v", err)
	}
	if _, err := os.Stat(record); err == nil {
		t.Error("the slow service was asked")
	}
}

type answeringBackend struct {
	fakeBackend
	err error
}

func (b answeringBackend) CheckUpdates(context.Context) ([]Package, error) { return nil, b.err }

func TestRefreshTellsNoReleaseFromFailure(t *testing.T) {
	tests := []struct {
		err       error
		noRelease bool
		code      ErrorCode
	}{
		{errNoRelease, true, ErrCodeNone},
		{fmt.Errorf("%w: refused", errOffline), false, ErrCodeOffline},
		{errors.New("broken"), false, ErrCodeCheckFailed},
		{nil, false, ErrCodeNone},
	}
	for _, tt := range tests {
		m := newTestManager(t)
		m.selection = Selection{Overlay: []Backend{answeringBackend{err: tt.err}}}
		m.runRefresh(context.Background(), true)
		state := m.State()
		code := ErrCodeNone
		if state.Error != nil {
			code = state.Error.Code
		}
		if state.NoRelease != tt.noRelease || code != tt.code {
			t.Errorf("%v: noRelease %v, code %q", tt.err, state.NoRelease, code)
		}
		if worked := state.LastSuccessUnix == state.LastCheckUnix; worked != (tt.code == ErrCodeNone) {
			t.Errorf("%v: counted as a check that worked: %v", tt.err, worked)
		}
		if loadPersisted().NoRelease != tt.noRelease {
			t.Errorf("%v: not remembered after a restart", tt.err)
		}
	}
}

func TestTheUpdaterOfBeonuxSaysWhoItIs(t *testing.T) {
	if b := (beonuxBackend{}); b.DisplayName() != "Beonux" || !b.NeedsAuth() || b.RunsInTerminal() {
		t.Errorf("got %q, a password: %v, a terminal: %v", b.DisplayName(), b.NeedsAuth(), b.RunsInTerminal())
	}
}

func TestASourceThatCannotBeReadIsLeftOut(t *testing.T) {
	dir := t.TempDir()
	if err := os.Mkdir(filepath.Join(dir, "a.transfer"), 0o755); err != nil {
		t.Fatal(err)
	}
	if source := releaseSource(dir); source != "" {
		t.Errorf("a folder gave %q", source)
	}
	if err := askSource(context.Background(), "http://%zz"); err == nil {
		t.Error("an address that is none was asked")
	}
}
