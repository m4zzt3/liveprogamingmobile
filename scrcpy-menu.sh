#!/usr/bin/env bash
# scrcpy Gaming & Live TikTok Launcher (Linux Edition)

set -u

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAST_IP_FILE="${SCRIPT_DIR}/last_wifi.txt"

# Cari binary scrcpy & adb (prioritas PATH sistem, fallback folder lokal)
SCRCPY="$(command -v scrcpy 2>/dev/null || true)"
ADB="$(command -v adb 2>/dev/null || true)"

if [[ -z "$SCRCPY" && -x "${SCRIPT_DIR}/scrcpy" ]]; then
    SCRCPY="${SCRIPT_DIR}/scrcpy"
fi
if [[ -z "$ADB" && -x "${SCRIPT_DIR}/adb" ]]; then
    ADB="${SCRIPT_DIR}/adb"
fi

if [[ -z "$SCRCPY" || -z "$ADB" ]]; then
    echo "[ERROR] scrcpy atau adb tidak ditemukan di sistem Linux ini."
    echo ""
    echo "Install terlebih dahulu dengan perintah:"
    echo "  Debian/Ubuntu/Kali : sudo apt update && sudo apt install -y scrcpy adb"
    echo "  Arch/Manjaro       : sudo pacman -S scrcpy android-tools"
    echo "  Fedora             : sudo dnf install scrcpy android-tools"
    echo ""
    read -r -p "Tekan Enter untuk keluar..." _
    exit 1
fi

SCRCPY_VER="$("$SCRCPY" --version 2>/dev/null | head -n 1 | awk '{print $2}')"
[[ -z "$SCRCPY_VER" ]] && SCRCPY_VER="Linux"

# Fallback otomatis ke scrcpy-server lokal jika /usr/share/scrcpy/scrcpy-server belum terpasang
if [[ -z "${SCRCPY_SERVER_PATH:-}" && ! -f "/usr/share/scrcpy/scrcpy-server" && -f "${SCRIPT_DIR}/scrcpy-server-v4.1" ]]; then
    export SCRCPY_SERVER_PATH="${SCRIPT_DIR}/scrcpy-server-v4.1"
fi

# Preset Kabel USB (H.264 Low-Latency HW + VBR + Audio Dup 30ms)
USB_VIDEO=(
    --video-codec=h264
    --video-codec-options=priority=0,bitrate-mode=1,i-frame-interval=5
    --print-fps
)
USB_AUDIO_DUP=(--audio-source=playback --audio-dup --audio-buffer=30)
USB_AUDIO_OUT=(--audio-source=output --audio-buffer=30)

# Preset Wi-Fi Khusus Live TikTok (H.265 VBR Tajam 1:1 + Buffer Halus 50ms + Audio 60ms)
TIKTOK_VIDEO_BASE=(
    --video-codec=h265
    --video-codec-options=priority=0,bitrate-mode=1,i-frame-interval=5
    --video-buffer=50
    --print-fps
)
TIKTOK_VIDEO=(--no-control "${TIKTOK_VIDEO_BASE[@]}")
TIKTOK_AUDIO_DUP=(--audio-source=playback --audio-dup --audio-buffer=60)
TIKTOK_AUDIO_OUT=(--audio-source=output --audio-buffer=60)

# Set judul terminal
printf '\033]0;scrcpy Gaming & Live TikTok Launcher (Linux)\007'

pause() {
    echo ""
    read -r -n 1 -s -p "Tekan tombol apa saja untuk melanjutkan..." _
    echo ""
}

trim_ws() {
    local val="$1"
    val="${val//$'\r'/}"
    val="${val//$'\n'/}"
    val="${val//[[:space:]]/}"
    printf '%s' "$val"
}

load_last_ip() {
    LAST_IP=""
    if [[ -f "$LAST_IP_FILE" ]]; then
        local raw=""
        IFS= read -r raw < "$LAST_IP_FILE" || true
        LAST_IP="$(trim_ws "$raw")"
    fi
}

save_last_ip() {
    printf '%s\n' "$1" > "$LAST_IP_FILE"
}

run_scrcpy() {
    # Biarkan Ctrl+C menghentikan scrcpy tanpa keluar dari menu launcher
    trap ':' INT
    "$SCRCPY" "$@" || true
    trap - INT
}

