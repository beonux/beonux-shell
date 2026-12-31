package iconfolders

import "testing"

// The index of an icon theme comes with any theme that a person installs.
func FuzzParseIndex(f *testing.F) {
	f.Add([]byte("[Icon Theme]\nName=x\nDirectories=16/places\n[16/places]\nSize=16\n"))
	f.Add([]byte("[]\n=\n["))
	f.Add([]byte("[Icon Theme]\nDirectories=,,a,a\n"))
	f.Fuzz(func(t *testing.T, data []byte) {
		if parseIndex(data) == nil {
			t.Error("no theme at all")
		}
	})
}
