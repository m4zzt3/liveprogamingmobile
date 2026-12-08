@echo off
chcp 65001 >nul
title scrcpy Gaming ^& Live TikTok Launcher
setlocal EnableDelayedExpansion

set "SCRCPY_DIR="
if exist "%~dp0scrcpy.exe" set "SCRCPY_DIR=%~dp0"
if not defined SCRCPY_DIR if exist "%~dp0scrcpy-win64-v5.0.1\scrcpy.exe" set "SCRCPY_DIR=%~dp0scrcpy-win64-v5.0.1"
if not defined SCRCPY_DIR if exist "%~dp0scrcpy-win64-v5.0.1\scrcpy-win64-v5.0.1\scrcpy.exe" set "SCRCPY_DIR=%~dp0scrcpy-win64-v5.0.1\scrcpy-win64-v5.0.1"
set "SCRCPY=%SCRCPY_DIR%\scrcpy.exe"
set "ADB=%SCRCPY_DIR%\adb.exe"
set "LAST_IP_FILE=%~dp0last_wifi.txt"

:: Preset Kabel USB (H.264 Low-Latency HW + VBR + Audio Dup 30ms)
set "USB_VIDEO=--video-codec=h264 --video-codec-options=priority=0,bitrate-mode=1,i-frame-interval=5 --print-fps"
set "USB_AUDIO_DUP=--audio-source=playback --audio-dup --audio-buffer=30"
set "USB_AUDIO_OUT=--audio-source=output --audio-buffer=30"

:: Preset Wi-Fi Khusus Live TikTok (H.265 VBR Tajam 1:1 + Buffer Halus 50ms + Audio 60ms)
set "TIKTOK_VIDEO_BASE=--video-codec=h265 --video-codec-options=priority=0,bitrate-mode=1,i-frame-interval=5 --video-buffer=50 --print-fps"
set "TIKTOK_VIDEO=--no-control %TIKTOK_VIDEO_BASE%"
set "TIKTOK_AUDIO_DUP=--audio-source=playback --audio-dup --audio-buffer=60"
set "TIKTOK_AUDIO_OUT=--audio-source=output --audio-buffer=60"

if not defined SCRCPY_DIR (
    echo [ERROR] scrcpy.exe tidak ditemukan di sekitar:
    echo         "%~dp0"
    pause
    exit /b 1
)

:MAIN_MENU
cls
echo ============================================================
echo        SCRCPY GAMING ^& LIVE TIKTOK LAUNCHER (v5.0.1)
echo ============================================================
echo   Setup: Main di HP (Headset di HP) + Audio Game ke Laptop
echo          Mic langsung masuk ke Laptop (bukan dari HP)
echo ============================================================
echo.
echo   [1] Menu Kabel USB (Gaming Anti-Lag / Low Delay)
echo   [2] Menu Khusus Wi-Fi (LIVE TIKTOK - Anti Patah-Patah)
echo   [3] Cek Perangkat Tersambung (adb devices)
echo   [4] Restart ADB Server (jika HP tidak terdeteksi)
echo   [0] Keluar
echo.
echo ============================================================
choice /c 12340 /n /m "Pilih menu [1/2/3/4/0]: "
if errorlevel 5 exit /b 0
if errorlevel 4 goto RESTART_ADB
if errorlevel 3 goto CHECK_DEVICES
if errorlevel 2 goto WIFI_MENU
if errorlevel 1 goto USB_MENU
goto MAIN_MENU

