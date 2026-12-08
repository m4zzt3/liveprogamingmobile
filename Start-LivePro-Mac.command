#!/usr/bin/env bash
# ==============================================================================
# LivePro Gaming Mobile Studio — Launcher Klik 2x untuk macOS
# Tinggal double-click file ini di Finder!
# ==============================================================================

set -e

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${SCRIPT_DIR}/tiktok-chat-obs"
PORT="${PORT:-3131}"
URL="http://localhost:${PORT}"

# Pastikan PATH Homebrew (Apple Silicon & Intel) dan Node managers terdeteksi
export PATH="/opt/homebrew/bin:/usr/local/bin:${HOME}/.volta/bin:${HOME}/.fnm/current/bin:${PATH}"

if ! command -v node >/dev/null 2>&1; then
  export NVM_DIR="${HOME}/.nvm"
  if [[ -s "${NVM_DIR}/nvm.sh" ]]; then
    # shellcheck disable=SC1091
    source "${NVM_DIR}/nvm.sh"
  fi
fi

open_browser() {
  if [[ -d "/Applications/Google Chrome.app" ]]; then
    open -a "Google Chrome" "$URL" >/dev/null 2>&1 || open "$URL" >/dev/null 2>&1 || true
  else
    open "$URL" >/dev/null 2>&1 || true
  fi
}

pause_exit() {
  echo ""
  read -r -p "Tekan Enter untuk menutup jendela ini..." _
  exit "${1:-1}"
}

clear
echo "================================================================"
echo "  LivePro Gaming Mobile Studio — macOS Launcher"
echo "================================================================"
echo ""

# 1. Cek Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "[!] Node.js belum terpasang di Mac ini."
  if command -v brew >/dev/null 2>&1; then
    echo "    Homebrew terdeteksi! Menginstall Node.js otomatis..."
    brew install node || pause_exit 1
  else
    echo "    Silakan install Node.js terlebih dahulu:"
    echo "    1) Download dari https://nodejs.org (pilih versi LTS), ATAU"
    echo "    2) Jalankan di Terminal: brew install node scrcpy android-platform-tools"
    pause_exit 1
  fi
fi

# 2. Info opsional jika scrcpy / adb belum terpasang
if ! command -v scrcpy >/dev/null 2>&1 || ! command -v adb >/dev/null 2>&1; then
  echo "[INFO] scrcpy atau adb belum terdeteksi."
  echo "       Overlay OBS & Chat tetap bisa dipakai, tetapi untuk tab Kontrol HP"
  echo "       silakan install lewat Terminal:"
  echo "         brew install scrcpy android-platform-tools"
  echo ""
fi

# 3. Cek apakah server sudah berjalan di port target
if lsof -iTCP:"${PORT}" -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo "[OK] Server LivePro sudah berjalan di ${URL}"
  echo "     Membuka browser..."
  open_browser
  pause_exit 0
fi

# 4. Install dependencies otomatis saat pertama kali dijalankan
cd "$APP_DIR"
if [[ ! -d "node_modules" ]]; then
  echo "[1/2] Menyiapkan paket pertama kali (npm install)..."
  npm install || pause_exit 1
  echo ""
fi

# 5. Buka browser otomatis setelah server siap
(
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if lsof -iTCP:"${PORT}" -sTCP:LISTEN -t >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done
  open_browser
) &

echo "[2/2] Menyalakan LivePro Studio di ${URL}"
echo "      Biarkan jendela Terminal ini tetap terbuka selama dipakai."
echo "      Tekan Ctrl+C untuk menghentikan server."
echo ""

PORT="$PORT" node server.js || pause_exit 1
