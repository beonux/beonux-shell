package plugins

import "testing"

// A list that was read must hold to the rules that it is checked against.
func FuzzParsePluginLockfile(f *testing.F) {
	f.Add([]byte(`{}`))
	f.Add([]byte(`{"version":1,"plugins":{"../away":{}}}`))
	f.Add([]byte(`{"version":1,"plugins":null}`))
	f.Fuzz(func(t *testing.T, data []byte) {
		lock, err := ParsePluginLockfile(data)
		if err != nil {
			return
		}
		if lock.Plugins == nil {
			t.Error("a list without a place for plugins")
		}
		if err := lock.Validate(); err != nil {
			t.Errorf("read, and not valid: %v", err)
		}
	})
}
