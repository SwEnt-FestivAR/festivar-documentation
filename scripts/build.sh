#!/usr/bin/env bash
# Builds the site into .build/public. Used both locally and by the GitHub Actions workflow.
#
#   scripts/build.sh           build once
#   scripts/build.sh --serve   build, then serve on http://localhost:8080 and rebuild on change
#
# Steps (each one is its own script in scripts/steps/):
#   1. fetch-quartz   pinned Quartz checkout + npm ci
#   2. fetch-vault    fresh clone of the FestivAR vault
#   3. prepare        assemble content/ of this repository and the vault into .build/content,
#                     fix the notes, draw diagrams, generate card pages (scripts/content/)
#   4. apply-overlay  copy config, logo and styles into Quartz
#   5. quartz build
set -euo pipefail
source "$(dirname "$0")/lib/common.sh"

STEPS="$ROOT/scripts/steps"
QUARTZ_DIR="$BUILD_DIR/quartz"
CONTENT_DIR="$BUILD_DIR/content"
OUTPUT_DIR="$BUILD_DIR/public"

bash "$STEPS/fetch-quartz.sh"
bash "$STEPS/fetch-vault.sh"

log "Preparing content"
node "$ROOT/scripts/content/prepare.mjs" \
  --site "$ROOT/content" \
  --vault-repo "$BUILD_DIR/vault" \
  --vault-folder "$VAULT_DIR" \
  --repo "$ROOT" \
  --out "$CONTENT_DIR"

bash "$STEPS/apply-overlay.sh"

cd "$QUARTZ_DIR"
# Links this repository's own plugins (plugins/) into Quartz. The default plugins ship
# with Quartz as npm packages, already installed by `npm ci`.
log "Installing site plugins"
npx quartz plugin install

log "Building site into $OUTPUT_DIR"
rm -rf "$OUTPUT_DIR"
npx quartz build --directory "$CONTENT_DIR" --output "$OUTPUT_DIR" "$@"
