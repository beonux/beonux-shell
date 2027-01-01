package clipboard

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestAPrivateCopyOfAFileStaysOutOfHistory(t *testing.T) {
	m := newTestManagerWithDB(t)
	path := filepath.Join(t.TempDir(), "code.png")
	require.NoError(t, os.WriteFile(path, []byte("the password of a network"), 0o600))

	require.NoError(t, m.CopyFileContents(privately(t.Context()), path, "image/png"))
	assert.True(t, m.isOwner)
	assert.Empty(t, m.History())

	require.NoError(t, m.CopyFileContents(t.Context(), path, "image/png"))
	assert.Len(t, m.History(), 1)
}

func TestOnlyACopyThatAsksForItIsPrivate(t *testing.T) {
	assert.True(t, isPrivate(asRequested(t.Context(), map[string]any{"private": true})))
	for _, asked := range []map[string]any{nil, {}, {"private": false}} {
		assert.False(t, isPrivate(asRequested(t.Context(), asked)))
	}
}