connect_last_ip() {
    if [[ -n "$LAST_IP" ]]; then
        echo "Memastikan koneksi Wi-Fi ke ${LAST_IP}..."
        "$ADB" connect "$LAST_IP" || true
    fi
}

# ============================================================
# MENU KABEL USB (GAMING ANTI-LAG)
# ============================================================
usb_menu() {
    while true; do
        clear
        echo "============================================================"
        echo "            MENU KABEL USB (GAMING ANTI-LAG)"
        echo "============================================================"
        echo "  Audio Dup = suara game TETAP keluar di headset HP"
        echo "              SEKALIGUS masuk ke laptop (buffer 30ms)."
        echo ""
        echo "  [1] Ultra Smooth / Anti-Lag (1280p, 60 FPS, 4M + Audio Dup)"
        echo "  [2] Gaming HD Seimbang      (1600p, 60 FPS, 6M + Audio Dup)"
        echo "  [3] Khusus OBS / Anti Klik  (1600p, 60 FPS, 6M, No Control)"
        echo "  [4] Gaming High FPS         (1280p, 90 FPS, 6M + Audio Dup)"
        echo "  [5] Fallback: Audio ke Laptop Saja (Output, 1600p 60 FPS)"
        echo "  [0] Kembali ke Menu Utama"
        echo ""
        echo "============================================================"
        read -r -n 1 -p "Pilih mode USB [1-5 / 0]: " choice
        echo ""

        case "$choice" in
            1)
                echo ""
                echo "Menjalankan Ultra Smooth / Anti-Lag via USB (1280p 60 FPS)..."
                run_scrcpy -d -m 1280 --max-fps=60 -b 4M "${USB_VIDEO[@]}" "${USB_AUDIO_DUP[@]}" -w --window-title="scrcpy Gaming USB"
                pause
                ;;
            2)
                echo ""
                echo "Menjalankan Gaming HD Seimbang via USB (1600p 60 FPS)..."
                run_scrcpy -d -m 1600 --max-fps=60 -b 6M "${USB_VIDEO[@]}" "${USB_AUDIO_DUP[@]}" -w --window-title="scrcpy Gaming USB"
                pause
                ;;
            3)
                echo ""
                echo "Menjalankan Khusus OBS / Mirror Only via USB (Anti Salah Klik)..."
                run_scrcpy -d --no-control -m 1600 --max-fps=60 -b 6M "${USB_VIDEO[@]}" "${USB_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            4)
                echo ""
                echo "Menjalankan Gaming High FPS via USB (1280p 90 FPS)..."
                run_scrcpy -d -m 1280 --max-fps=90 -b 6M "${USB_VIDEO[@]}" "${USB_AUDIO_DUP[@]}" -w --window-title="scrcpy Gaming USB"
                pause
                ;;
            5)
                echo ""
                echo "Menjalankan Fallback via USB (Audio pindah ke Laptop saja)..."
                run_scrcpy -d -m 1600 --max-fps=60 -b 6M "${USB_VIDEO[@]}" "${USB_AUDIO_OUT[@]}" -w --window-title="scrcpy Gaming USB"
                pause
                ;;
            0)
                return
                ;;
        esac
    done
}