:: ============================================================
:: MENU KABEL USB (GAMING ANTI-LAG)
:: ============================================================
:USB_MENU
cls
echo ============================================================
echo             MENU KABEL USB (GAMING ANTI-LAG)
echo ============================================================
echo   Audio Dup = suara game TETAP keluar di headset HP
echo               SEKALIGUS masuk ke laptop (buffer 30ms).
echo.
echo   [1] Ultra Smooth / Anti-Lag (1280p, 60 FPS, 4M + Audio Dup)
echo   [2] Gaming HD Seimbang      (1600p, 60 FPS, 6M + Audio Dup)
echo   [3] Khusus OBS / Anti Klik  (1600p, 60 FPS, 6M, No Control)
echo   [4] Gaming High FPS         (1280p, 90 FPS, 6M + Audio Dup)
echo   [5] Fallback: Audio ke Laptop Saja (Output, 1600p 60 FPS)
echo   [0] Kembali ke Menu Utama
echo.
echo ============================================================
choice /c 123450 /n /m "Pilih mode USB [1-5 / 0]: "
if errorlevel 6 goto MAIN_MENU
if errorlevel 5 goto USB_FALLBACK_OUTPUT
if errorlevel 4 goto USB_GAMING_90
if errorlevel 3 goto USB_OBS_MIRROR
if errorlevel 2 goto USB_GAMING_HD
if errorlevel 1 goto USB_ULTRA_SMOOTH
goto USB_MENU

:USB_ULTRA_SMOOTH
echo.
echo Menjalankan Ultra Smooth / Anti-Lag via USB (1280p 60 FPS)...
"%SCRCPY%" -d -m 1280 --max-fps=60 -b 4M %USB_VIDEO% %USB_AUDIO_DUP% -w --window-title="scrcpy Gaming USB"
pause
goto USB_MENU

:USB_GAMING_HD
echo.
echo Menjalankan Gaming HD Seimbang via USB (1600p 60 FPS)...
"%SCRCPY%" -d -m 1600 --max-fps=60 -b 6M %USB_VIDEO% %USB_AUDIO_DUP% -w --window-title="scrcpy Gaming USB"
pause
goto USB_MENU

:USB_OBS_MIRROR
echo.
echo Menjalankan Khusus OBS / Mirror Only via USB (Anti Salah Klik)...
"%SCRCPY%" -d --no-control -m 1600 --max-fps=60 -b 6M %USB_VIDEO% %USB_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto USB_MENU

:USB_GAMING_90
echo.
echo Menjalankan Gaming High FPS via USB (1280p 90 FPS)...
"%SCRCPY%" -d -m 1280 --max-fps=90 -b 6M %USB_VIDEO% %USB_AUDIO_DUP% -w --window-title="scrcpy Gaming USB"
pause
goto USB_MENU

:USB_FALLBACK_OUTPUT
echo.
echo Menjalankan Fallback via USB (Audio pindah ke Laptop saja)...
"%SCRCPY%" -d -m 1600 --max-fps=60 -b 6M %USB_VIDEO% %USB_AUDIO_OUT% -w --window-title="scrcpy Gaming USB"
pause
goto USB_MENU

:: ============================================================
:: MENU KHUSUS WI-FI (LIVE TIKTOK - ANTI PATAH-PATAH)
:: ============================================================
:WIFI_MENU
cls
set "LAST_IP="
if exist "%LAST_IP_FILE%" (
    set /p LAST_IP=<"%LAST_IP_FILE%"
    set "LAST_IP=!LAST_IP: =!"
)
echo ============================================================
echo       MENU KHUSUS WI-FI (LIVE TIKTOK ANTI PATAH-PATAH)
echo ============================================================
echo   H.265 VBR (hemat otomatis saat layar tenang) + Buffer 50ms
echo   Window Title: "scrcpy TikTok Live" (Anti Klik + Audio Dup)
if defined LAST_IP (
    echo   IP Terakhir : !LAST_IP!
)
echo.
echo   [1] Super Lancar NO KONTROL (Native 1600p, 60 FPS, H.265 3.5M) [REKOMENDASI]
echo   [2] Super Lancar + Kontrol  (Native 1600p, 60 FPS, H.265 3.5M) [Bisa Klik]
echo   [3] Ultra Ringan NO KONTROL (1280p, 45 FPS, H.265 2M)          [Wi-Fi Ramai]
echo   [4] Live HD Tajam NO KONTROL(Native 1600p, 60 FPS, H.265 5M)   [PUBG Tajam]
echo   [5] Auto Wi-Fi dari Kabel USB -^> Super Lancar NO KONTROL
echo   [6] Connect Wi-Fi IP:Port Manual (Super Lancar NO KONTROL)
echo   [7] Fallback Audio ke Laptop Saja (No Kontrol, 1600p 3.5M Output)
echo   [8] Pairing Wireless Debugging Baru (Android 11+)
echo   [9] Putuskan Semua Koneksi Wi-Fi (adb disconnect)
echo   [0] Kembali ke Menu Utama
echo.
echo ============================================================
choice /c 1234567890 /n /m "Pilih mode Wi-Fi Live TikTok [1-9 / 0]: "
if errorlevel 10 goto MAIN_MENU
if errorlevel 9 goto WIFI_DISCONNECT
if errorlevel 8 goto WIFI_PAIR
if errorlevel 7 goto WIFI_TIKTOK_FALLBACK
if errorlevel 6 goto WIFI_CONNECT_MANUAL
if errorlevel 5 goto WIFI_AUTO_USB
if errorlevel 4 goto WIFI_TIKTOK_HD
if errorlevel 3 goto WIFI_TIKTOK_ULTRA_LITE
if errorlevel 2 goto WIFI_TIKTOK_LANCAR_CTRL
if errorlevel 1 goto WIFI_TIKTOK_LANCAR
goto WIFI_MENU

