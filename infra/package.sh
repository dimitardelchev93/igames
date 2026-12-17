#!/usr/bin/env bash
# Stage only the result of a clean deployment build.
set -euo pipefail
out=${1:?Pass an empty output directory}
test -f .next/standalone/server.js
test -d .next/static
mkdir -p "$out"
mkdir "$out/bundle"
cp -a .next/standalone/. "$out/bundle/"
mkdir -p "$out/bundle/.next/static" "$out/bundle/public"
cp -a .next/static/. "$out/bundle/.next/static/"
if [[ -d public ]]; then cp -a public/. "$out/bundle/public/"; fi
# Reject any local config, private material or links out of the bundle.
if find "$out/bundle" \( -type l -o -name '.env*' -o -name .local -o -name .git -o -name .claude -o -name '*.key' -o -name '*.pem' -o -name '*.sqlite*' -o -name '*.fig' \) -print -quit | grep -q .; then
  echo 'Unexpected private file or symlink in standalone output' >&2
  exit 1
fi
tar --hard-dereference -C "$out" -czf "$out/release.tar.gz" bundle