# ============================================================
# MENU KHUSUS WI-FI (LIVE TIKTOK - ANTI PATAH-PATAH)
# ============================================================
wifi_menu() {
    while true; do
        clear
        load_last_ip
        echo "============================================================"
        echo "      MENU KHUSUS WI-FI (LIVE TIKTOK ANTI PATAH-PATAH)"
        echo "============================================================"
        echo "  H.265 VBR (hemat otomatis saat layar tenang) + Buffer 50ms"
        echo "  Window Title: \"scrcpy TikTok Live\" (Anti Klik + Audio Dup)"
        if [[ -n "$LAST_IP" ]]; then
            echo "  IP Terakhir : ${LAST_IP}"
        fi
        echo ""
        echo "  [1] Super Lancar NO KONTROL (Native 1600p, 60 FPS, H.265 3.5M) [REKOMENDASI]"
        echo "  [2] Super Lancar + Kontrol  (Native 1600p, 60 FPS, H.265 3.5M) [Bisa Klik]"
        echo "  [3] Ultra Ringan NO KONTROL (1280p, 45 FPS, H.265 2M)          [Wi-Fi Ramai]"
        echo "  [4] Live HD Tajam NO KONTROL(Native 1600p, 60 FPS, H.265 5M)   [PUBG Tajam]"
        echo "  [5] Auto Wi-Fi dari Kabel USB -> Super Lancar NO KONTROL"
        echo "  [6] Connect Wi-Fi IP:Port Manual (Super Lancar NO KONTROL)"
        echo "  [7] Fallback Audio ke Laptop Saja (No Kontrol, 1600p 3.5M Output)"
        echo "  [8] Pairing Wireless Debugging Baru (Android 11+)"
        echo "  [9] Putuskan Semua Koneksi Wi-Fi (adb disconnect)"
        echo "  [0] Kembali ke Menu Utama"
        echo ""
        echo "============================================================"
        read -r -n 1 -p "Pilih mode Wi-Fi Live TikTok [1-9 / 0]: " choice
        echo ""

        case "$choice" in
            1)
                echo ""
                connect_last_ip
                echo "Menjalankan Super Lancar NO KONTROL (Native 1600p 60 FPS H.265 VBR 3.5M)..."
                run_scrcpy -e -m 1600 --max-fps=60 -b 3500K "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            2)
                echo ""
                connect_last_ip
                echo "Menjalankan Super Lancar DENGAN KONTROL (Native 1600p 60 FPS H.265 VBR 3.5M)..."
                run_scrcpy -e -m 1600 --max-fps=60 -b 3500K "${TIKTOK_VIDEO_BASE[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            3)
                echo ""
                connect_last_ip
                echo "Menjalankan LIVE TIKTOK Ultra Ringan (1280p 45 FPS H.265 VBR 2M)..."
                run_scrcpy -e -m 1280 --max-fps=45 -b 2M "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            4)
                echo ""
                connect_last_ip
                echo "Menjalankan LIVE TIKTOK HD Tajam (Native 1600p 60 FPS H.265 VBR 5M)..."
                run_scrcpy -e -m 1600 --max-fps=60 -b 5M "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            5)
                clear
                echo "============================================================"
                echo "    AUTO WI-FI DARI KABEL USB -> MODE LIVE TIKTOK (3.5M)"
                echo "============================================================"
                echo "  1. Pastikan Wi-Fi HP AKTIF dan 1 jaringan dengan Laptop."
                echo "  2. Colokkan HP ke laptop dengan kabel USB (USB Debugging ON)."
                echo "  3. Setelah jendela \"scrcpy TikTok Live\" muncul, cabut kabel USB."
                pause
                echo ""
                echo "Mengaktifkan mode TCP/IP dan menyambungkan via Wi-Fi..."
                run_scrcpy --tcpip -m 1600 --max-fps=60 -b 3500K "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            6)
                clear
                echo "============================================================"
                echo "     CONNECT WI-FI IP:PORT (MODE LIVE TIKTOK SUPER LANCAR)"
                echo "============================================================"
                echo "  Contoh: 192.168.1.8:5555 atau 192.168.1.8:37891"
                echo ""
                local target_ip=""
                if [[ -n "$LAST_IP" ]]; then
                    read -r -p "Masukkan IP:Port [Enter untuk pakai ${LAST_IP}]: " target_ip
                    target_ip="$(trim_ws "$target_ip")"
                    [[ -z "$target_ip" ]] && target_ip="$LAST_IP"
                else
                    read -r -p "Masukkan IP:Port: " target_ip
                    target_ip="$(trim_ws "$target_ip")"
                fi
                if [[ -z "$target_ip" ]]; then
                    echo "[!] IP:Port tidak boleh kosong."
                    pause
                    continue
                fi
                save_last_ip "$target_ip"
                echo ""
                echo "Menyambungkan ke ${target_ip}..."
                "$ADB" connect "$target_ip" || true
                echo ""
                echo "Menjalankan LIVE TIKTOK Super Lancar (Native 1600p 60 FPS H.265 VBR 3.5M)..."
                run_scrcpy -s "$target_ip" -m 1600 --max-fps=60 -b 3500K "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            7)
                echo ""
                connect_last_ip
                echo "Menjalankan LIVE TIKTOK Fallback (Audio ke Laptop saja)..."
                run_scrcpy -e -m 1600 --max-fps=60 -b 3500K "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_OUT[@]}" --window-title="scrcpy TikTok Live"
                pause
                ;;
            8)
                clear
                echo "============================================================"
                echo "       PAIRING WIRELESS DEBUGGING (ANDROID 11+)"
                echo "============================================================"
                echo "  Di HP: Opsi Pengembang > Wireless Debugging >"
                echo "         \"Pair device with pairing code\""
                echo ""
                local pair_addr="" pair_code="" conn_addr=""
                read -r -p "Masukkan IP:Port Pairing (contoh 192.168.1.8:41234): " pair_addr
                pair_addr="$(trim_ws "$pair_addr")"
                if [[ -z "$pair_addr" ]]; then
                    echo "[!] IP:Port Pairing kosong."
                    pause
                    continue
                fi
                read -r -p "Masukkan 6 digit Pairing Code: " pair_code
                pair_code="$(trim_ws "$pair_code")"
                if [[ -z "$pair_code" ]]; then
                    echo "[!] Pairing code kosong."
                    pause
                    continue
                fi
                echo ""
                echo "Melakukan pairing ke ${pair_addr}..."
                "$ADB" pair "$pair_addr" "$pair_code" || true
                echo ""
                echo "Sekarang masukkan IP:Port UTAMA yang tampil di halaman"
                echo "Wireless Debugging (port ini BERBEDA dari port pairing)."
                read -r -p "Masukkan IP:Port Connect (kosongkan jika tidak langsung connect): " conn_addr
                conn_addr="$(trim_ws "$conn_addr")"
                if [[ -n "$conn_addr" ]]; then
                    save_last_ip "$conn_addr"
                    echo ""
                    "$ADB" connect "$conn_addr" || true
                    echo ""
                    run_scrcpy -s "$conn_addr" -m 1600 --max-fps=60 -b 3500K "${TIKTOK_VIDEO[@]}" "${TIKTOK_AUDIO_DUP[@]}" --window-title="scrcpy TikTok Live"
                fi
                pause
                ;;
            9)
                clear
                echo "Memutuskan semua koneksi Wi-Fi ADB..."
                "$ADB" disconnect || true
                pause
                ;;
            0)
                return
                ;;
        esac
    done
}

