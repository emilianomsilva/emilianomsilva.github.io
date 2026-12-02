#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

TYPST_BIN="${TYPST_BIN:-$(command -v typst || echo "$HOME/.cargo/bin/typst")}"
ZOLA_BIN="${ZOLA_BIN:-$(command -v zola || echo "$HOME/.local/bin/zola")}"
CV_SRC="static/cv/source/CV_EmilianoSilva.typ"

echo "Compiling Typst CVs (EN / PT / ES)..."
"$TYPST_BIN" compile --input lang=en "$CV_SRC" static/cv/CV_EmilianoSilva_EN.pdf
"$TYPST_BIN" compile --input lang=pt "$CV_SRC" static/cv/CV_EmilianoSilva_PT.pdf
"$TYPST_BIN" compile --input lang=es "$CV_SRC" static/cv/CV_EmilianoSilva_ES.pdf

echo "Checking & building Zola site..."
"$ZOLA_BIN" check
"$ZOLA_BIN" build
