#!/usr/bin/env bash
# Siapkan virtualenv Python khusus untuk TTS (edge-tts).
#
# Dipakai di server produksi:
#   bash scripts/setup-tts.sh
#   export TTS_PYTHON_PATH="$PWD/.venv-tts/bin/python"
#
# Idempoten: aman dijalankan berulang kali.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV="${TTS_VENV:-$ROOT/.venv-tts}"
PYTHON_BIN="${PYTHON_BIN:-}"

if [ -z "$PYTHON_BIN" ]; then
  for candidate in python3 python /usr/bin/python3; do
    if command -v "$candidate" >/dev/null 2>&1; then
      PYTHON_BIN="$(command -v "$candidate")"
      break
    fi
  done
fi

if [ -z "$PYTHON_BIN" ]; then
  echo "Error: tidak menemukan python3. Pasang python3 lalu jalankan ulang." >&2
  exit 1
fi

echo "==> Python: $PYTHON_BIN ($("$PYTHON_BIN" --version 2>&1))"

if [ ! -x "$VENV/bin/python" ]; then
  echo "==> Membuat virtualenv: $VENV"
  "$PYTHON_BIN" -m venv "$VENV"
fi

echo "==> Memasang edge-tts"
"$VENV/bin/python" -m pip install --upgrade pip >/dev/null
"$VENV/bin/python" -m pip install -r "$ROOT/requirements-tts.txt"

echo "==> Memverifikasi"
"$VENV/bin/python" -c "import edge_tts, aiohttp; print('edge_tts + aiohttp siap')"

cat <<EOF

Selesai. Tambahkan ini ke environment server (PM2 / systemd / .env):

  TTS_PYTHON_PATH=$VENV/bin/python

Contoh untuk PM2 (deploy/ecosystem.config.cjs):
  env: { TTS_PYTHON_PATH: '$VENV/bin/python' }
EOF
