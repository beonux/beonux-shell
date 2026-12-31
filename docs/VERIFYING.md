# Check who signed it

The owner signs what enters a release branch, with one of the SSH keys in [KEYS.asc](../KEYS.asc). A signed merge covers the commits below it, which may have no signature of their own. Compare the keys with the signing keys that GitHub gives for the owner:

```sh
curl -s https://api.github.com/users/sebastienrousseau/ssh_signing_keys
```

Then let git check a commit against the file:

```sh
git -c gpg.ssh.allowedSignersFile=KEYS.asc verify-commit HEAD
```

Good looks like `Good "git" signature for sebastienrousseau@users.noreply.github.com`.

Night branches (`night/…`) hold work in progress and are not signed.

## A release

There is none yet. Each release will have a signed tag, a file `SHA256SUMS`, and a statement by GitHub that says which commit and which workflow made the files:

```sh
git -c gpg.ssh.allowedSignersFile=KEYS.asc verify-tag v0.0.1
sha256sum -c SHA256SUMS
gh attestation verify beonux-shell-0.0.1.tar.gz --repo beonux/beonux-shell
```

The source has the same bytes for everybody who makes it from the same commit: `scripts/release.sh source`.
