package icc

import "testing"

// A colour profile is a file that anybody can send. What we read from it must fit into it.
func FuzzParseBytes(f *testing.F) {
	header := make([]byte, 132)
	header[3] = 132
	f.Add(header)
	many := append([]byte(nil), header...)
	many[128], many[129], many[130], many[131] = 0xff, 0xff, 0xff, 0xff
	f.Add(many)
	f.Fuzz(func(t *testing.T, data []byte) {
		profile, err := ParseBytes(data)
		if err != nil {
			return
		}
		if profile == nil {
			t.Fatal("neither a profile nor an error")
		}
		if int(profile.Size) > len(data) {
			t.Errorf("a profile of %d bytes was read from %d", profile.Size, len(data))
		}
	})
}
