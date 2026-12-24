#!/usr/bin/env bash
# Build index.html and check the syntax of its main script
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
python3 parts/build.py
sed -n '/<script type="module" id="main">/,/^<\/script>/p' index.html | sed '1d;$d' > "$tmp/main.mjs"
test -s "$tmp/main.mjs"
node --check "$tmp/main.mjs"
echo "ok: index.html $(wc -c < index.html) bytes"
