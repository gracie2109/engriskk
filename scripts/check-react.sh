#!/usr/bin/env bash
# Fail if more than one copy of react is installed (common monorepo + RN bug).
set -euo pipefail
copies=$({ find node_modules apps/*/node_modules packages/*/node_modules -maxdepth 2 -path '*/react/package.json' 2>/dev/null || true; } | wc -l)
if [ "$copies" -gt 1 ]; then
  echo "Found $copies copies of react:" >&2
  npm ls react >&2 || true
  exit 1
fi
echo "OK: single copy of react"
