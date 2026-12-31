package thememode

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestTheClockIsReadAgainSoon(t *testing.T) {
	now := time.Date(2026, 12, 31, 0, 38, 0, 0, time.UTC)
	for name, next := range map[string]struct {
		left    time.Duration
		enabled bool
		want    time.Duration
	}{
		"the sun rises in hours": {7 * time.Hour, true, clockRecheck},
		"it rises in a moment":   {20 * time.Second, true, 20 * time.Second},
		"it has risen":           {-time.Hour, true, time.Second},
		"nobody asked for it":    {time.Hour, false, 24 * time.Hour},
	} {
		t.Run(name, func(t *testing.T) {
			assert.Equal(t, next.want, waitUntil(now.Add(next.left), now, next.enabled))
		})
	}
}
