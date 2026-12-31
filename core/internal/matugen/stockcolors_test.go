// SPDX-FileCopyrightText: 2026 Sebastien Rousseau
// SPDX-License-Identifier: MIT OR Apache-2.0

package matugen

import "testing"

// The colors of a theme file are written into the JSON for matugen as they are. A build ends when this finds no primary
// color, so a file that is not one whole JSON value never gets that far.
func TestColorsOfABrokenThemeFileAreNotRead(t *testing.T) {
	const whole = `{"primary": {"dark": {"color": "#4349C8"}}}`
	if got := extractNestedColor(whole, "primary", "dark"); got != "#4349C8" {
		t.Fatalf("got %q from a whole file", got)
	}
	for _, colors := range []string{whole + `, "dank16": {}`, whole + `}`, whole[:len(whole)-1], ``} {
		if got := extractNestedColor(colors, "primary", "dark"); got != "" {
			t.Errorf("%q gave the color %s", colors, got)
		}
	}
}
