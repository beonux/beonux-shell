// Package qrcode asks qrc, the program of beonux-qr, for a picture of a code.
package qrcode

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"os/exec"
	"strconv"
	"strings"
	"time"
)

// Options says what a code looks like. What is empty or zero is left to qrc.
type Options struct {
	// Format is png or terminal.
	Format string
	// Level is L, M, Q or H. A logo takes the level that it needs, unless this names one.
	Level string
	// LeastVersion keeps the code from becoming smaller, 1 to 40.
	LeastVersion int
	// Size is the width of the whole picture in pixels.
	Size int
	// Ink and Paper are colours such as #1d1d1f. Paper may be none.
	Ink, Paper string
	Shape      string
	Logo       string
}

// patience is how long a code may take. qrc needs milliseconds, and a logo from a folder that does not answer could
// take for ever.
var patience = 10 * time.Second

var wifiEscaper = strings.NewReplacer(`\`, `\\`, `;`, `\;`, `,`, `\,`, `:`, `\:`, `"`, `\"`)

// WiFiString is what a phone reads to join a network.
func WiFiString(security, ssid, password string, hidden bool) string {
	if security == "" {
		security = "WPA"
	}
	var b strings.Builder
	fmt.Fprintf(&b, "WIFI:T:%s;S:%s;", security, wifiEscaper.Replace(ssid))
	if !strings.EqualFold(security, "nopass") {
		fmt.Fprintf(&b, "P:%s;", wifiEscaper.Replace(password))
	}
	if hidden {
		b.WriteString("H:true;")
	}
	b.WriteString(";")
	return b.String()
}

// args holds no word of the text: every program of this person could read it there.
func (o Options) args() []string {
	var args []string
	add := func(name, value string) {
		if value != "" && value != "0" {
			args = append(args, name+"="+value)
		}
	}
	add("--format", o.Format)
	add("--level", strings.ToUpper(o.Level))
	add("--least-version", strconv.Itoa(o.LeastVersion))
	add("--size", strconv.Itoa(o.Size))
	add("--ink", o.Ink)
	add("--paper", o.Paper)
	add("--shape", o.Shape)
	add("--logo", o.Logo)
	return args
}

// Render makes the code. The text goes to qrc on standard input, as it can hold the password of a network.
func Render(text string, o Options) ([]byte, error) {
	ctx, cancel := context.WithTimeout(context.Background(), patience)
	defer cancel()
	cmd := exec.CommandContext(ctx, "qrc", o.args()...)
	// qrc leaves out one line end at the end. This one goes, and one that belongs to the text stays.
	cmd.Stdin = strings.NewReader(text + "\n")
	var picture, said bytes.Buffer
	cmd.Stdout, cmd.Stderr = &picture, &said
	err := cmd.Run()
	words := strings.TrimPrefix(strings.TrimSpace(said.String()), "qrc: ")
	switch {
	case err == nil:
		return picture.Bytes(), nil
	case ctx.Err() != nil:
		return nil, fmt.Errorf("qrc gave no answer within %s", patience)
	case words != "":
		return nil, errors.New(words)
	default:
		return nil, fmt.Errorf("qrc: %w", err)
	}
}
