#!/usr/bin/env bash
# Check GitHub Pages sources (static web v1) are intact. Run from repo root.
set -euo pipefail
fail=0
for f in index.html app/index.html web/index.html .nojekyll; do
  [ -f "$f" ] || { echo "MISSING: $f" >&2; fail=1; }
done
# Root redirect must be relative (no leading slash), or Pages project sites break.
if grep -Eq '(href|url|location)[^>]*["'"'"'=]/[a-z]' index.html; then
  echo "index.html has an absolute path; use a relative one" >&2; fail=1
fi
grep -q 'app/' index.html || { echo "index.html does not point to app/" >&2; fail=1; }
[ "$fail" -eq 0 ] && echo "OK: pages sources intact"
exit "$fail"
