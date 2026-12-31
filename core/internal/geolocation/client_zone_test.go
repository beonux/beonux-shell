package geolocation

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/fsnotify/fsnotify"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestThePlaceIsTheCityOfTheTimeZone(t *testing.T) {
	folder := t.TempDir()
	table := filepath.Join(folder, "zone.tab")
	require.NoError(t, os.WriteFile(table, []byte("# a comment\nFR\t+4852+00220\tEurope/Paris\nUS\t+404251-0740023\tAmerica/New_York\tEastern\nXX\tnowhere\tOdd/Row"), 0o600))
	for zone, want := range map[string]Location{
		"../usr/share/zoneinfo/Europe/Paris":   {48.8667, 2.3333},
		"/usr/share/zoneinfo/America/New_York": {40.7142, -74.0064},
		"/usr/share/zoneinfo/UTC":              {},
		"/usr/share/zoneinfo/Odd/Row":          {},
		"/somewhere/else":                      {},
	} {
		link := filepath.Join(folder, "localtime")
		require.NoError(t, os.Symlink(zone, link))
		got, err := zoneLocation(link, table)
		assert.Equal(t, want.known(), err == nil, zone)
		assert.InDelta(t, want.Latitude, got.Latitude, 0.0001, zone)
		assert.InDelta(t, want.Longitude, got.Longitude, 0.0001, zone)
		require.NoError(t, os.Remove(link))
	}
	_, err := zoneLocation(filepath.Join(folder, "none"), table)
	assert.Error(t, err)
	require.NoError(t, os.Symlink("/usr/share/zoneinfo/Europe/Paris", filepath.Join(folder, "clock")))
	_, err = zoneLocation(filepath.Join(folder, "clock"), filepath.Join(folder, "no.tab"))
	assert.Error(t, err)
}

func TestWithoutAFolderToWatchThePlaceIsStillTold(t *testing.T) {
	client := newZoneClient()
	client.link = filepath.Join(t.TempDir(), "missing", "localtime")
	assert.Empty(t, client.Subscribe("one"))
	client.Close()
}

func TestNobodyWaitsForSomeoneWhoLeft(t *testing.T) {
	folder := t.TempDir()
	client := newZoneClient()
	client.link, client.table = filepath.Join(folder, "localtime"), filepath.Join(folder, "zone.tab")
	require.NoError(t, os.WriteFile(client.table, []byte("FR\t+4852+00220\tEurope/Paris"), 0o600))
	require.NoError(t, os.Symlink("/usr/share/zoneinfo/Europe/Paris", client.link))
	full, stop := make(chan Location), make(chan struct{})
	close(stop)
	client.tell(full, stop)

	watcher, err := fsnotify.NewWatcher()
	require.NoError(t, err)
	require.NoError(t, watcher.Close())
	client.follow(watcher, full, make(chan struct{}))
}
