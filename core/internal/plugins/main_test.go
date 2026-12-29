package plugins

import (
	"os"
	"testing"
)

// The tests make commits, so the settings of the person who runs them must not
// count: with commit.gpgsign on, go-git refuses to commit without a signer.
//
// # Name asked for by go test
//
// Name asked for by go test.
func TestMain(m *testing.M) {
	home, err := os.MkdirTemp("", "plugins-home")
	if err != nil {
		panic(err)
	}
	for name, value := range map[string]string{
		"HOME":              home,
		"XDG_CONFIG_HOME":   home,
		"GIT_CONFIG_GLOBAL": os.DevNull,
	} {
		if err := os.Setenv(name, value); err != nil {
			panic(err)
		}
	}
	code := m.Run()
	_ = os.RemoveAll(home)
	os.Exit(code)
}
