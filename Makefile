# Root Makefile for Dux Modular Shell (DMS)
# Orchestrates building, installation, and systemd management

# Build configuration
BINARY_NAME=dms
CORE_DIR=core
BUILD_DIR=$(CORE_DIR)/bin
PREFIX ?= /usr/local
INSTALL_DIR=$(DESTDIR)$(PREFIX)/bin
DATA_DIR=$(DESTDIR)$(PREFIX)/share
ICON_DIR=$(DATA_DIR)/icons/hicolor/scalable/apps

# systemd reads user services from here for /usr and for /usr/local.
SYSTEMD_USER_DIR=$(DESTDIR)$(PREFIX)/lib/systemd/user
MAN_DIR=$(DATA_DIR)/man/man1

SHELL_DIR=quickshell
QMLTESTRUNNER ?=
ASSETS_DIR=assets
APPLICATIONS_DIR=$(DATA_DIR)/applications
# polkit before 126 reads only /etc and /usr/share, so a /usr/local install goes to /etc
POLKIT_RULES_DIR ?= $(if $(filter /usr,$(PREFIX)),$(DATA_DIR),$(DESTDIR)/etc)/polkit-1/rules.d

# Embed the dux-qt-runtime when none is installed, so a plain `make` always starts.
# QTRUNTIME=0 or QTRUNTIME=1 forces either way.
QTRUNTIME ?= $(or $(QTBASE),$(if $(shell /sbin/ldconfig -p 2>/dev/null | grep -E 'libdux-qt-(runtime|base)\.so\.0'),0,1))
export QTRUNTIME

.PHONY: all build dev run clean lint-qml install install-bin install-completions install-man install-systemd install-icon install-desktop install-polkit check-install uninstall uninstall-bin uninstall-man uninstall-completions uninstall-systemd uninstall-icon uninstall-desktop uninstall-polkit help

all: build

build:
	@echo "Building $(BINARY_NAME)..."
	@$(MAKE) -C $(CORE_DIR) build
	@echo "Build complete"

dev:
	@$(MAKE) -C $(CORE_DIR) dev

run: dev beonux-shell
	@$(BUILD_DIR)/$(BINARY_NAME) run -c $(CURDIR)/build/shell

clean:
	@echo "Cleaning build artifacts..."
	@$(MAKE) -C $(CORE_DIR) clean
	@echo "Clean complete"

lint-qml:
	@./quickshell/scripts/qmllint-entrypoints.sh

.PHONY: test-qml
test-qml:
	QMLTESTRUNNER="$(QMLTESTRUNNER)" python3 quickshell/tests/run-qml.py

.PHONY: update-common update-qtruntime update-go
update-common:
	git submodule update --remote --merge dux-qml-common
	nix --extra-experimental-features 'nix-command flakes' flake update dank-qml-common

update-qtruntime:
	git submodule update --remote --merge dux-qt-runtime
	nix --extra-experimental-features 'nix-command flakes' flake update dux-qt-runtime

DUX_GO_MODULES ?= dux-icons dux-go

# GOWORK=off so a local go.work never leaks checkout paths into go.mod/go.sum.
update-go:
	cd core && GOWORK=off GOPROXY=direct go get $(addprefix github.com/duxlabs-dev/,$(addsuffix @master,$(DUX_GO_MODULES)))
	cd core && GOWORK=off go mod tidy

# Installation targets
install-bin:
	@echo "Installing $(BINARY_NAME) to $(INSTALL_DIR)..."
	@install -D -m 755 $(BUILD_DIR)/$(BINARY_NAME) $(INSTALL_DIR)/$(BINARY_NAME)
	@echo "Binary installed"

