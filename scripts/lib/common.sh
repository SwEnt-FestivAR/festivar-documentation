# Shared helpers for the build scripts. Source it; do not run it.
#
# Defines:
#   ROOT       absolute path of this repository
#   BUILD_DIR  where everything fetched or generated goes (default: $ROOT/.build)
#   log, fail  output helpers
# and exports every KEY=value of site.env.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BUILD_DIR="${BUILD_DIR:-$ROOT/.build}"

log() { printf '\033[35m==>\033[0m %s\n' "$*"; }
fail() { printf '\033[31merror:\033[0m %s\n' "$*" >&2; exit 1; }

# Loads site.env. Only KEY=value lines are read, comments and blank lines are skipped,
# and nothing in the file is executed (it is parsed, not sourced).
load_site_env() {
  local line key value
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    case "$line" in '' | '#'*) continue ;; esac
    key="${line%%=*}"
    value="${line#*=}"
    [[ "$key" =~ ^[A-Z_][A-Z0-9_]*$ ]] || fail "site.env: invalid line: $line"
    export "$key=$value"
  done < "$ROOT/site.env"
}

load_site_env
mkdir -p "$BUILD_DIR"
