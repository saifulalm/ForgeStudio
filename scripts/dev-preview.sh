#!/usr/bin/env bash
# Menjalankan ForgeStudio di samping project lain di server ini.
#
#   bash scripts/dev-preview.sh          # start API + web (prefix /forge)
#   bash scripts/dev-preview.sh stop     # stop keduanya
#
# Preview URL (dibuka dari PC user):
#   http://213.163.197.187/forge/
#
# Kenapa prefix /forge/? Firewall hanya mengizinkan port 80 dari PC user,
# jadi semua project berbagi satu server block nginx dan dipisahkan path.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PREFIX="${FORGE_PREFIX:-/forge}"
API_PORT="${API_PORT:-3005}"
WEB_PORT="${WEB_PORT:-3006}"
LOG_DIR="${ROOT}/workspace/logs"
mkdir -p "$LOG_DIR"

stop() {
  pkill -f "ForgeStudio/server/src/index.js" 2>/dev/null || true
  pkill -f "ForgeStudio.*vite" 2>/dev/null || true
  echo "[forge] stopped"
}

case "${1:-start}" in
  stop)
    stop
    ;;
  start)
    stop
    sleep 1

    # API: TMPDIR=/tmp mencegah "Socket path too long" saat render Remotion,
    # TTS_PYTHON_PATH diarahkan ke venv yang punya edge_tts.
    cd "$ROOT"
    TMPDIR=/tmp \
    TTS_PYTHON_PATH="${TTS_PYTHON_PATH:-$ROOT/.venv-tts/bin/python}" \
    PORT="$API_PORT" \
      node server/src/index.js >"$LOG_DIR/api.log" 2>&1 &

    # Web: VITE_BASE_PATH membuat Vite mem-build asset ber-prefix dan
    # mengarahkan router ke /forge/login.
    cd "$ROOT/web"
    VITE_BASE_PATH="$PREFIX/" \
    VITE_PORT="$WEB_PORT" \
      npx vite --host 0.0.0.0 >"$LOG_DIR/web.log" 2>&1 &

    sleep 6
    echo "[forge] api  -> http://127.0.0.1:$API_PORT/api/health"
    echo "[forge] web  -> http://127.0.0.1:$WEB_PORT$PREFIX/"
    echo "[forge] preview -> http://213.163.197.187$PREFIX/"
    ;;
  *)
    echo "usage: bash scripts/dev-preview.sh [start|stop]" >&2
    exit 1
    ;;
esac
