@echo off
chcp 65001 >nul
title Install Samsung USB Driver (Untuk scrcpy)

net session >nul 2>&1
if %errorlevel% neq 0 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

echo ============================================================
echo     PERSIAPAN ^& INSTALL SAMSUNG USB DRIVER (UNTUK SCRCPY)
echo ============================================================
echo.

if exist "C:\Windows\INF\oem120.inf" (
    echo Menghapus sisa driver WinUSB TikTok untuk Samsung ^(oem120.inf^)...
    pnputil /delete-driver oem120.inf /uninstall /force
    echo.
)

echo Membuka installer resmi Samsung USB Driver...
start "" /wait "D:\GAMING\Samsung-USB-Driver\SAMSUNG_USB_Driver_for_Mobile_Phones.exe"

echo.
echo Memindai ulang perangkat USB...
pnputil /scan-devices >nul 2>&1
echo.
echo Selesai! Sekarang cabut-colok ulang kabel USB HP kamu,
echo lalu buka scrcpy-menu.bat.
pause
