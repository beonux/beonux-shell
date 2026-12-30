package geolocation

import (
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"

	"github.com/fsnotify/fsnotify"

	"github.com/duxlabs-dev/dux-shell/core/internal/log"
)

const (
	clockLink = "/etc/localtime"
	zoneTable = "/usr/share/zoneinfo/zone.tab"
)

// ZoneClient answers with the city of the computer's time zone. Nothing is asked on the internet.
type ZoneClient struct {
	link, table string
	mu          sync.Mutex
	listeners   map[string]chan struct{}
}

func newZoneClient() *ZoneClient {
	return &ZoneClient{link: clockLink, table: zoneTable, listeners: map[string]chan struct{}{}}
}

// Subscribe gives the city now, and again each time that someone chooses another time zone.
func (c *ZoneClient) Subscribe(id string) chan Location {
	c.Unsubscribe(id)
	ch, stop := make(chan Location, 1), make(chan struct{})
	c.mu.Lock()
	c.listeners[id] = stop
	c.mu.Unlock()

	watcher, err := watchFolder(filepath.Dir(c.link))
	if err != nil {
		log.Warnf("A new time zone will not be noticed: %v", err)
	}
	c.tell(ch, stop)
	if watcher != nil {
		go c.follow(watcher, ch, stop)
	}
	return ch
}

func (c *ZoneClient) Unsubscribe(id string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if stop, ok := c.listeners[id]; ok {
		close(stop)
		delete(c.listeners, id)
	}
}

func (c *ZoneClient) Close() {
	c.mu.Lock()
	defer c.mu.Unlock()
	for id, stop := range c.listeners {
		close(stop)
		delete(c.listeners, id)
	}
}

func (c *ZoneClient) Location() (Location, error) {
	return zoneLocation(c.link, c.table)
}

// The link itself is replaced, so its folder is watched.
func watchFolder(folder string) (*fsnotify.Watcher, error) {
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		return nil, err
	}
	if err := watcher.Add(folder); err != nil {
		watcher.Close()
		return nil, err
	}
	return watcher, nil
}

func (c *ZoneClient) follow(watcher *fsnotify.Watcher, ch chan Location, stop chan struct{}) {
	defer watcher.Close()
	for {
		select {
		case <-stop:
			return
		case event, ok := <-watcher.Events:
			if !ok {
				return
			}
			if event.Name == c.link && event.Has(fsnotify.Create) {
				c.tell(ch, stop)
			}
		}
	}
}

func (c *ZoneClient) tell(ch chan Location, stop chan struct{}) {
	location, err := c.Location()
	if err != nil {
		return
	}
	select {
	case ch <- location:
	case <-stop:
	}
}

var zonePoint = regexp.MustCompile(`^([+-])(\d{2})(\d{2})(\d{2})?([+-])(\d{3})(\d{2})(\d{2})?$`)

// zoneLocation finds the zone in the name that the clock's link points to, and its city in the table of the system.
func zoneLocation(link, table string) (Location, error) {
	target, err := os.Readlink(link)
	if err != nil {
		return Location{}, fmt.Errorf("no time zone: %w", err)
	}
	_, zone, found := strings.Cut(target, "/zoneinfo/")
	if !found {
		return Location{}, fmt.Errorf("no time zone in %q", target)
	}
	rows, err := os.ReadFile(table)
	if err != nil {
		return Location{}, fmt.Errorf("no table of time zones: %w", err)
	}
	for row := range strings.Lines(string(rows)) {
		columns := strings.Split(strings.TrimSuffix(row, "\n"), "\t")
		if len(columns) < 3 || columns[2] != zone {
			continue
		}
		if point := zonePoint.FindStringSubmatch(columns[1]); point != nil {
			return Location{Latitude: degrees(point[1:5]), Longitude: degrees(point[5:9])}, nil
		}
	}
	return Location{}, fmt.Errorf("the time zone %q has no place", zone)
}

// degrees reads a sign, degrees, minutes and perhaps seconds, all of them digits.
func degrees(parts []string) float64 {
	size, unit := 0.0, 1.0
	for _, part := range parts[1:] {
		number, _ := strconv.ParseFloat("0"+part, 64)
		size += number / unit
		unit *= 60
	}
	if parts[0] == "-" {
		return -size
	}
	return size
}