install-completions:
	@echo "Installing shell completions..."
	@mkdir -p $(DATA_DIR)/bash-completion/completions
	@mkdir -p $(DATA_DIR)/zsh/site-functions
	@mkdir -p $(DATA_DIR)/fish/vendor_completions.d
	@$(BUILD_DIR)/$(BINARY_NAME) completion bash > $(DATA_DIR)/bash-completion/completions/dms
	@$(BUILD_DIR)/$(BINARY_NAME) completion zsh > $(DATA_DIR)/zsh/site-functions/_dms
	@$(BUILD_DIR)/$(BINARY_NAME) completion fish > $(DATA_DIR)/fish/vendor_completions.d/dms.fish
	@echo "Shell completions installed"

install-man:
	@echo "Installing the manual page..."
	@mkdir -p $(MAN_DIR)
	@python3 scripts/manpage.py $(BUILD_DIR)/$(BINARY_NAME) > $(MAN_DIR)/dms.1
	@echo "Manual page installed"

install-systemd:
ifneq ($(shell uname),Linux)
	@echo "Skipping systemd user service (non-Linux); start the shell from your compositor config with 'dms run'"
else
	@echo "Installing systemd user service..."
	@mkdir -p $(SYSTEMD_USER_DIR)
	@sed 's|/usr/bin/dms|$(PREFIX)/bin/dms|g' $(ASSETS_DIR)/systemd/dms.service > $(SYSTEMD_USER_DIR)/dms.service
	@chmod 644 $(SYSTEMD_USER_DIR)/dms.service
	@echo "Systemd service installed to $(SYSTEMD_USER_DIR)/dms.service"
endif

# The two caches belong to the computer, so a package leaves them to whoever installs it.
install-icon:
	@echo "Installing icon..."
	@install -D -m 644 $(ASSETS_DIR)/dev.duxlabs.shell.svg $(ICON_DIR)/dev.duxlabs.shell.svg
	@rm -f $(ICON_DIR)/com.danklinux.dms.svg
	@test -n "$(DESTDIR)" || gtk-update-icon-cache -q $(DATA_DIR)/icons/hicolor 2>/dev/null || true
	@echo "Icon installed"

install-desktop:
	@echo "Installing desktop entries..."
	@install -D -m 644 $(ASSETS_DIR)/dms-open.desktop $(APPLICATIONS_DIR)/dms-open.desktop
	@install -D -m 644 $(ASSETS_DIR)/dev.duxlabs.shell.desktop $(APPLICATIONS_DIR)/dev.duxlabs.shell.desktop
	@install -D -m 644 $(ASSETS_DIR)/dev.duxlabs.shell.notepad.desktop $(APPLICATIONS_DIR)/dev.duxlabs.shell.notepad.desktop
	@rm -f $(APPLICATIONS_DIR)/com.danklinux.dms.desktop $(APPLICATIONS_DIR)/com.danklinux.dms.notepad.desktop
	@test -n "$(DESTDIR)" || update-desktop-database -q $(APPLICATIONS_DIR) 2>/dev/null || true
	@echo "Desktop entries installed"

install-polkit:
	@echo "Installing polkit rules..."
	@install -D -m 644 $(ASSETS_DIR)/polkit/dev.duxlabs.shell.rules $(POLKIT_RULES_DIR)/dev.duxlabs.shell.rules
	@echo "Polkit rules installed"

install: install-bin install-completions install-man install-systemd install-icon install-desktop install-polkit
	@echo ""
	@echo "Installation complete!"
	@echo ""
	@echo "Start it: systemctl --user enable --now dms"

# Uninstallation targets
uninstall-bin:
	@echo "Removing $(BINARY_NAME) from $(INSTALL_DIR)..."
	@rm -f $(INSTALL_DIR)/$(BINARY_NAME)
	@echo "Binary removed"

uninstall-man:
	@echo "Removing the manual page..."
	@rm -f "$(MAN_DIR)/dms.1"
	@echo "Manual page removed"

uninstall-completions:
	@echo "Removing shell completions..."
	@rm -f $(DATA_DIR)/bash-completion/completions/dms
	@rm -f $(DATA_DIR)/zsh/site-functions/_dms
	@rm -f $(DATA_DIR)/fish/vendor_completions.d/dms.fish
	@echo "Shell completions removed"

