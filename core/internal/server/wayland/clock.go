package wayland

import "time"

// The colours of the night wait for an hour of the day, and no timer notices that somebody sets the clock.
const (
	clockRecheck = time.Minute
	clockDrift   = 5 * time.Second
)

// clockWasSet compares the hour with the time that has really passed since.
func clockWasSet(before, now time.Time, passed time.Duration) bool {
	return (now.Round(0).Sub(before.Round(0)) - passed).Abs() > clockDrift
}

// WatchClock plans the colours again when the clock was set, also by a sleep. It ends with the manager.
func (m *Manager) WatchClock() {
	ticker := time.NewTicker(clockRecheck)
	defer ticker.Stop()
	start := time.Now()
	m.compareClock(ticker.C, func() (time.Time, time.Duration) { return time.Now(), time.Since(start) })
}

// compareClock asks at every tick for the hour, and for the time that has passed since the start.
func (m *Manager) compareClock(ticks <-chan time.Time, read func() (time.Time, time.Duration)) {
	before, ran := read()
	for {
		select {
		case <-m.stopChan:
			return
		case <-ticks:
		}
		now, runs := read()
		if clockWasSet(before, now, runs-ran) {
			m.planAgain()
		}
		before, ran = now, runs
	}
}

func (m *Manager) planAgain() {
	select {
	case m.updateTrigger <- struct{}{}:
	default: // it is asked for already
	}
}
