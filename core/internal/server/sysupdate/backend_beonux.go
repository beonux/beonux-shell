package sysupdate

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os/exec"
	"strings"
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
func (beonuxBackend) DisplayName() string                { return "beonux" }
func (beonuxBackend) Repo() RepoKind                     { return RepoSystem }
func (beonuxBackend) NeedsAuth() bool                    { return true }
func (beonuxBackend) RunsInTerminal() bool               { return true }
func (beonuxBackend) IsAvailable(_ context.Context) bool { return commandExists("beonux-update") }

func (beonuxBackend) CheckUpdates(ctx context.Context) ([]Package, error) {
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
	if reply.Data[0] == "" {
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

func (b beonuxBackend) Upgrade(ctx context.Context, opts UpgradeOptions, onLine func(string)) error {
	if !BackendHasTargets(b, opts.Targets, opts.IncludeAUR, opts.IncludeFlatpak) {
		return nil
	}
	argv := []string{"beonux-update", "--try-once"}
	if opts.DryRun {
		return Run(ctx, append(argv, "--dry-run"), RunOptions{OnLine: onLine, AttachStdio: opts.AttachStdio})
	}
	if opts.AttachStdio {
		return Run(ctx, argv, RunOptions{OnLine: onLine, AttachStdio: true})
	}
	term := findTerminal(opts.Terminal)
	if term == "" {
		return errors.New("no terminal found (pick one in Settings)")
	}
	return Run(ctx, wrapInTerminal(term, "beonux update", strings.Join(argv, " "), opts.TerminalArgs), RunOptions{OnLine: onLine})
}
