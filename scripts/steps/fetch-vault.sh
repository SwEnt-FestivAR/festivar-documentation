#!/usr/bin/env bash
# Step 2: get a fresh, read-only copy of the Obsidian vault.
#
# The FestivAR repository is cloned with its full commit history (the dates of each
# note are read from it, see scripts/content/steps/dates.mjs) but without file contents outside the
# vault folder (partial clone + sparse checkout), so the clone stays small.
# The clone is deleted and recloned on every run, so it always matches the remote branch.
set -euo pipefail
source "$(dirname "$0")/../lib/common.sh"

CLONE_DIR="$BUILD_DIR/vault"

log "Cloning $VAULT_REPO ($VAULT_BRANCH), folder $VAULT_DIR"
rm -rf "$CLONE_DIR"
git clone -q --filter=blob:none --no-checkout --branch "$VAULT_BRANCH" "$VAULT_REPO" "$CLONE_DIR"
# Cone mode takes a plain folder name (a leading "/" would be rewritten by Git Bash on Windows).
git -C "$CLONE_DIR" sparse-checkout set --cone "$VAULT_DIR"
git -C "$CLONE_DIR" checkout -q "$VAULT_BRANCH"

[ -d "$CLONE_DIR/$VAULT_DIR" ] || fail "$VAULT_DIR not found in $VAULT_REPO"
log "Vault at commit $(git -C "$CLONE_DIR" rev-parse --short HEAD)"
