package screenshot

import "testing"

func TestTheHelpSpeaksTheLanguageOfThePerson(t *testing.T) {
	for _, tc := range []struct{ all, messages, lang, want string }{
		{"", "", "fr_FR.UTF-8", "annuler"},
		{"", "fr_FR.UTF-8", "en_GB.UTF-8", "annuler"},
		{"en_GB.UTF-8", "", "fr_FR.UTF-8", "cancel"},
		{"", "", "", "cancel"},
	} {
		t.Setenv("LC_ALL", tc.all)
		t.Setenv("LC_MESSAGES", tc.messages)
		t.Setenv("LANG", tc.lang)
		items := (&RegionSelector{}).hudItems()
		if got := items[len(items)-1].desc; got != tc.want {
			t.Errorf("%+v: %q", tc, got)
		}
	}
	t.Setenv("LC_ALL", "fr_FR.UTF-8")
	if said := say("Ctrl+C"); said != "Ctrl+C" {
		t.Errorf("a text without a French one became %q", said)
	}
	for _, shown := range []bool{true, false} {
		for _, item := range (&RegionSelector{showCapturedCursor: shown}).hudItems() {
			if item.key != "Ctrl+C" && item.key != "Ctrl" && item.key != "P" && item.key == "Esc" || french[item.desc] != "" {
				t.Errorf("%+v is not French", item)
			}
		}
	}
}
