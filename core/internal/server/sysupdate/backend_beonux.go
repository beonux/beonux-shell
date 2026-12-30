package sysupdate

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

const beonuxHelper = "/usr/libexec/beonux-settings-helper"

// A test puts its own here.
var (
	sysupdateDir = "/usr/lib/sysupdate.d"
	// beonux-upgrade notes here which version did not pass its trial on this
	// computer: the version on the first line, the reason on the second.
	failedVersionFile = "/var/lib/beonux/failed-version"
)

var (
	errNoRelease = errors.New("no version has been released yet")
	errOffline   = errors.New("the update server could not be reached")
)

func init() {
	// Registered before pacman (files initialise in name order): /usr is read-only
	// on a beonux image, and a whole new version replaces it.
	RegisterSystemBackend(func() Backend { return beonuxBackend{} })
}

// beonuxBackend updates the system image. systemd-sysupdated looks for new
// versions without a password; beonux-update installs one for a single trial.
type beonuxBackend struct{}

func (beonuxBackend) ID() string                         { return "beonux" }
func (beonuxBackend) DisplayName() string                { return "Beonux" }
func (beonuxBackend) Repo() RepoKind                     { return RepoSystem }
func (beonuxBackend) NeedsAuth() bool                    { return true }
func (beonuxBackend) RunsInTerminal() bool               { return false }
func (beonuxBackend) IsAvailable(_ context.Context) bool { return commandExists("beonux-update") }

func (beonuxBackend) CheckUpdates(ctx context.Context) ([]Package, error) {
	// systemd-sysupdated answers after half a minute when it cannot read the list,
	// and the source itself at once.
	if source := releaseSource(sysupdateDir); source != "" {
		if err := askSource(ctx, source); err != nil {
			return nil, err
		}
	}
	// updatectl exits with 0 even when the check failed; busctl does not.
	out, err := exec.CommandContext(ctx, "busctl", "--json=short", "--timeout=60", "call",
		"org.freedesktop.sysupdate1", "/org/freedesktop/sysupdate1/target/host",
		"org.freedesktop.sysupdate1.Target", "CheckNew").Output()
	if err != nil {
		reason := err.Error()
		if exit, ok := errors.AsType[*exec.ExitError](err); ok {
			reason = strings.TrimSpace(string(exit.Stderr))
		}
		return nil, fmt.Errorf("the list of beonux versions could not be read (%s)", reason)
	}
	var reply struct {
		Data []string `json:"data"`
	}
	if err := json.Unmarshal(out, &reply); err != nil || len(reply.Data) != 1 {
		return nil, errors.New("the answer of systemd-sysupdated was not understood")
	}
	if reply.Data[0] == "" || reply.Data[0] == failedVersion(failedVersionFile) {
		return nil, nil
	}
	return []Package{{
		Name:        "beonux",
		Repo:        RepoSystem,
		Backend:     "beonux",
		FromVersion: osReleaseValue("IMAGE_VERSION"),
		ToVersion:   reply.Data[0],
		NeedsReboot: true,
	}}, nil
}

// failedVersion is the version that did not start well here, and is not offered
// again. A computer without a note has none.
func failedVersion(path string) string {
	note, err := os.ReadFile(path)
	if err != nil {
		return ""
	}
	version, _, _ := strings.Cut(string(note), "\n")
	return version
}

// releaseSource is the address the image takes its versions from.
func releaseSource(dir string) string {
	files, _ := filepath.Glob(filepath.Join(dir, "*.transfer"))
	for _, file := range files {
		body, err := os.ReadFile(file)
		if err != nil {
			continue
		}
		for line := range strings.Lines(string(body)) {
			if url, ok := strings.CutPrefix(strings.TrimSpace(line), "Path=http"); ok {
				return "http" + url
			}
		}
	}
	return ""
}

// askSource tells whether there is a release at all. systemd-sysupdated gives one
// error for everything. GitHub redirects to the newest release and answers 404
// without a redirect when there is none.
func askSource(ctx context.Context, source string) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodHead, source+"/SHA256SUMS", nil)
	if err != nil {
		return err
	}
	client := &http.Client{
		Timeout:       20 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("%w: %v", errOffline, err)
	}
	resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		return errNoRelease
	}
	return nil
}

func (b beonuxBackend) Upgrade(ctx context.Context, opts UpgradeOptions, onLine func(string)) error {
	if !BackendHasTargets(b, opts.Targets, opts.IncludeAUR, opts.IncludeFlatpak) {
		return nil
	}
	argv := []string{"beonux-update", "--try-once"}
	if opts.DryRun {
		argv = append(argv, "--dry-run")
	}
	if opts.DryRun || opts.AttachStdio {
		return Run(ctx, argv, RunOptions{OnLine: onLine, AttachStdio: opts.AttachStdio})
	}
	// The dialog for the password comes from polkit. The helper of System Settings
	// takes a few fixed words only, and its last line says why it failed.
	reason := ""
	err := Run(ctx, []string{"pkexec", beonuxHelper, "version", "try"}, RunOptions{OnLine: func(line string) {
		reason = line
		if onLine != nil {
			onLine(line)
		}
	}})
	if err != nil && reason != "" {
		return fmt.Errorf("%s (%w)", reason, err)
	}
	return err
}