:WIFI_TIKTOK_LANCAR
echo.
if defined LAST_IP (
    echo Memastikan koneksi Wi-Fi ke !LAST_IP!...
    "%ADB%" connect !LAST_IP!
)
echo Menjalankan Super Lancar NO KONTROL (Native 1600p 60 FPS H.265 VBR 3.5M)...
"%SCRCPY%" -e -m 1600 --max-fps=60 -b 3500K %TIKTOK_VIDEO% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_TIKTOK_LANCAR_CTRL
echo.
if defined LAST_IP (
    echo Memastikan koneksi Wi-Fi ke !LAST_IP!...
    "%ADB%" connect !LAST_IP!
)
echo Menjalankan Super Lancar DENGAN KONTROL (Native 1600p 60 FPS H.265 VBR 3.5M)...
"%SCRCPY%" -e -m 1600 --max-fps=60 -b 3500K %TIKTOK_VIDEO_BASE% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_TIKTOK_ULTRA_LITE
echo.
if defined LAST_IP (
    echo Memastikan koneksi Wi-Fi ke !LAST_IP!...
    "%ADB%" connect !LAST_IP!
)
echo Menjalankan LIVE TIKTOK Ultra Ringan (1280p 45 FPS H.265 VBR 2M)...
"%SCRCPY%" -e -m 1280 --max-fps=45 -b 2M %TIKTOK_VIDEO% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_TIKTOK_HD
echo.
if defined LAST_IP (
    echo Memastikan koneksi Wi-Fi ke !LAST_IP!...
    "%ADB%" connect !LAST_IP!
)
echo Menjalankan LIVE TIKTOK HD Tajam (Native 1600p 60 FPS H.265 VBR 5M)...
"%SCRCPY%" -e -m 1600 --max-fps=60 -b 5M %TIKTOK_VIDEO% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_AUTO_USB
cls
echo ============================================================
echo     AUTO WI-FI DARI KABEL USB -^> MODE LIVE TIKTOK (3.5M)
echo ============================================================
echo   1. Pastikan Wi-Fi HP AKTIF dan 1 jaringan dengan Laptop.
echo   2. Colokkan HP ke laptop dengan kabel USB (USB Debugging ON).
echo   3. Setelah jendela "scrcpy TikTok Live" muncul, cabut kabel USB.
echo.
pause
echo.
echo Mengaktifkan mode TCP/IP dan menyambungkan via Wi-Fi...
"%SCRCPY%" --tcpip -m 1600 --max-fps=60 -b 3500K %TIKTOK_VIDEO% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_CONNECT_MANUAL
cls
echo ============================================================
echo      CONNECT WI-FI IP:PORT (MODE LIVE TIKTOK SUPER LANCAR)
echo ============================================================
echo   Contoh: 192.168.1.8:5555 atau 192.168.1.8:37891
echo.
set "TARGET_IP="
if defined LAST_IP (
    set /p "TARGET_IP=Masukkan IP:Port [Enter untuk pakai !LAST_IP!]: "
    if "!TARGET_IP!"=="" set "TARGET_IP=!LAST_IP!"
) else (
    set /p "TARGET_IP=Masukkan IP:Port: "
)
set "TARGET_IP=!TARGET_IP: =!"
if "!TARGET_IP!"=="" (
    echo [!] IP:Port tidak boleh kosong.
    pause
    goto WIFI_MENU
)
> "%LAST_IP_FILE%" echo !TARGET_IP!
echo.
echo Menyambungkan ke !TARGET_IP!...
"%ADB%" connect !TARGET_IP!
echo.
echo Menjalankan LIVE TIKTOK Super Lancar (Native 1600p 60 FPS H.265 VBR 3.5M)...
"%SCRCPY%" -s !TARGET_IP! -m 1600 --max-fps=60 -b 3500K %TIKTOK_VIDEO% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_TIKTOK_FALLBACK
echo.
if defined LAST_IP (
    echo Memastikan koneksi Wi-Fi ke !LAST_IP!...
    "%ADB%" connect !LAST_IP!
)
echo Menjalankan LIVE TIKTOK Fallback (Audio ke Laptop saja)...
"%SCRCPY%" -e -m 1600 --max-fps=60 -b 3500K %TIKTOK_VIDEO% %TIKTOK_AUDIO_OUT% --window-title="scrcpy TikTok Live"
pause
goto WIFI_MENU

