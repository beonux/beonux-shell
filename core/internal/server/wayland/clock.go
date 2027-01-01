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
	before := time.Now()
	for {
		select {
		case <-m.stopChan:
			return
		case <-ticker.C:
		}
		now := time.Now()
		if clockWasSet(before, now, now.Sub(before)) {
			m.planAgain()
		}
		before = now
	}
}

func (m *Manager) planAgain() {
	select {
	case m.updateTrigger <- struct{}{}:
	default: // it is asked for already
	}
}
