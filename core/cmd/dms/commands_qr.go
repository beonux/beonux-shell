package main

import (
	"fmt"
	"io"
	"os"
	"strings"

	"github.com/duxlabs-dev/dux-go/ipc"
	"github.com/duxlabs-dev/dux-shell/core/internal/qrcode"
	"github.com/mattn/go-isatty"
	"github.com/spf13/cobra"
)

var (
	qrEcc         string
	qrVersion     int
	qrOutput      string
	qrStdout      bool
	qrClipboard   bool
	qrCopyText    bool
	qrRender      bool
	qrNoRender    bool
	qrSize        int
	qrFg          string
	qrBg          string
	qrTransparent bool
	qrShape       string
	qrLogo        string

	qrWifiPassword string
	qrWifiSecurity string
	qrWifiHidden   bool

	// privateCopy keeps what is copied out of the history of the clipboard.
	privateCopy bool
)

var qrCmd = &cobra.Command{
	Use:   "qr [text]",
	Short: "Generate QR codes",
	Long: `Generate a QR code from text, stdin, or a WiFi network.

By default the code is rendered to the terminal when stdout is a TTY, or
written as PNG bytes to stdout when piped. Use flags to also copy to the
clipboard, save a PNG, or tune encoding and colors.

Input:
  dms qr "https://example.com"     # encode an argument
  echo -n "data" | dms qr          # encode stdin
  dms qr -                         # encode stdin explicitly

Output (combine freely):
  dms qr "text" --clipboard        # copy PNG image to clipboard
  dms qr "text" --copy-text        # copy the source text to clipboard
  dms qr "text" -o code.png        # save a PNG file
  dms qr "text" > code.png         # PNG to stdout (piped)
  dms qr "text" --render           # force terminal render

Encoding & style:
  --ecc L|M|Q|H                    # error correction (default M)
  --qr-version 10                  # no smaller symbol than this (1-40)
  --size 800 --fg '#000' ...       # width of the PNG in pixels, and colors
  --shape circle                   # round modules
  --logo icon.png                  # center logo (takes the --ecc it needs)

WiFi:
  dms qr wifi MySSID               # pull the saved secret from the shell
  dms qr wifi MySSID -p -          # read the password from stdin

A code can hold a password, so no copy of it stays in the clipboard history,
and only you can read a file made with -o.`,
	Args: cobra.ArbitraryArgs,
	Run:  runQR,
}

var qrWifiCmd = &cobra.Command{
	Use:   "wifi <ssid>",
	Short: "Generate a WiFi QR code",
	Long: `Generate a QR code that joins a WiFi network when scanned.

With --password the code is built entirely offline. Without it, the saved
credentials are fetched from the running DMS shell (like the network panel).

Use "--password -" and type or pipe the password: one that stands on the
command line shows in the list of programs and stays in the history.`,
	Args: cobra.ExactArgs(1),
	Run:  runQRWifi,
}

func init() {
	qrCmd.PersistentFlags().StringVar(&qrEcc, "ecc", "", "Error correction level: L, M, Q, H (default M, or what --logo needs)")
	qrCmd.PersistentFlags().IntVar(&qrVersion, "qr-version", 0, "No smaller QR symbol than this version, 1-40 (0 = auto)")
	qrCmd.PersistentFlags().StringVarP(&qrOutput, "output", "o", "", "Write a PNG to this file")
	qrCmd.PersistentFlags().BoolVar(&qrStdout, "stdout", false, "Write PNG bytes to stdout")
	qrCmd.PersistentFlags().BoolVar(&qrClipboard, "clipboard", false, "Copy the PNG image to the clipboard")
	qrCmd.PersistentFlags().BoolVar(&qrCopyText, "copy-text", false, "Copy the source text to the clipboard")
	qrCmd.PersistentFlags().BoolVar(&qrRender, "render", false, "Force terminal rendering")
	qrCmd.PersistentFlags().BoolVar(&qrNoRender, "no-render", false, "Never render to the terminal")
	qrCmd.PersistentFlags().IntVar(&qrSize, "size", 0, "Width of the PNG in pixels, 1-4096 (0 = 512)")
	qrCmd.PersistentFlags().StringVar(&qrFg, "fg", "", "Dark module color (#RGB or #RRGGBB)")
	qrCmd.PersistentFlags().StringVar(&qrBg, "bg", "", "Light module color (#RGB or #RRGGBB)")
	qrCmd.PersistentFlags().BoolVar(&qrTransparent, "transparent", false, "Transparent PNG background")
	qrCmd.PersistentFlags().StringVar(&qrShape, "shape", "square", "PNG module shape (square, circle)")
	qrCmd.PersistentFlags().StringVar(&qrLogo, "logo", "", "Center a PNG/JPEG logo on the PNG output")

	qrWifiCmd.Flags().StringVarP(&qrWifiPassword, "password", "p", "", "WiFi password (offline build), - reads it from stdin")
	qrWifiCmd.Flags().StringVar(&qrWifiSecurity, "security", "WPA", "Security type (WPA, WEP, nopass)")
	qrWifiCmd.Flags().BoolVar(&qrWifiHidden, "hidden", false, "Mark the network as hidden")

	qrCmd.AddCommand(qrWifiCmd)
}

