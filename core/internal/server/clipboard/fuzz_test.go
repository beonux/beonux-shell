package clipboard

import (
	"net/url"
	"testing"
)

// What an app copies is foreign text. Each file we name must have an address that leads to it.
func FuzzParseURIListFiles(f *testing.F) {
	f.Add([]byte("file:///\n# a remark\nhttps://example.org\n"))
	f.Add([]byte("file://%zz\nfile://"))
	f.Fuzz(func(t *testing.T, data []byte) {
		uris, paths := parseURIListFiles(data)
		if len(uris) != len(paths) {
			t.Fatalf("%d addresses for %d files", len(uris), len(paths))
		}
		for i, uri := range uris {
			if back, err := url.Parse(uri); err != nil || back.Path != paths[i] {
				t.Errorf("%q does not lead to %q", uri, paths[i])
			}
		}
	})
}
