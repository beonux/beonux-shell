package main

import (
	"slices"
	"testing"
)

func freshBeonuxResults() []checkResult {
	return []checkResult{
		{catSystem, "Operating System", statusWarn, "Beonux Linux (not supported by dms setup)", "DMS may work", ""},
		{catOptionalFeatures, "cups-pk-helper", statusWarn, "Not available (install cups-pk-helper)", "", ""},
		{catOptionalFeatures, "kimageformats", statusWarn, "Not installed", "", ""},
		{catOptionalFeatures, "Terminal", statusWarn, "None found", "Install ghostty", ""},
		{catOptionalFeatures, "matugen", statusWarn, "Missing", "", ""},
		{catOptionalFeatures, "cava", statusWarn, "Missing", "", ""},
		{catServices, "Global shortcuts", statusWarn, "xdg-desktop-portal-gnome not found", "", ""},
	}
}

func statuses(results []checkResult) []status {
	var out []status
	for _, r := range results {
		out = append(out, r.status)
	}
	return out
}

func TestAHealthyBeonuxHasNoWarning(t *testing.T) {
	release := map[string]string{"ID": "beonux", "PRETTY_NAME": "Beonux Linux"}
	got := judgeForBeonux(freshBeonuxResults(), release, func(name string) bool { return name == "beonux-terminal" })
	want := []status{statusOK, statusInfo, statusInfo, statusOK, statusInfo, statusInfo, statusInfo}
	if !slices.Equal(statuses(got), want) {
		t.Fatalf("statuses = %v, want %v", statuses(got), want)
	}
	if got[0].message != "Beonux Linux" || got[3].message != "beonux-terminal" {
		t.Fatalf("messages = %q, %q", got[0].message, got[3].message)
	}
}

func TestBeonuxStillHearsOfRealTrouble(t *testing.T) {
	trouble := []checkResult{
		{catOptionalFeatures, "Terminal", statusWarn, "None found", "", ""},
		{catOptionalFeatures, "logind", statusWarn, "Not available", "", ""},
		{catServices, "xdg-desktop-portal", statusWarn, "Settings portal unreachable", "", ""},
		{catServices, "dms.service", statusError, "Failed", "", ""},
		{catFonts, "Normal font", statusWarn, "Not installed", "", ""},
		{catOptionalFeatures, "matugen", statusError, "Broken", "", ""},
	}
	got := judgeForBeonux(slices.Clone(trouble), map[string]string{"ID": "beonux"}, func(string) bool { return false })
	if !slices.Equal(got, trouble) {
		t.Fatalf("results = %v, want them untouched", got)
	}
}

func TestAnotherSystemKeepsItsWarnings(t *testing.T) {
	got := judgeForBeonux(freshBeonuxResults(), map[string]string{"ID": "arch"}, func(string) bool { return true })
	if !slices.Equal(got, freshBeonuxResults()) {
		t.Fatalf("results = %v, want them untouched", got)
	}
}

func TestThisComputerIsAskedWhatItIs(t *testing.T) {
	healthy := []checkResult{{catFonts, "Fonts", statusOK, "Found", "", ""}}
	if got := judgedHere(slices.Clone(healthy)); !slices.Equal(got, healthy) {
		t.Fatalf("results = %v, want them untouched", got)
	}
}