func runQR(cmd *cobra.Command, args []string) {
	text := strings.Join(args, " ")
	if text == "" || text == "-" {
		text = stdinText()
	}
	if text == "" {
		fatalf("Error: no input (provide text, pipe stdin, or use a subcommand)")
	}
	emitQR(text)
}

func stdinText() string {
	data, err := io.ReadAll(os.Stdin)
	if err != nil {
		fatalf("Error reading stdin: %v", err)
	}
	return strings.TrimRight(string(data), "\n")
}

func runQRWifi(cmd *cobra.Command, args []string) {
	ssid := args[0]
	if qrWifiPassword == "-" {
		qrWifiPassword = stdinText()
	}
	if qrWifiPassword != "" || strings.EqualFold(qrWifiSecurity, "nopass") {
		emitQR(qrcode.WiFiString(qrWifiSecurity, ssid, qrWifiPassword, qrWifiHidden))
		return
	}

	content, err := fetchWifiQRContent(ssid)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error: %v\n", err)
		fmt.Fprintln(os.Stderr, "Hint: pass --password to build the code without the shell.")
		os.Exit(1)
	}
	if qrWifiHidden {
		content = strings.TrimSuffix(content, ";") + "H:true;;"
	}
	emitQR(content)
}

func emitQR(text string) {
	privateCopy = true
	renderTerm := shouldRenderTerminal()
	toStdout := pngToStdout(renderTerm)

	if toStdout || qrOutput != "" || qrClipboard {
		emitPNG(renderQR(text, "png"), toStdout)
	}
	if qrCopyText {
		copyQRText(text)
	}
	if !renderTerm {
		return
	}
	dst := os.Stdout
	if toStdout {
		dst = os.Stderr
	}
	dst.Write(renderQR(text, "terminal"))
}

// Nobody has named a place for the code, so the picture goes where the output goes.
func pngToStdout(renderTerm bool) bool {
	return qrStdout || (!renderTerm && qrOutput == "" && !qrClipboard && !qrCopyText)
}

func copyQRText(text string) {
	if err := copyDataToClipboard([]byte(text), "text/plain;charset=utf-8"); err != nil {
		fatalf("Error copying text: %v", err)
	}
}

func renderQR(text, format string) []byte {
	out, err := qrcode.Render(text, qrOptions(format))
	if err != nil {
		fatalf("Error encoding QR: %v", err)
	}
	return out
}

func emitPNG(png []byte, toStdout bool) {
	if qrOutput != "" {
		if err := os.WriteFile(qrOutput, png, 0o600); err != nil {
			fatalf("Error writing file: %v", err)
		}
		fmt.Fprintln(os.Stderr, qrOutput)
	}
	if toStdout {
		os.Stdout.Write(png)
	}
	if qrClipboard {
		if err := copyDataToClipboard(png, "image/png"); err != nil {
			fatalf("Error copying image: %v", err)
		}
	}
}

func shouldRenderTerminal() bool {
	switch {
	case qrNoRender:
		return false
	case qrRender:
		return true
	case qrStdout, qrOutput != "", qrClipboard, qrCopyText:
		return false
	default:
		return isatty.IsTerminal(os.Stdout.Fd())
	}
}

func qrOptions(format string) qrcode.Options {
	o := qrcode.Options{Format: format, Level: qrEcc, LeastVersion: qrVersion, Ink: qrFg, Paper: qrBg}
	if format == "terminal" {
		return o
	}
	o.Size, o.Shape, o.Logo = qrSize, qrShape, qrLogo
	if qrTransparent {
		o.Paper = "none"
	}
	return o
}

func fatalf(format string, args ...any) {
	fmt.Fprintf(os.Stderr, format+"\n", args...)
	os.Exit(1)
}

func fetchWifiQRContent(ssid string) (string, error) {
	resp, err := sendServerRequest(ipc.Request{
		ID:     1,
		Method: "network.qrcode-content",
		Params: map[string]any{"ssid": ssid},
	})
	if err != nil {
		return "", err
	}
	if resp.Error != "" {
		return "", fmt.Errorf("%s", resp.Error)
	}
	if resp.Result == nil {
		return "", fmt.Errorf("empty response")
	}
	content, ok := (*resp.Result).(string)
	if !ok {
		return "", fmt.Errorf("unexpected response format")
	}
	return content, nil
}
