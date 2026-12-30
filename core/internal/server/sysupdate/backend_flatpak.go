package sysupdate

import (
	"context"
	"errors"
	"fmt"
	"os/exec"
	"strings"
)

func init() {
	RegisterOverlayBackend(func() Backend { return &flatpakBackend{} })
}

type flatpakBackend struct{}

func (flatpakBackend) ID() string                         { return "flatpak" }
func (flatpakBackend) DisplayName() string                { return "Flatpak" }
func (flatpakBackend) Repo() RepoKind                     { return RepoFlatpak }
func (flatpakBackend) NeedsAuth() bool                    { return false }
func (flatpakBackend) RunsInTerminal() bool               { return false }
func (flatpakBackend) IsAvailable(_ context.Context) bool { return commandExists("flatpak") }

func (flatpakBackend) CheckUpdates(ctx context.Context) ([]Package, error) {
	// Without an app there is nothing to ask a store.
	installed := flatpakInstalled(ctx)
	if installed != nil && len(installed) == 0 {
		return nil, nil
	}
	// "flatpak update" would answer too, but with no update waiting it loads the catalogue of each store, 55 MB for Flathub.
	out, err := exec.CommandContext(ctx, "flatpak", "remote-ls", "--updates", "--columns=application,branch,name").Output()
	if err != nil {
		if exitErr, ok := errors.AsType[*exec.ExitError](err); ok {
			if msg := lastNonEmptyLine(string(exitErr.Stderr)); msg != "" {
				return nil, fmt.Errorf("flatpak remote-ls: %s", msg)
			}
		}
		return nil, err
	}
	return parseFlatpakUpdates(string(out), installed), nil
}

type flatpakInstalledEntry struct {
	version string
	branch  string
}

// The apps of the person and of the system. Nil when flatpak cannot say.
func flatpakInstalled(ctx context.Context) map[string]flatpakInstalledEntry {
	m, system := flatpakListInstalled(ctx, false), flatpakListInstalled(ctx, true)
	if m == nil {
		return system
	}
	for k, v := range system {
		if _, exists := m[k]; !exists {
			m[k] = v
		}
	}
	return m
}

func flatpakListInstalled(ctx context.Context, system bool) map[string]flatpakInstalledEntry {
	args := []string{"flatpak", "list", "--columns=application,version,branch"}
	if system {
		args = append(args, "--system")
	}
	out, err := exec.CommandContext(ctx, args[0], args[1:]...).Output()
	if err != nil {
		return nil
	}
	m := make(map[string]flatpakInstalledEntry)
	for line := range strings.SplitSeq(string(out), "\n") {
		if line == "" {
			continue
		}
		fields := strings.Split(line, "\t")
		if len(fields) == 0 || fields[0] == "" {
			continue
		}
		appID := fields[0]
		entry := flatpakInstalledEntry{}
		if len(fields) > 1 {
			entry.version = fields[1]
		}
		if len(fields) > 2 {
			entry.branch = fields[2]
		}
		key := appID
		if entry.branch != "" {
			key = appID + "//" + entry.branch
		}
		m[key] = entry
	}
	return m
}

func (flatpakBackend) Upgrade(ctx context.Context, opts UpgradeOptions, onLine func(string)) error {
	if opts.DryRun {
		return Run(ctx, []string{"flatpak", "update", "--no-deploy", "-y"}, RunOptions{OnLine: onLine})
	}
	if !BackendHasTargets(flatpakBackend{}, opts.Targets, opts.IncludeAUR, opts.IncludeFlatpak) {
		return nil
	}
	return Run(ctx, flatpakUpgradeArgv(opts), RunOptions{OnLine: onLine})
}

func flatpakUpgradeArgv(opts UpgradeOptions) []string {
	argv := []string{"flatpak", "update", "-y", "--noninteractive"}
	if len(opts.Ignored) == 0 {
		return argv
	}
	// No exclude flag; update the already-filtered refs explicitly.
	for _, p := range opts.Targets {
		if p.Repo == RepoFlatpak && p.Ref != "" {
			argv = append(argv, p.Ref)
		}
	}
	return argv
}

// One line for each update: "<app ID>\t<branch>\t<name>".
func parseFlatpakUpdates(text string, installed map[string]flatpakInstalledEntry) []Package {
	var pkgs []Package
	seen := make(map[string]bool)
	for line := range strings.SplitSeq(text, "\n") {
		fields := strings.Split(strings.TrimSpace(line), "\t")
		if len(fields) < 2 || fields[0] == "" {
			continue
		}
		ref := fields[0] + "//" + fields[1]
		if seen[ref] {
			continue
		}
		seen[ref] = true
		name := fields[0]
		if len(fields) > 2 && fields[2] != "" {
			name = fields[2]
		}
		pkgs = append(pkgs, Package{
			Name:        name,
			Repo:        RepoFlatpak,
			Backend:     "flatpak",
			FromVersion: installed[ref].version,
			Ref:         ref,
		})
	}
	return pkgs
}