check-install:
	bash scripts/check-install.sh

uninstall-systemd:
	@echo "Removing systemd user service..."
	@rm -f $(SYSTEMD_USER_DIR)/dms.service
	@echo "Systemd service removed"
	@echo "Note: Stop/disable service manually if running: systemctl --user stop dms"

uninstall-icon:
	@echo "Removing icon..."
	@rm -f $(ICON_DIR)/dev.duxlabs.shell.svg
	@rm -f $(ICON_DIR)/com.danklinux.dms.svg
	@rm -f $(ICON_DIR)/danklogo.svg
	@test -n "$(DESTDIR)" || gtk-update-icon-cache -q $(DATA_DIR)/icons/hicolor 2>/dev/null || true
	@echo "Icon removed"

uninstall-desktop:
	@echo "Removing desktop entries..."
	@rm -f $(APPLICATIONS_DIR)/dms-open.desktop
	@rm -f $(APPLICATIONS_DIR)/dev.duxlabs.shell.desktop
	@rm -f $(APPLICATIONS_DIR)/dev.duxlabs.shell.notepad.desktop
	@rm -f $(APPLICATIONS_DIR)/com.danklinux.dms.desktop $(APPLICATIONS_DIR)/com.danklinux.dms.notepad.desktop
	@test -n "$(DESTDIR)" || update-desktop-database -q $(APPLICATIONS_DIR) 2>/dev/null || true
	@echo "Desktop entries removed"

uninstall-polkit:
	@echo "Removing polkit rules..."
	@rm -f $(POLKIT_RULES_DIR)/dev.duxlabs.shell.rules
	@echo "Polkit rules removed"

uninstall: uninstall-systemd uninstall-desktop uninstall-polkit uninstall-icon uninstall-completions uninstall-man uninstall-bin
	@echo ""
	@echo "Uninstallation complete!"

# Target assist
help:
	@echo "Available targets:"
	@echo ""
	@echo "Build:"
	@echo "  all (default)        - Build the DMS binary"
	@echo "  build                - Same as 'all'"
	@echo "                         embeds the dux-qt-runtime when none is installed (QTRUNTIME=0/1 to force)"
	@echo "  clean                - Clean build artifacts"
	@echo "  lint-qml             - Run qmllint on shell entrypoints using the Quickshell tooling VFS"
	@echo "  test-qml             - Run shell logic and Qt unit tests"
	@echo "  update-common        - Update the dux-qml-common submodule and flake input"
	@echo "  update-qtruntime     - Update the dux-qt-runtime submodule and flake input"
	@echo "  update-go            - Bump dux-icons and dux-go to master (DUX_GO_MODULES=... to pick)"
	@echo ""
	@echo "Install:"
	@echo "  install              - Build and install everything (requires sudo)"
	@echo "  install-bin          - Install only the binary"
	@echo "  install-completions  - Install only shell completions"
	@echo "  install-man          - Install only the manual page"
	@echo "  install-systemd      - Install only systemd service"
	@echo "  check-install        - Install into an empty folder and take it out again"
	@echo "  install-icon         - Install only icon"
	@echo "  install-desktop      - Install only desktop entry"
	@echo "  install-polkit       - Install only polkit rules"
	@echo ""
	@echo "Uninstall:"
	@echo "  uninstall            - Remove everything (requires sudo)"
	@echo "  uninstall-bin        - Remove only the binary"
	@echo "  uninstall-man        - Remove only the manual page"
	@echo "  uninstall-completions - Remove only shell completions"
	@echo "  uninstall-systemd    - Remove only systemd service"
	@echo "  uninstall-icon       - Remove only icon"
	@echo "  uninstall-desktop    - Remove only desktop entry"
	@echo "  uninstall-polkit     - Remove only polkit rules"
	@echo ""
	@echo "Usage:"
	@echo "  sudo make install              - Build and install DMS"
	@echo "  sudo make uninstall            - Remove DMS"
	@echo "  systemctl --user enable --now dms  - Enable and start service"


