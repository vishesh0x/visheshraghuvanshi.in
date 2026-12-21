#!/usr/bin/env bash
# The script makes the small self-hosted font files in public/fonts.
# Requirements: Python 3 with fonttools and brotli.
#   python3 -m pip install fonttools brotli
# Source fonts: Fontsource packages (SIL OFL 1.1).
#   npm i --no-save @fontsource-variable/bricolage-grotesque @fontsource-variable/source-serif-4
#
# The script makes 4 files:
#   display: Bricolage Grotesque, weight 800, width 75, optical size 96.
#   ui: Bricolage Grotesque, weight 400 to 700, width 100, optical size 14.
#   serif: Source Serif 4, weight 400 to 700, optical size 20.
#   serif-italic: Source Serif 4 italic, weight 400 to 600, optical size 20.
# Each file has the Latin character set only.
# The OFL does not let a modified font use a reserved font name.
# Thus the files get new family names (Journal Display and others).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${1:-$ROOT/node_modules/@fontsource-variable}"
OUT="$ROOT/public/fonts"
VERSION="v1"
TMP="$(mktemp -d)"
mkdir -p "$OUT"
B="$SRC/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2"
S="$SRC/source-serif-4/files/source-serif-4-latin-standard-normal.woff2"
SI="$SRC/source-serif-4/files/source-serif-4-latin-standard-italic.woff2"
fonttools varLib.instancer "$B" wght=800 wdth=75 opsz=96 --static -o "$TMP/display.ttf"
fonttools varLib.instancer "$B" wght=400:700 wdth=100 opsz=14 -o "$TMP/ui.ttf"
fonttools varLib.instancer "$S" wght=400:700 opsz=20 -o "$TMP/serif.ttf"
fonttools varLib.instancer "$SI" wght=400:600 opsz=20 -o "$TMP/serif-italic.ttf"
python3 - "$TMP" <<'PY'
import sys
from fontTools.ttLib import TTFont
tmp = sys.argv[1]
names = {
    'display': ('Journal Display', 'Regular'),
    'ui': ('Journal UI', 'Regular'),
    'serif': ('Journal Serif', 'Regular'),
    'serif-italic': ('Journal Serif', 'Italic'),
}
for key, (family, style) in names.items():
    path = f'{tmp}/{key}.ttf'
    font = TTFont(path)
    table = font['name']
    full = f'{family} {style}'
    ps = full.replace(' ', '')
    for record in list(table.names):
        if record.nameID in (1, 16):
            record.string = family
        elif record.nameID in (2, 17):
            record.string = style
        elif record.nameID in (3, 4):
            record.string = full
        elif record.nameID == 6:
            record.string = ps
    font.save(path)
PY
UNICODES="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
for key in display ui serif serif-italic; do
  pyftsubset "$TMP/$key.ttf" --unicodes="$UNICODES" --layout-features='*' \
    --flavor=woff2 --output-file="$OUT/$key-$VERSION.woff2"
done
rm -rf "$TMP"
ls -la "$OUT"
