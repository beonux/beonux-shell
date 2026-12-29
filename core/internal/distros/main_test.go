package distros

import (
	"context"
	"os"
	"testing"
)

// The real probe re-execs os.Executable, which under go test is this binary: a fork bomb.
//
// Name asked for by go test.
func TestMain(m *testing.M) {
	probeDuxQtRuntime = func(context.Context) error { return nil }
	os.Exit(m.Run())
}