ICONS ?= build/icons
.PHONY: beonux-shell fetch check hooks latest
beonux-shell:
	python3 scripts/build.py

fetch:
	git submodule update --init --recursive
	sh scripts/fetch.sh

check: beonux-shell
	@python3 scripts/check-diagrams.py
	python3 scripts/check-readme.py
	python3 scripts/check-name.py
	python3 tests/check.py "$(ICONS)"
	python3 quickshell/tests/run-qml.py logic
	QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software $(or $(QMLTESTRUNNER),qmltestrunner) -input tests
	@$(MAKE) --no-print-directory hooks

# The hooks that GitHub runs as "Pre-commit Checks". The logic tests have run above, and the hash for Nix needs the network.
hooks:
	@tool=$$(command -v prek || command -v pre-commit) || { echo "The hooks did not run: install prek. GitHub runs them in any case."; exit 0; }; \
	SKIP=qml-tests,nix-vendor-hash "$$tool" run --all-files

# Let Qt load every file of the built shell. Needs quickshell and Xvfb.
.PHONY: load-shell
load-shell: beonux-shell
	python3 scripts/load_shell.py

latest:
	@set -e; for entry in duxlabs-dev/dux-shell:HEAD:upstream beonux/beonux-icons:refs/heads/feat/v0.0.1:icons; do \
		repo="$${entry%%:*}"; rest="$${entry#*:}"; ref="$${rest%%:*}"; lock="$${rest#*:}"; \
		head=$$(git ls-remote "https://github.com/$$repo.git" "$$ref"); \
		echo "$$repo:$$lock $$head"; test "$${head%%[[:space:]]*}" = "$$(cat "$$lock.lock")"; \
	done

.PHONY: verify-upstream
verify-upstream:
	@set -eu; revision=$$(cat upstream.lock); \
	git fetch --no-tags --no-write-fetch-head --depth=1 https://github.com/duxlabs-dev/dux-shell.git "$$revision"; \
	for module in dux-qml-common dux-qt-runtime; do \
		test "$$(git rev-parse "$$revision:$$module")" = "$$(git rev-parse "HEAD:$$module")" || \
		{ echo "Submodule differs from the reviewed Dux revision: $$module" >&2; exit 1; }; \
	done
	python3 scripts/licences.py check

.PHONY: demo capture-demo
DEMO_DIR ?= build/demo
capture-demo:
	DEMO_DIR="$(DEMO_DIR)" sh scripts/demo.sh

demo:
	sh scripts/render-demo.sh "$(DEMO_DIR)"

.PHONY: bench
bench:
	@python3 scripts/benchmark-shell.py

.PHONY: test
test: check
	@python3 -m unittest discover -s tests -v

.PHONY: coverage
coverage:
	@python3 scripts/coverage.py 100

# Our own Go code: no function gets harder to read, and the tests reach as much as before.
.PHONY: go-gates
go-gates:
	python3 scripts/go_complexity.py
	mkdir -p core/bin
	cd core && go test -coverprofile=bin/coverage.out ./...
	python3 scripts/go_coverage.py core/bin/coverage.out

.PHONY: lean
lean:
	@PATH="$$HOME/.elan/bin:$$PATH" bash -c 'cd proofs && lake build'

.PHONY: fuzz
fuzz:
	@scripts/fuzz.sh $(SECONDS_EACH)

.PHONY: check-docs
check-docs:
	@python3 scripts/check-readme.py
	@python3 -I scripts/check_links.py
	@# Pages that Dux Shell writes stay as they are, and so do its notes about its releases.
	@python3 -I scripts/check_form.py $(addprefix --except ,.agents core quickshell UPSTREAM.md docs/UPSTREAM-NOTES.md)
	@python3 -I scripts/check_dependencies.py
	@# Every name of a function or a test follows section 18 of the standards.
	@python3 -I scripts/check_names.py

.PHONY: sbom
sbom:
	@python3 scripts/sbom.py --verify
