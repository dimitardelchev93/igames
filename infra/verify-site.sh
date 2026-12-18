#!/usr/bin/env bash
set -euo pipefail
url=${1:?Expected base URL}
revision=${2:-}
work=$(mktemp -d)
trap 'rm -f "$work/headers" "$work/html" "$work/health"; rmdir "$work"' EXIT
curl_args=(--fail --silent --show-error --connect-timeout 5 --max-time 20 --retry 5 --retry-all-errors --retry-delay 4)
curl "${curl_args[@]}" -D "$work/headers" -o "$work/html" "$url/"
grep -q 'Casino Games' "$work/html"
if [[ -n "$revision" ]]; then
  [[ "$revision" =~ ^[0-9a-f]{40}$ ]]
  tr -d '\r' < "$work/headers" | grep -Fix "x-igames-revision: $revision"
fi
curl "${curl_args[@]}" -o "$work/health" "$url/api/health"
python3 -I - "$work/health" <<'PY'
import json, sys
with open(sys.argv[1]) as source:
    if json.load(source).get("status") != "ok":
        raise SystemExit("Unhealthy response")
PY
echo 'Checked the catalogue shell and health endpoint.'