# ============================================================
# UTILITAS ADB
# ============================================================
check_devices() {
    clear
    echo "============================================================"
    echo "             DAFTAR PERANGKAT TERSAMBUNG"
    echo "============================================================"
    echo ""
    "$ADB" devices -l || true
    pause
}

restart_adb() {
    clear
    echo "Merestart ADB Server..."
    "$ADB" kill-server || true
    "$ADB" start-server || true
    echo ""
    "$ADB" devices -l || true
    pause
}

# ============================================================
# MENU UTAMA
# ============================================================
main_menu() {
    while true; do
        clear
        echo "============================================================"
        echo "     SCRCPY GAMING & LIVE TIKTOK LAUNCHER (Linux ${SCRCPY_VER})"
        echo "============================================================"
        echo "  Setup: Main di HP (Headset di HP) + Audio Game ke Laptop"
        echo "         Mic langsung masuk ke Laptop (bukan dari HP)"
        echo "============================================================"
        echo ""
        echo "  [1] Menu Kabel USB (Gaming Anti-Lag / Low Delay)"
        echo "  [2] Menu Khusus Wi-Fi (LIVE TIKTOK - Anti Patah-Patah)"
        echo "  [3] Cek Perangkat Tersambung (adb devices)"
        echo "  [4] Restart ADB Server (jika HP tidak terdeteksi)"
        echo "  [0] Keluar"
        echo ""
        echo "============================================================"
        read -r -n 1 -p "Pilih menu [1/2/3/4/0]: " choice
        echo ""

        case "$choice" in
            1) usb_menu ;;
            2) wifi_menu ;;
            3) check_devices ;;
            4) restart_adb ;;
            0) exit 0 ;;
        esac
    done
}

main_menu
