#!/usr/bin/env bash
# Launcher TikTok Live Custom Chat Overlay untuk OBS Studio (Linux)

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

printf '\033]0;TikTok Chat Overlay OBS (Port %s)\007' "$PORT"

echo "Menyalakan TikTok Live Chat OBS di port ${PORT}..."
echo "Tekan Ctrl+C untuk menghentikan server."
echo ""

# Buka dashboard di browser secara opsional setelah server siap (jika ada xdg-open & display)
if [[ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]] && command -v xdg-open >/dev/null 2>&1; then
    (
        sleep 1.2
        xdg-open "http://localhost:${PORT}" >/dev/null 2>&1 || true
    ) &
fi

PORT="$PORT" exec node server.js
