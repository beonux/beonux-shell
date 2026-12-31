package network

import (
	"strings"
	"testing"
)

// The name of a network is chosen by whoever is near.
func FuzzParseWpaScanResults(f *testing.F) {
	f.Add("bssid / frequency / signal level / flags / ssid\n00:11:22:33:44:55\t2412\t-50\t[WPA2]\tCaf\\xc3\\xa9")
	f.Add("a\t1\t1\t\t\\x")
	f.Fuzz(func(t *testing.T, text string) {
		results := parseWpaScanResults(text)
		if lines := strings.Count(text, "\n") + 1; len(results) > lines {
			t.Errorf("%d networks from %d lines", len(results), lines)
		}
		for _, network := range wpaWiFiNetworksFromScanResults(results, "") {
			if network.SSID == "" {
				t.Error("a network without a name is offered")
			}
			if network.Signal > 100 {
				t.Errorf("a signal of %d in a hundred", network.Signal)
			}
		}
	})
}

func FuzzParseWpaEventLine(f *testing.F) {
	f.Add(`<3>CTRL-EVENT-SSID-TEMP-DISABLED id=0 ssid="a\"b" auth_failures=1 duration=10 reason=WRONG_KEY`)
	f.Add(`<3>X ssid="\`)
	f.Fuzz(func(t *testing.T, line string) {
		event, ok := parseWpaEventLine(line)
		if !ok {
			return
		}
		if event.name == "" {
			t.Error("an event without a name")
		}
		if _, reason := parseWpaTempDisabled(event.args); strings.ContainsAny(reason, " \t") {
			t.Errorf("a reason of several words: %q", reason)
		}
	})
}

func FuzzParseVPNUIKeyfile(f *testing.F) {
	f.Add([]byte("[VPN Plugin UI]\nVersion=2\n[password]\nValue=a\\nb\nIsSecret=true\n"))
	f.Add([]byte("[]\nValue=\\"))
	f.Fuzz(func(t *testing.T, data []byte) {
		fields, err := parseVPNUIKeyfile(data)
		if err != nil && len(fields) != 0 {
			t.Error("a refused answer still gives secrets")
		}
	})
}
