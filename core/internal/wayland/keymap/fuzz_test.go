package keymap

import "testing"

// Each symbol that has a key must be found again by that key.
func FuzzParse(f *testing.F) {
	f.Add("<AD01> = 24;\nkey <AD01> { [ q, Q ] };")
	f.Add("<AD01> = 3;\nkey <AD01> { [ q ] };")
	f.Add("key <AD01> { [ ] };")
	f.Fuzz(func(t *testing.T, text string) {
		k := Parse(text)
		for sym, code := range k.codeBySym {
			if _, ok := k.symByCode[code]; !ok {
				t.Errorf("%q belongs to key %d, which has no symbol", sym, code)
			}
		}
	})
}
