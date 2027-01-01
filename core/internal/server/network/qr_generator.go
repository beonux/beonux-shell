package network

import (
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"syscall"
	"time"

	"github.com/duxlabs-dev/dux-shell/core/internal/qrcode"
	"github.com/duxlabs-dev/dux-shell/core/internal/utils"
)

func generateTextQRCode(text string) (string, error) {
	path := textQRCodePath(text)
	return path, saveQRCodePNG(text, path)
}

// Write to a temp file and rename into place so the shell's Image never
// observes a partially written PNG.
func saveQRCodePNG(text, path string) error {
	png, err := qrcode.Render(text, qrcode.Options{Format: "png"})
	if err != nil {
		return fmt.Errorf("failed to create QR code: %w", err)
	}
	if err := utils.EnsurePrivateDir(filepath.Dir(path)); err != nil {
		return fmt.Errorf("failed to create QR code dir: %w", err)
	}
	tmpPath := path + ".tmp"
	f, err := os.OpenFile(tmpPath, os.O_WRONLY|os.O_CREATE|os.O_TRUNC|syscall.O_NOFOLLOW, 0o600)
	if err != nil {
		return fmt.Errorf("failed to create QR code file: %w", err)
	}
	_, err = f.Write(png)
	if closed := f.Close(); err == nil {
		err = closed
	}
	if err == nil {
		err = os.Rename(tmpPath, path)
	}
	if err != nil {
		os.Remove(tmpPath)
		return fmt.Errorf("failed to save QR code: %w", err)
	}
	return nil
}

// Paths are unique per generation, not per text: the window removes the
// picture before last, which may be one of the same text.
func textQRCodePath(text string) string {
	hash := fmt.Sprintf("%x", sha256.Sum256([]byte(text)))[:8]
	return filepath.Join(qrCodeDir(), fmt.Sprintf("text-%s-%d.png", hash, time.Now().UnixNano()))
}
