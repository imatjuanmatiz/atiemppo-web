#!/bin/bash
# Ejecutar en INSIGNIA después de recibir el paquete diario.
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
python3 -B _tools/radar_diario.py
[[ "${1:-}" == "--publicar" ]] || exit 0
file=_includes/radar-diario.html
api="repos/imatjuanmatiz/atiemppo-web/contents/$file"
sha=$(gh api "$api?ref=main" --jq .sha)
[[ "$(git hash-object "$file")" != "$sha" ]] || exit 0
old=$(gh api "$api?ref=main" --jq .content | base64 -D | grep -o 'data-date="[0-9-]*"' | head -1)
new=$(grep -o 'data-date="[0-9-]*"' "$file" | head -1)
[[ -n "$old" && "$old" < "$new" ]] || exit 1
gh api -X PUT "$api" -f branch=main -f sha="$sha" -f message="Actualiza la agenda agregada de DIMAR" -f content="$(base64 < "$file")" --jq .commit.sha
