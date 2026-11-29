#!/usr/bin/env bash
# The web bundle must never contain a Supabase service-role / secret key. Run after `expo export`.
set -euo pipefail
dir="${1:-apps/mobile/dist}"
[ -d "$dir" ] || { echo "no $dir; build first" >&2; exit 1; }
# Only real key shapes count (the app's own guard code mentions the words): a long sb_secret_ token, or a JWT.
if grep -rEl 'sb_secret_[A-Za-z0-9_-]{20,}|eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}' "$dir"; then
  echo "SECRET MARKER FOUND in $dir" >&2; exit 1
fi
echo "OK: no secret markers in $dir"
