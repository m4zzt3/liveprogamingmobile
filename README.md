# LivePro Gaming Mobile Studio

All-in-One **scrcpy Gaming Launcher** + **Custom TikTok LIVE Overlay OBS** (Chat, Total Like, Target Follower, Stats Bar) + **Canvas Preview ala OBS** dalam 1 Localhost (`http://localhost:3131`).

## Fitur Utama
- **Overlay OBS 100% Transparan** (tab `Overlay OBS`):
  - **Live Chat**: `http://localhost:3131/overlay` (4 tema custom, pin komentar, gift streak, badge)
  - **Total Like**: `http://localhost:3131/overlay/likes` (tap-tap layar real-time + target like + animasi pop)
  - **Target Follower**: `http://localhost:3131/overlay/followers` (progress bar + toast terima kasih)
  - **Stats Bar Gabungan**: `http://localhost:3131/overlay/stats` (Penonton + Like + Follower)
- **Canvas Preview ala OBS** (`/` & `/stage`):
  - Semua source (`Layar HP scrcpy`, `Chat TikTok`, `Kamera PiP`, `+ Teks`, `+ Link Overlay URL`, `+ Gambar`) bisa digeser, 8-handle resize, snap magnetik, kunci, sembunyi, dan atur urutan layer.
- **Kontrol HP (`scrcpy` & ADB)** lintas OS:
  - Web UI di tab **Kontrol HP** (`http://localhost:3131`)
  - CLI Launcher Linux: `./scrcpy-menu.sh`
  - CLI Launcher Windows: `scrcpy-menu.bat`

## Cara Menjalankan di Laptop Baru

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/m4zzt3/liveprogamingmobile.git
cd liveprogamingmobile/tiktok-chat-obs
npm install
```

### 2. Jalankan Studio
**macOS (Tinggal Klik 2x):**
- Cukup **klik 2x** file **`Start-LivePro-Mac.command`** di Finder!
  - Otomatis menjalankan `npm install` saat pertama kali dibuka, menyalakan server di `http://localhost:3131`, dan langsung membuka Google Chrome / browser default.
  - *(Jika download sebagai ZIP dari GitHub dan muncul pesan izin, cukup jalankan sekali di Terminal: `chmod +x Start-LivePro-Mac.command`, atau klik kanan → **Open**.)*
  - *(Untuk fitur Kontrol HP / `scrcpy`, install sekali via Homebrew: `brew install scrcpy android-platform-tools`.)*

**Linux:**
```bash
cd ..
./start-live-studio.sh
```
*(Pastikan `scrcpy` dan `adb` terpasang: `sudo apt install scrcpy adb`).*

**Windows:**
```powershell
cd tiktok-chat-obs
npm start
```
Lalu buka browser di **`http://localhost:3131`**.

### 3. Pasang Overlay di OBS Studio
1. Buka OBS Studio → **Sources** → **`+`** → **Browser**.
2. Masukkan URL dari menu **Overlay OBS**:
   - Chat: `http://localhost:3131/overlay` (`420 × 620`)
   - Total Like: `http://localhost:3131/overlay/likes` (`420 × 150`)
   - Target Follower: `http://localhost:3131/overlay/followers` (`420 × 150`)
   - Stats Bar: `http://localhost:3131/overlay/stats` (`420 × 150`)
   - Soundboard Player: `http://localhost:3131/overlay/sound` *(centang **Control audio via OBS** agar masuk mixer OBS)*
