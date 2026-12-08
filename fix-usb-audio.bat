@echo off
chcp 65001 >nul
title Fix Audio USB Hub (Hapus Driver WinUSB TikTok)

net session >nul 2>&1
if %errorlevel% neq 0 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

echo ============================================================
echo        PERBAIKI AUDIO USB HUB (VID_12D1 / USB-Audio)
echo ============================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0fix-usb-audio.ps1"

echo.
echo Selesai! Jika suara belum otomatis pindah, pilih "Speakers (2- USB-Audio)"
echo di ikon speaker kanan bawah taskbar (Win + Ctrl + V).
echo.
pause
