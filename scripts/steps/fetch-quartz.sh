#!/usr/bin/env bash
# Step 1: check out Quartz at the commit pinned in site.env and install its dependencies.
#
# The checkout is reused between local runs and only refetched when QUARTZ_REF changes.
# Dependencies are installed with `npm ci`, i.e. exactly the versions of Quartz's own
# package-lock.json, so the build never resolves new package versions on its own.
set -euo pipefail
source "$(dirname "$0")/../lib/common.sh"

QUARTZ_DIR="$BUILD_DIR/quartz"

current_ref() { git -C "$QUARTZ_DIR" rev-parse HEAD 2>/dev/null || true; }

if [ "$(current_ref)" != "$QUARTZ_REF" ]; then
  log "Fetching Quartz $QUARTZ_REF"
  rm -rf "$QUARTZ_DIR"
  git init -q "$QUARTZ_DIR"
  git -C "$QUARTZ_DIR" remote add origin "$QUARTZ_REPO"
  git -C "$QUARTZ_DIR" fetch -q --depth 1 origin "$QUARTZ_REF"
  git -C "$QUARTZ_DIR" -c advice.detachedHead=false checkout -q FETCH_HEAD
  [ "$(current_ref)" = "$QUARTZ_REF" ] || fail "Quartz checkout does not match QUARTZ_REF"
  rm -rf "$QUARTZ_DIR/node_modules"
fi

if [ ! -d "$QUARTZ_DIR/node_modules" ]; then
  log "Installing Quartz dependencies (npm ci)"
  (cd "$QUARTZ_DIR" && npm ci --no-audit --no-fund)
fi
