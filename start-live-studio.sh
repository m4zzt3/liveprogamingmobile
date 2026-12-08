#!/usr/bin/env bash
# Launcher Live Gaming Studio (scrcpy + TikTok Chat + Stage OBS dalam 1 Localhost)

set -e

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${SCRIPT_DIR}/tiktok-chat-obs"
PORT="${PORT:-3131}"

# Pastikan node dari nvm terdeteksi walau dijalankan dari non-login shell
if ! command -v node >/dev/null 2>&1; then
    export NVM_DIR="${HOME}/.nvm"
    if [[ -s "${NVM_DIR}/nvm.sh" ]]; then
        # shellcheck disable=SC1091
        source "${NVM_DIR}/nvm.sh"
    fi
fi

if ! command -v node >/dev/null 2>&1; then
    echo "[ERROR] Node.js tidak ditemukan. Install Node.js >= 18 terlebih dahulu."
    exit 1
fi

cd "$APP_DIR"

if [[ ! -d "node_modules" ]]; then
    echo "Menginstall dependencies (pertama kali)..."
    npm install
fi

printf '\033]0;Live Gaming Studio — scrcpy + TikTok Chat (Port %s)\007' "$PORT"

echo "Menyalakan Live Gaming Studio di http://localhost:${PORT} ..."
echo "  - Dashboard Kontrol : http://localhost:${PORT}"
echo "  - Stage OBS Capture : http://localhost:${PORT}/stage"
echo "  - Overlay Chat Saja : http://localhost:${PORT}/overlay"
echo "Tekan Ctrl+C untuk menghentikan server."
echo ""

if [[ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]] && command -v xdg-open >/dev/null 2>&1; then
    (
        sleep 1.2
        xdg-open "http://localhost:${PORT}" >/dev/null 2>&1 || true
    ) &
fi

PORT="$PORT" exec node server.js
