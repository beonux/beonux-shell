package wayland

import (
	"testing"
	"time"
)

func TestTheNightColoursNoticeThatTheClockWasSet(t *testing.T) {
	noon := time.Date(2027, 1, 1, 12, 0, 0, 0, time.UTC)
	for name, c := range map[string]struct {
		now  time.Time
		want bool
	}{
		"a minute went by":        {noon.Add(time.Minute), false},
		"the clock runs a little": {noon.Add(time.Minute + time.Second), false},
		"set to the evening":      {noon.Add(9 * time.Hour), true},
		"set back":                {noon.Add(-3 * time.Hour), true},
	} {
		if got := clockWasSet(noon, c.now, time.Minute); got != c.want {
			t.Errorf("%s: %v", name, got)
		}
	}
}

func TestAPlanThatIsAskedForTwiceIsMadeOnce(t *testing.T) {
	m := &Manager{updateTrigger: make(chan struct{}, 1), stopChan: make(chan struct{})}
	m.planAgain()
	m.planAgain()
	if len(m.updateTrigger) != 1 {
		t.Errorf("%d plans wait", len(m.updateTrigger))
	}
	close(m.stopChan)
	m.WatchClock()
}

func TestTheColoursArePlannedAgainOnlyAfterTheClockWasSet(t *testing.T) {
	noon := time.Date(2027, 1, 1, 12, 0, 0, 0, time.UTC)
	for name, c := range map[string]struct {
		hour time.Time
		want int
	}{
		"a minute went by":   {noon.Add(time.Minute), 0},
		"set to the evening": {noon.Add(9 * time.Hour), 1},
	} {
		m := &Manager{updateTrigger: make(chan struct{}, 1), stopChan: make(chan struct{})}
		ticks, ended := make(chan time.Time), make(chan struct{})
		hour, ran := noon, time.Duration(0)
		go func() {
			m.compareClock(ticks, func() (time.Time, time.Duration) {
				was, passed := hour, ran
				hour, ran = c.hour, time.Minute
				return was, passed
			})
			close(ended)
		}()
		ticks <- noon
		ticks <- noon // the first one is worked off when this one is taken
		close(m.stopChan)
		<-ended
		if got := len(m.updateTrigger); got != c.want {
			t.Errorf("%s: planned %d times", name, got)
		}
	}
}
