package geolocation

import (
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Linux tells of a link that is replaced. The systems of Apple tell of the file it leads to.
func TestAnotherTimeZoneIsNoticedUntilNobodyListens(t *testing.T) {
	folder := t.TempDir()
	client := newZoneClient()
	client.link, client.table = filepath.Join(folder, "localtime"), filepath.Join(folder, "zone.tab")
	require.NoError(t, os.WriteFile(client.table, []byte("FR\t+4852+00220\tEurope/Paris\nJP\t+353916+1394441\tAsia/Tokyo"), 0o600))
	choose := func(zone string) {
		next := filepath.Join(folder, "next")
		require.NoError(t, os.Symlink("/usr/share/zoneinfo/"+zone, next))
		require.NoError(t, os.Rename(next, client.link))
	}
	hear := func(ch chan Location) Location {
		select {
		case location := <-ch:
			return location
		case <-time.After(3 * time.Second):
			t.Fatal("nothing was heard of the new time zone")
			return Location{}
		}
	}

	choose("Europe/Paris")
	first, second := client.Subscribe("first"), client.Subscribe("second")
	assert.InDelta(t, 48.8667, hear(first).Latitude, 0.0001)
	assert.InDelta(t, 48.8667, hear(second).Latitude, 0.0001)
	choose("Asia/Tokyo")
	assert.InDelta(t, 35.6544, hear(first).Latitude, 0.0001)
	assert.InDelta(t, 35.6544, hear(second).Latitude, 0.0001)

	client.Unsubscribe("first")
	choose("Europe/Paris")
	assert.InDelta(t, 48.8667, hear(second).Latitude, 0.0001)
	assert.Empty(t, first)
	client.Close()
	assert.Empty(t, client.listeners)
}
