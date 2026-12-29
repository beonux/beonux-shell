package geolocation

import (
	"fmt"
	"os"
	"regexp"
	"strconv"
	"strings"
)

const (
	clockLink = "/etc/localtime"
	zoneTable = "/usr/share/zoneinfo/zone.tab"
)

// ZoneClient answers with the city of the computer's time zone. Nothing is asked on the internet.
type ZoneClient struct{}

func newZoneClient() *ZoneClient {
	return &ZoneClient{}
}

func (c *ZoneClient) Subscribe(id string) chan Location {
	ch := make(chan Location, 1)
	if location, err := c.Location(); err == nil {
		ch <- location
	}
	return ch
}

func (c *ZoneClient) Unsubscribe(id string) {}

func (c *ZoneClient) Close() {}

func (c *ZoneClient) Location() (Location, error) {
	return zoneLocation(clockLink, zoneTable)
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
