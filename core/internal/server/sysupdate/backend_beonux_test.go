package sysupdate

import (
	"context"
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

func TestBeonuxCheckUpdates(t *testing.T) {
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
