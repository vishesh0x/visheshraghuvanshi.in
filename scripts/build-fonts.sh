#!/usr/bin/env bash
# The script makes the small self-hosted font files in public/fonts.
# Requirements: Python 3 with fonttools and brotli.
#   python3 -m pip install fonttools brotli
# Source fonts: Fontsource packages (SIL OFL 1.1).
#   npm i --no-save @fontsource/shrikhand @fontsource-variable/anek-latin
#
# The script makes 2 files:
#   display: Shrikhand, 1 weight. Its shapes come from Gujarati sign lettering.
#   ui: Anek Latin, weight 400 to 800, width 100.
# Each file has the Latin character set only.
# A modified font gets a new family name (Journal Display and Journal UI).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${1:-$ROOT/node_modules}"
OUT="$ROOT/public/fonts"
VERSION="v2"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"
D="$SRC/@fontsource/shrikhand/files/shrikhand-latin-400-normal.woff2"
U="$SRC/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2"
fonttools ttLib.woff2 decompress "$D" -o "$TMP/display.ttf"
fonttools varLib.instancer "$U" wght=400:800 wdth=100 -o "$TMP/ui.ttf"
python3 - "$TMP" <<'PY'
import sys
from fontTools.ttLib import TTFont
tmp = sys.argv[1]
for key, family in {'display': 'Journal Display', 'ui': 'Journal UI'}.items():
    path = f'{tmp}/{key}.ttf'
    font = TTFont(path)
    full = f'{family} Regular'
    for record in list(font['name'].names):
        if record.nameID in (1, 16):
            record.string = family
        elif record.nameID in (2, 17):
            record.string = 'Regular'
        elif record.nameID in (3, 4):
            record.string = full
        elif record.nameID == 6:
            record.string = full.replace(' ', '')
    font.save(path)
PY
UNICODES="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
for key in display ui; do
  pyftsubset "$TMP/$key.ttf" --unicodes="$UNICODES" --layout-features='*' \
    --flavor=woff2 --output-file="$OUT/$key-$VERSION.woff2"
done
ls -la "$OUT"