:WIFI_PAIR
cls
echo ============================================================
echo        PAIRING WIRELESS DEBUGGING (ANDROID 11+)
echo ============================================================
echo   Di HP: Opsi Pengembang ^> Wireless Debugging ^>
echo          "Pair device with pairing code"
echo.
set "PAIR_ADDR="
set "PAIR_CODE="
set /p "PAIR_ADDR=Masukkan IP:Port Pairing (contoh 192.168.1.8:41234): "
set "PAIR_ADDR=!PAIR_ADDR: =!"
if "!PAIR_ADDR!"=="" (
    echo [!] IP:Port Pairing kosong.
    pause
    goto WIFI_MENU
)
set /p "PAIR_CODE=Masukkan 6 digit Pairing Code: "
set "PAIR_CODE=!PAIR_CODE: =!"
if "!PAIR_CODE!"=="" (
    echo [!] Pairing code kosong.
    pause
    goto WIFI_MENU
)
echo.
echo Melakukan pairing ke !PAIR_ADDR!...
"%ADB%" pair !PAIR_ADDR! !PAIR_CODE!
echo.
echo Sekarang masukkan IP:Port UTAMA yang tampil di halaman
echo Wireless Debugging (port ini BERBEDA dari port pairing).
set "CONN_ADDR="
set /p "CONN_ADDR=Masukkan IP:Port Connect (kosongkan jika tidak langsung connect): "
set "CONN_ADDR=!CONN_ADDR: =!"
if not "!CONN_ADDR!"=="" (
    > "%LAST_IP_FILE%" echo !CONN_ADDR!
    echo.
    "%ADB%" connect !CONN_ADDR!
    echo.
    "%SCRCPY%" -s !CONN_ADDR! -m 1600 --max-fps=60 -b 3500K %TIKTOK_VIDEO% %TIKTOK_AUDIO_DUP% --window-title="scrcpy TikTok Live"
)
pause
goto WIFI_MENU

:WIFI_DISCONNECT
cls
echo Memutuskan semua koneksi Wi-Fi ADB...
"%ADB%" disconnect
echo.
pause
goto WIFI_MENU

:: ============================================================
:: UTILITAS ADB
:: ============================================================
:CHECK_DEVICES
cls
echo ============================================================
echo              DAFTAR PERANGKAT TERSAMBUNG
echo ============================================================
echo.
"%ADB%" devices -l
echo.
pause
goto MAIN_MENU

:RESTART_ADB
cls
echo Merestart ADB Server...
"%ADB%" kill-server
"%ADB%" start-server
echo.
"%ADB%" devices -l
echo.
pause
goto MAIN_MENU
