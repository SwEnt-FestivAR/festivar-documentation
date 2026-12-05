#!/usr/bin/env bash
# Step 4: copy this repository's site files over the Quartz checkout.
#
#   quartz.config.yaml  -> the site configuration (extends Quartz's default)
#   quartz/static/      -> logo and favicon, served under static/
#   quartz/styles/      -> custom.scss and the partials it imports
#
# Only these paths are copied: Quartz's own code is never modified.
set -euo pipefail
source "$(dirname "$0")/../lib/common.sh"

QUARTZ_DIR="$BUILD_DIR/quartz"

log "Applying site config, static files and styles"
cp "$ROOT/quartz.config.yaml" "$QUARTZ_DIR/quartz.config.yaml"
cp -R "$ROOT/quartz/static/." "$QUARTZ_DIR/quartz/static/"
cp -R "$ROOT/quartz/styles/." "$QUARTZ_DIR/quartz/styles/"
