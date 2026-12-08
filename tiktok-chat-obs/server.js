/**
 * LIVE GAMING STUDIO (1 LOCALHOST)
 * Gabungan Kontrol scrcpy (USB/Wi-Fi + ADB) + Custom TikTok LIVE Chat + Stage Window Capture OBS
 * Port default: 3131
 */

const { execFile, spawn } = require("child_process");
const express = require("express");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const WebSocket = require("ws");

let FFMPEG_BIN = "ffmpeg";
try {
  const staticBin = require("ffmpeg-static");
  if (staticBin && fs.existsSync(staticBin)) FFMPEG_BIN = staticBin;
} catch (_e) {}

const PORT = Number(process.env.PORT) || 3131;
const CONFIG_PATH = path.join(__dirname, "config.json");
const RECORDINGS_DIR = path.join(__dirname, "recordings");
const LAST_IP_PATH = path.join(__dirname, "..", "last_wifi.txt");
const PUBLIC_DIR = path.join(__dirname, "public");

const DEFAULT_CONFIG = {
  username: "",
  theme: "gaming-neon", // gaming-neon | glass-clean | compact-box | transparent-text
  fontSize: 16,
  bgOpacity: 74,
  maxMessages: 12,
  autoHideSeconds: 0,
  showAvatar: true,
  showUsername: true,
  showBadges: true,
  showGift: true,
  showFollow: true,
  showJoin: false,
  showLike: false,
  showViewerBadge: true,
  align: "left",
  direction: "bottom",
  accentColor: "#00f2ea",
  randomNameColor: true,
  // Pengaturan Stage Gabungan (scrcpy + Chat dalam 1 jendela)
  stageAspect: "fill", // fill | 16:9 | 9:16
  videoFit: "contain", // contain | cover
  stageBg: "#05070d",
  videoBox: {
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    zIndex: 1,
    visible: true,
    locked: false,
    borderRadius: 0
  },
  camBox: {
    x: 68,
    y: 74,
    width: 28,
    height: 22,
    zIndex: 5,
    visible: true,
    locked: false,
    borderRadius: 12
  },
  chatBox: {
    x: 2,      // % dari kiri
    y: 35,     // % dari atas
    width: 34, // % lebar
    height: 62,// % tinggi
    zIndex: 10,
    visible: true,
    locked: false
  },
  // Elemen custom di atas Canvas (Teks, Link Overlay URL, Gambar/Logo)
  elements: [],
  // Pengaturan Go Live RTMP langsung tanpa OBS
  stream: {
    platform: "tiktok",
    rtmpUrl: "",
    streamKey: "",
    resolution: "720p", // 720p | 1080p
    fps: 30,
    bitrateKbps: 3500,
    captureDesktopAudio: true,
    captureMic: true
  },
  // Pengaturan Overlay Widgets OBS (/overlay/likes, /overlay/followers, /overlay/stats)
  widgets: {
    likeTitle: "TOTAL LIKE",
    likeGoal: 10000,
    likeCurrent: 0,
    likeTheme: "neon-glass", // neon-glass | tiktok-pill | minimal
    likeColor: "#ff2a5f",
    likeScale: 100,
    likeShowBar: true,
    followTitle: "TARGET FOLLOWER",
    followGoal: 50,
    followCurrent: 0,
    followTheme: "neon-glass",
    followColor: "#00f2ea",
    followScale: 100,
    followShowToast: true,
    statsTheme: "neon-glass",
    statsScale: 100
  }
};

// Preset scrcpy identik dengan scrcpy-menu.sh / scrcpy-menu.bat
const USB_VIDEO = [
  "--video-codec=h264",
  "--video-codec-options=priority=0,bitrate-mode=1,i-frame-interval=5",
  "--print-fps"
];
const USB_AUDIO_DUP = ["--audio-source=playback", "--audio-dup", "--audio-buffer=30"];
const USB_AUDIO_OUT = ["--audio-source=output", "--audio-buffer=30"];

const TIKTOK_VIDEO_BASE = [
  "--video-codec=h265",
  "--video-codec-options=priority=0,bitrate-mode=1,i-frame-interval=5",
  "--video-buffer=50",
  "--print-fps"
];
const TIKTOK_VIDEO = ["--no-control", ...TIKTOK_VIDEO_BASE];
const TIKTOK_AUDIO_DUP = ["--audio-source=playback", "--audio-dup", "--audio-buffer=60"];
const TIKTOK_AUDIO_OUT = ["--audio-source=output", "--audio-buffer=60"];

const SCRCPY_PRESETS = {
  usb_ultra_smooth: {
    label: "USB Ultra Smooth (1280p 60FPS 4M + Audio Dup)",
    transport: "usb",
    args: ["-d", "-m", "1280", "--max-fps=60", "-b", "4M", ...USB_VIDEO, ...USB_AUDIO_DUP, "-w", "--window-title=scrcpy Gaming USB"]
  },
  usb_gaming_hd: {
    label: "USB Gaming HD Seimbang (1600p 60FPS 6M + Audio Dup)",
    transport: "usb",
    args: ["-d", "-m", "1600", "--max-fps=60", "-b", "6M", ...USB_VIDEO, ...USB_AUDIO_DUP, "-w", "--window-title=scrcpy Gaming USB"]
  },
  usb_obs_mirror: {
    label: "USB Khusus OBS / Anti Klik (1600p 60FPS No Control)",
    transport: "usb",
    args: ["-d", "--no-control", "-m", "1600", "--max-fps=60", "-b", "6M", ...USB_VIDEO, ...USB_AUDIO_DUP, "--window-title=scrcpy TikTok Live"]
  },
  usb_gaming_90: {
    label: "USB Gaming High FPS (1280p 90FPS 6M + Audio Dup)",
    transport: "usb",
    args: ["-d", "-m", "1280", "--max-fps=90", "-b", "6M", ...USB_VIDEO, ...USB_AUDIO_DUP, "-w", "--window-title=scrcpy Gaming USB"]
  },
  usb_fallback_audio: {
    label: "USB Fallback Audio Laptop Saja (1600p 60FPS Output)",
    transport: "usb",
    args: ["-d", "-m", "1600", "--max-fps=60", "-b", "6M", ...USB_VIDEO, ...USB_AUDIO_OUT, "-w", "--window-title=scrcpy Gaming USB"]
  },
  wifi_lancar: {
    label: "Wi-Fi Super Lancar NO KONTROL (1600p 60FPS H.265 3.5M)",
    transport: "wifi",
    args: ["-e", "-m", "1600", "--max-fps=60", "-b", "3500K", ...TIKTOK_VIDEO, ...TIKTOK_AUDIO_DUP, "--window-title=scrcpy TikTok Live"]
  },
  wifi_lancar_ctrl: {
    label: "Wi-Fi Super Lancar + Kontrol (1600p 60FPS H.265 3.5M)",
    transport: "wifi",
    args: ["-e", "-m", "1600", "--max-fps=60", "-b", "3500K", ...TIKTOK_VIDEO_BASE, ...TIKTOK_AUDIO_DUP, "--window-title=scrcpy TikTok Live"]
  },
  wifi_ultra_lite: {
    label: "Wi-Fi Ultra Ringan NO KONTROL (1280p 45FPS H.265 2M)",
    transport: "wifi",
    args: ["-e", "-m", "1280", "--max-fps=45", "-b", "2M", ...TIKTOK_VIDEO, ...TIKTOK_AUDIO_DUP, "--window-title=scrcpy TikTok Live"]
  },
  wifi_hd_tajam: {
    label: "Wi-Fi HD Tajam NO KONTROL (1600p 60FPS H.265 5M)",
    transport: "wifi",
    args: ["-e", "-m", "1600", "--max-fps=60", "-b", "5M", ...TIKTOK_VIDEO, ...TIKTOK_AUDIO_DUP, "--window-title=scrcpy TikTok Live"]
  },
  wifi_auto_usb: {
    label: "Auto Wi-Fi dari Kabel USB (--tcpip 1600p 60FPS 3.5M)",
    transport: "tcpip",
    args: ["--tcpip", "-m", "1600", "--max-fps=60", "-b", "3500K", ...TIKTOK_VIDEO, ...TIKTOK_AUDIO_DUP, "--window-title=scrcpy TikTok Live"]
  },
  wifi_fallback_audio: {
    label: "Wi-Fi Fallback Audio Laptop Saja (1600p 60FPS Output)",
    transport: "wifi",
    args: ["-e", "-m", "1600", "--max-fps=60", "-b", "3500K", ...TIKTOK_VIDEO, ...TIKTOK_AUDIO_OUT, "--window-title=scrcpy TikTok Live"]
  }
};

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
      return {
        ...DEFAULT_CONFIG,
        ...raw,
        videoBox: { ...DEFAULT_CONFIG.videoBox, ...(raw.videoBox || {}) },
        camBox: { ...DEFAULT_CONFIG.camBox, ...(raw.camBox || {}) },
        chatBox: { ...DEFAULT_CONFIG.chatBox, ...(raw.chatBox || {}) },
        elements: Array.isArray(raw.elements) ? raw.elements : [],
        stream: { ...DEFAULT_CONFIG.stream, ...(raw.stream || {}) },
        widgets: { ...DEFAULT_CONFIG.widgets, ...(raw.widgets || {}) }
      };
    }
  } catch (err) {
    console.warn("[Config] Gagal membaca config.json, pakai default:", err.message);
  }
  return {
    ...DEFAULT_CONFIG,
    videoBox: { ...DEFAULT_CONFIG.videoBox },
    camBox: { ...DEFAULT_CONFIG.camBox },
    chatBox: { ...DEFAULT_CONFIG.chatBox },
    elements: [],
    stream: { ...DEFAULT_CONFIG.stream },
    widgets: { ...DEFAULT_CONFIG.widgets }
  };
}

function saveConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), "utf8");
  } catch (err) {
    console.warn("[Config] Gagal menyimpan config.json:", err.message);
  }
}

function readLastWifiIp() {
  try {
    if (fs.existsSync(LAST_IP_PATH)) {
      return fs.readFileSync(LAST_IP_PATH, "utf8").replace(/[\r\n\s]+/g, "").trim();
    }
  } catch (_err) {}
  return "";
}

function saveLastWifiIp(ipPort) {
  try {
    fs.writeFileSync(LAST_IP_PATH, `${ipPort.trim()}\n`, "utf8");
  } catch (_err) {}
}

let appConfig = loadConfig();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });
const rtmpWss = new WebSocket.Server({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const pathname = (req.url || "/").split("?")[0];
  if (pathname === "/ws/rtmp") {
    rtmpWss.handleUpgrade(req, socket, head, (ws) => {
      rtmpWss.emit("connection", ws, req);
    });
  } else {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  }
});

app.use(express.json());
app.use(express.static(PUBLIC_DIR));

app.get("/", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.get("/overlay", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "overlay.html"));
});

app.get("/overlay/likes", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "overlay-likes.html"));
});

app.get("/overlay/followers", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "overlay-followers.html"));
});

app.get("/overlay/stats", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "overlay-stats.html"));
});

app.get("/stage", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "stage.html"));
});

app.get("/api/status", (_req, res) => {
  res.json({
    ...{
      tiktok: connectionState,
      scrcpy: scrcpyState,
      lastWifiIp: readLastWifiIp(),
      config: appConfig
    }
  });
});

app.get("/api/adb/screenshot", (_req, res) => {
  const child = spawn("adb", ["exec-out", "screencap", "-p"], {
    stdio: ["ignore", "pipe", "pipe"]
  });
  const chunks = [];
  let errText = "";
  const timer = setTimeout(() => {
    try { child.kill("SIGKILL"); } catch (_e) {}
  }, 6000);

  child.stdout.on("data", (c) => chunks.push(c));
  child.stderr.on("data", (c) => { errText += c.toString(); });
  child.on("close", (code) => {
    clearTimeout(timer);
    const buf = Buffer.concat(chunks);
    if (code !== 0 || buf.length < 100) {
      return res.status(503).json({ error: errText.trim() || "HP tidak terdeteksi di ADB" });
    }
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "no-store");
    res.end(buf);
  });
  child.on("error", (err) => {
    clearTimeout(timer);
    res.status(500).json({ error: err.message });
  });
});

// ======================== STATE & HELPERS ========================
let tiktokConnection = null;
let connectionNonce = 0;
let eventSeq = 1;
let recentEvents = [];
let pinnedMessage = null;

let connectionState = {
  state: "disconnected",
  connected: false,
  username: appConfig.username || "",
  roomId: null,
  viewerCount: 0,
  message: "Belum terhubung — masukkan username TikTok lalu klik Hubungkan"
};

let scrcpyProc = null;
let scrcpyLogs = [];
let scrcpyState = {
  running: false,
  preset: null,
  label: "",
  pid: null,
  fps: null,
  message: "scrcpy belum berjalan",
  devices: []
};

function broadcast(payload) {
  const data = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

function pushScrcpyLog(line) {
  const clean = String(line || "").trim();
  if (!clean) return;
  const entry = `[${new Date().toLocaleTimeString("id-ID")}] ${clean}`;
  scrcpyLogs.push(entry);
  if (scrcpyLogs.length > 60) scrcpyLogs = scrcpyLogs.slice(-60);
  broadcast({ event: "scrcpy_log", data: entry });
}

function updateScrcpyState(patch) {
  scrcpyState = { ...scrcpyState, ...patch };
  broadcast({ event: "scrcpy_status", data: scrcpyState });
}

function runCommand(cmd, args, timeoutMs = 15000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeoutMs }, (err, stdout, stderr) => {
      resolve({
        ok: !err,
        code: err ? err.code || 1 : 0,
        stdout: (stdout || "").trim(),
        stderr: (stderr || "").trim(),
        error: err ? err.message : ""
      });
    });
  });
}

async function refreshAdbDevices() {
  const res = await runCommand("adb", ["devices", "-l"], 8000);
  const devices = [];
  if (res.ok && res.stdout) {
    const lines = res.stdout.split(/\r?\n/).slice(1);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.split(/\s+/);
      const serial = parts[0];
      const state = parts[1] || "unknown";
      const modelMatch = trimmed.match(/model:([^\s]+)/);
      const deviceMatch = trimmed.match(/device:([^\s]+)/);
      const isWifi = serial.includes(":");
      devices.push({
        serial,
        state,
        model: (modelMatch ? modelMatch[1] : deviceMatch ? deviceMatch[1] : "Android").replace(/_/g, " "),
        transport: isWifi ? "Wi-Fi" : "USB"
      });
    }
  }
  updateScrcpyState({ devices });
  return devices;
}

function stopScrcpy(reason = "scrcpy dihentikan") {
  if (scrcpyProc) {
    try {
      scrcpyProc.kill("SIGTERM");
    } catch (_err) {}
    scrcpyProc = null;
  }
  updateScrcpyState({
    running: false,
    pid: null,
    fps: null,
    message: reason
  });
}

async function startScrcpy(presetKey, manualTarget = "") {
  const preset = SCRCPY_PRESETS[presetKey];
  if (!preset) {
    pushScrcpyLog(`[ERROR] Preset tidak dikenal: ${presetKey}`);
    return;
  }

  if (scrcpyProc) {
    stopScrcpy("Mengganti mode scrcpy...");
    await new Promise((r) => setTimeout(r, 350));
  }

  const args = [...preset.args];

  // Jika mode Wi-Fi, pastikan adb connect ke IP manual atau terakhir
  if (preset.transport === "wifi") {
    const targetIp = manualTarget.trim() || readLastWifiIp();
    if (targetIp) {
      saveLastWifiIp(targetIp);
      broadcast({ event: "last_wifi", data: targetIp });
      pushScrcpyLog(`Menyambungkan ADB Wi-Fi ke ${targetIp}...`);
      const connRes = await runCommand("adb", ["connect", targetIp], 8000);
      if (connRes.stdout) pushScrcpyLog(connRes.stdout);
      if (connRes.stderr) pushScrcpyLog(connRes.stderr);
      // Jika pakai target spesifik, ganti -e dengan -s <targetIp>
      if (manualTarget.trim()) {
        const idx = args.indexOf("-e");
        if (idx !== -1) {
          args.splice(idx, 1, "-s", targetIp);
        }
      }
    }
  }

  pushScrcpyLog(`Menjalankan: scrcpy ${args.join(" ")}`);

  try {
    const scrcpyEnv = { ...process.env };
    const localServerPath = path.join(__dirname, "..", "scrcpy-server-v4.1");
    if (!scrcpyEnv.SCRCPY_SERVER_PATH && !fs.existsSync("/usr/share/scrcpy/scrcpy-server") && fs.existsSync(localServerPath)) {
      scrcpyEnv.SCRCPY_SERVER_PATH = localServerPath;
    }

    const child = spawn("scrcpy", args, {
      stdio: ["ignore", "pipe", "pipe"],
      env: scrcpyEnv
    });

    scrcpyProc = child;
    updateScrcpyState({
      running: true,
      preset: presetKey,
      label: preset.label,
      pid: child.pid,
      fps: null,
      message: `Aktif: ${preset.label}`
    });

    const handleOutput = (chunk) => {
      const text = chunk.toString();
      const lines = text.split(/\r?\n/);
      for (const line of lines) {
        if (!line.trim()) continue;
        // Parse FPS dari --print-fps (misal: "[server] INFO: 60 fps")
        const fpsMatch = line.match(/(\d+)\s*fps/i);
        if (fpsMatch) {
          const fpsVal = Number(fpsMatch[1]);
          if (scrcpyState.fps !== fpsVal) {
            updateScrcpyState({ fps: fpsVal });
          }
          continue;
        }
        pushScrcpyLog(line);
      }
    };

    child.stdout.on("data", handleOutput);
    child.stderr.on("data", handleOutput);

    child.on("error", (err) => {
      pushScrcpyLog(`[ERROR] Gagal menjalankan scrcpy: ${err.message}`);
      if (scrcpyProc === child) {
        scrcpyProc = null;
        updateScrcpyState({
          running: false,
          pid: null,
          fps: null,
          message: `Gagal menjalankan scrcpy: ${err.message}`
        });
      }
    });

    child.on("exit", (code) => {
      pushScrcpyLog(`scrcpy selesai (exit code: ${code ?? 0})`);
      if (scrcpyProc === child) {
        scrcpyProc = null;
        updateScrcpyState({
          running: false,
          pid: null,
          fps: null,
          message: code === 0 || code === null ? "scrcpy ditutup" : `scrcpy berhenti (code ${code})`
        });
      }
      refreshAdbDevices();
    });

    setTimeout(refreshAdbDevices, 1200);
  } catch (err) {
    pushScrcpyLog(`[ERROR] ${err.message}`);
    updateScrcpyState({
      running: false,
      pid: null,
      message: `Gagal: ${err.message}`
    });
  }
}

function openUrlInBrowser(url, appMode = false) {
  const candidates = appMode
    ? [
        { cmd: "google-chrome", args: [`--app=${url}`, "--window-size=1280,720"] },
        { cmd: "chromium", args: [`--app=${url}`, "--window-size=1280,720"] },
        { cmd: "chromium-browser", args: [`--app=${url}`, "--window-size=1280,720"] },
        { cmd: "xdg-open", args: [url] }
      ]
    : [
        { cmd: "google-chrome", args: [url] },
        { cmd: "chromium", args: [url] },
        { cmd: "firefox", args: [url] },
        { cmd: "xdg-open", args: [url] }
      ];

  const tryNext = (i) => {
    if (i >= candidates.length) {
      pushScrcpyLog(`[INFO] Silakan buka manual di browser: ${url}`);
      return;
    }
    const c = candidates[i];
    try {
      const p = spawn(c.cmd, c.args, { detached: true, stdio: "ignore" });
      p.on("error", () => tryNext(i + 1));
      p.unref();
      pushScrcpyLog(`Membuka ${url} via ${c.cmd}`);
    } catch (_e) {
      tryNext(i + 1);
    }
  };

  tryNext(0);
}

function openStageAppWindow() {
  openUrlInBrowser(`http://localhost:${PORT}/stage`, true);
}

// ======================== TIKTOK LIVE ========================
function pushEvent(evt) {
  const enriched = {
    id: `evt_${Date.now()}_${eventSeq++}`,
    timestamp: Date.now(),
    ...evt
  };
  if (["chat", "gift", "follow", "member"].includes(evt.event)) {
    recentEvents.push(enriched);
    if (recentEvents.length > 40) {
      recentEvents = recentEvents.slice(-40);
    }
  }
  broadcast(enriched);
  return enriched;
}

function updateStatus(patch) {
  connectionState = { ...connectionState, ...patch };
  broadcast({ event: "status", data: connectionState });
}

function extractUser(data) {
  const u = data?.user || data || {};
  const uniqueId = u.displayId || u.uniqueId || data?.uniqueId || "penonton";
  const nickname = u.nickname || data?.nickname || uniqueId;
  const avatar =
    u.avatarThumb?.url?.[0] ||
    u.avatarThumb?.urls?.[0] ||
    u.profilePicture?.urls?.[0] ||
    u.profilePictureUrl ||
    data?.profilePictureUrl ||
    "";

  const badges = [];
  const isMod = Boolean(u.isModerator || data?.isModerator || u.userRole === 2);
  const isSub = Boolean(u.isSubscriber || data?.isSubscriber);
  const gifterLevel = Number(u.gifterLevel || data?.gifterLevel || 0);
  const teamLevel = Number(u.teamMemberLevel || data?.teamMemberLevel || 0);

  if (isMod) badges.push({ type: "mod", label: "MOD" });
  if (isSub) badges.push({ type: "sub", label: "SUB" });
  if (teamLevel > 0) badges.push({ type: "team", label: `LV.${teamLevel}` });
  else if (gifterLevel >= 10) badges.push({ type: "gifter", label: `G${gifterLevel}` });

  return { uniqueId, nickname, avatar, badges };
}

function disconnectTikTok(reasonMessage = "Terputus dari TikTok LIVE") {
  connectionNonce++;
  if (tiktokConnection) {
    try {
      tiktokConnection.removeAllListeners?.();
      tiktokConnection.disconnect();
    } catch (_err) {}
    tiktokConnection = null;
  }
  updateStatus({
    state: "disconnected",
    connected: false,
    roomId: null,
    viewerCount: 0,
    message: reasonMessage
  });
}

async function connectToTikTok(rawUsername) {
  const cleanUser = String(rawUsername || "")
    .replace(/^@/, "")
    .trim();

  if (!cleanUser) {
    updateStatus({
      state: "error",
      connected: false,
      message: "Username TikTok tidak boleh kosong"
    });
    return;
  }

  disconnectTikTok(`Menghubungkan ke @${cleanUser}...`);
  const myNonce = ++connectionNonce;

  appConfig.username = cleanUser;
  saveConfig(appConfig);
  broadcast({ event: "config", data: appConfig });

  updateStatus({
    state: "connecting",
    connected: false,
    username: cleanUser,
    roomId: null,
    viewerCount: 0,
    message: `Menghubungkan ke @${cleanUser}...`
  });

  console.log(`[TikTok LIVE] Menghubungkan ke @${cleanUser}...`);

  try {
    const mod = await import("tiktok-live-connector");
    const TikTokLiveConnection = mod.TikTokLiveConnection;
    const WebcastEvent = mod.WebcastEvent;
    const ControlEvent = mod.ControlEvent;

    if (myNonce !== connectionNonce) return;

    const conn = new TikTokLiveConnection(cleanUser, {
      processInitialData: true,
      enableExtendedGiftInfo: false
    });
    tiktokConnection = conn;

    const state = await conn.connect();
    if (myNonce !== connectionNonce) {
      try {
        conn.disconnect();
      } catch (_e) {}
      return;
    }

    const initialViewers = Number(state.roomInfo?.data?.user_count || 0);
    const initialLikes = Number(state.roomInfo?.data?.like_count || 0);
    if (!Number.isNaN(initialLikes) && initialLikes > 0) {
      appConfig.widgets.likeCurrent = initialLikes;
      saveConfig(appConfig);
      broadcast({
        event: "widget_stats",
        data: {
          likeCurrent: appConfig.widgets.likeCurrent,
          followCurrent: appConfig.widgets.followCurrent,
          viewerCount: Number.isNaN(initialViewers) ? 0 : initialViewers
        }
      });
    }
    console.log(`[TikTok LIVE] Terhubung ke Room ID ${state.roomId} (@${cleanUser}) — ${initialViewers} penonton, ${initialLikes} like`);
    updateStatus({
      state: "connected",
      connected: true,
      username: cleanUser,
      roomId: state.roomId || null,
      viewerCount: Number.isNaN(initialViewers) ? 0 : initialViewers,
      message: `LIVE: @${cleanUser}`
    });

    conn.on(WebcastEvent.CHAT, (data) => {
      if (myNonce !== connectionNonce) return;
      const user = extractUser(data);
      const comment = String(data.content || data.comment || "").trim();
      if (!comment) return;
      pushEvent({
        event: "chat",
        data: {
          uniqueId: user.uniqueId,
          nickname: user.nickname,
          avatar: user.avatar,
          badges: user.badges,
          comment
        }
      });
    });

    conn.on(WebcastEvent.GIFT, (data) => {
      if (myNonce !== connectionNonce) return;
      const giftType = data.giftDetails?.giftType ?? data.giftType ?? 0;
      const repeatEnd = Boolean(data.repeatEnd ?? true);
      if (giftType === 1 && !repeatEnd) return;

      const user = extractUser(data);
      const giftName =
        data.giftDetails?.giftName ||
        data.gift?.name ||
        data.giftName ||
        "Gift";
      const repeatCount = Number(data.repeatCount || 1);
      const diamondCount = Number(data.giftDetails?.diamondCount ?? data.diamondCount ?? 0);
      const giftIcon =
        data.giftDetails?.giftImage?.url?.[0] ||
        data.giftDetails?.giftImage?.urls?.[0] ||
        data.giftPictureUrl ||
        "";

      pushEvent({
        event: "gift",
        data: {
          uniqueId: user.uniqueId,
          nickname: user.nickname,
          avatar: user.avatar,
          badges: user.badges,
          giftName,
          repeatCount,
          diamondCount,
          giftIcon
        }
      });
    });

    const recentFollowerSet = new Map();
    conn.on(WebcastEvent.FOLLOW, (data) => {
      if (myNonce !== connectionNonce) return;
      const user = extractUser(data);
      const now = Date.now();
      const prev = recentFollowerSet.get(user.uniqueId) || 0;
      if (now - prev > 30000) {
        recentFollowerSet.set(user.uniqueId, now);
        appConfig.widgets.followCurrent = Number(appConfig.widgets.followCurrent || 0) + 1;
        saveConfig(appConfig);
        broadcast({
          event: "widget_stats",
          data: {
            likeCurrent: appConfig.widgets.likeCurrent,
            followCurrent: appConfig.widgets.followCurrent,
            lastFollower: user.nickname,
            viewerCount: connectionState.viewerCount
          }
        });
      }
      pushEvent({
        event: "follow",
        data: { uniqueId: user.uniqueId, nickname: user.nickname, avatar: user.avatar }
      });
    });

    conn.on(WebcastEvent.MEMBER, (data) => {
      if (myNonce !== connectionNonce) return;
      const user = extractUser(data);
      pushEvent({
        event: "member",
        data: { uniqueId: user.uniqueId, nickname: user.nickname, avatar: user.avatar }
      });
    });

    let lastLikeSave = 0;
    conn.on(WebcastEvent.LIKE, (data) => {
      if (myNonce !== connectionNonce) return;
      const user = extractUser(data);
      const likeCount = Number(data.count || data.likeCount || 1);
      const totalLikeCount = Number(data.total || data.totalLikeCount || 0);
      const nextLikes = Math.max(
        Number(appConfig.widgets.likeCurrent || 0) + likeCount,
        totalLikeCount
      );
      appConfig.widgets.likeCurrent = nextLikes;
      if (Date.now() - lastLikeSave > 5000) {
        lastLikeSave = Date.now();
        saveConfig(appConfig);
      }
      broadcast({
        event: "widget_stats",
        data: {
          likeCurrent: nextLikes,
          followCurrent: appConfig.widgets.followCurrent,
          lastLiker: user.nickname,
          lastLikeDelta: likeCount,
          viewerCount: connectionState.viewerCount
        }
      });
      broadcast({
        event: "like",
        data: {
          uniqueId: user.uniqueId,
          nickname: user.nickname,
          avatar: user.avatar,
          likeCount,
          totalLikeCount: nextLikes
        }
      });
    });

    if (WebcastEvent.ROOM_USER) {
      conn.on(WebcastEvent.ROOM_USER, (data) => {
        if (myNonce !== connectionNonce) return;
        const viewerCount = Number(data.total ?? data.viewerCount ?? data.mUser ?? 0);
        if (!Number.isNaN(viewerCount)) {
          connectionState.viewerCount = viewerCount;
          broadcast({ event: "viewers", data: { viewerCount } });
        }
      });
    }

    conn.on(WebcastEvent.STREAM_END, () => {
      if (myNonce !== connectionNonce) return;
      updateStatus({
        state: "disconnected",
        connected: false,
        roomId: null,
        viewerCount: 0,
        message: `Siaran LIVE @${cleanUser} berakhir`
      });
    });

    if (ControlEvent?.DISCONNECTED) {
      conn.on(ControlEvent.DISCONNECTED, () => {
        if (myNonce !== connectionNonce) return;
        updateStatus({
          state: "disconnected",
          connected: false,
          message: `Koneksi ke @${cleanUser} terputus`
        });
      });
    }
  } catch (err) {
    if (myNonce !== connectionNonce) return;
    const rawMsg = err?.message || String(err);
    console.error(`[TikTok LIVE] Gagal terhubung ke @${cleanUser}:`, rawMsg);

    let friendly = `Gagal konek @${cleanUser}`;
    if (/offline|not live|room_id|LIVE has ended|isn't online/i.test(rawMsg)) {
      friendly = `@${cleanUser} sedang tidak LIVE (atau username salah)`;
    } else if (/rate|429|too many/i.test(rawMsg)) {
      friendly = `Limit koneksi sementara dari TikTok, coba lagi beberapa detik`;
    } else {
      friendly = `Gagal konek @${cleanUser}: ${rawMsg.slice(0, 120)}`;
    }

    updateStatus({
      state: "error",
      connected: false,
      roomId: null,
      viewerCount: 0,
      message: friendly
    });
  }
}

function sendTestEvent(kind) {
  const sampleUsers = [
    { uniqueId: "raka_gaming", nickname: "Raka Gaming", badges: [{ type: "mod", label: "MOD" }] },
    { uniqueId: "nadia_live", nickname: "Nadia ✨", badges: [{ type: "sub", label: "SUB" }] },
    { uniqueId: "budi_pro", nickname: "Budi Pro Player", badges: [{ type: "team", label: "LV.8" }] },
    { uniqueId: "dimas_santuy", nickname: "Dimas Santuy", badges: [] }
  ];
  const sampleComments = [
    "Gass bang clutch 1v4! 🔥🔥",
    "Bang main pake senjata apa nih? Keren banget aim-nya!",
    "Hadir dari Bandung bang, semangat live-nya!",
    "Wkwkwk musuhnya kaget langsung rata 😂",
    "Suara game sama mic udah pas banget bang, jernih!"
  ];

  const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];

  if (kind === "gift") {
    pushEvent({
      event: "gift",
      data: {
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: "",
        badges: user.badges,
        giftName: "Mawar (Rose)",
        repeatCount: Math.floor(Math.random() * 5) + 1,
        diamondCount: 1,
        giftIcon: ""
      }
    });
  } else if (kind === "follow") {
    pushEvent({
      event: "follow",
      data: { uniqueId: user.uniqueId, nickname: user.nickname, avatar: "" }
    });
  } else if (kind === "join") {
    pushEvent({
      event: "member",
      data: { uniqueId: user.uniqueId, nickname: user.nickname, avatar: "" }
    });
  } else {
    const comment = sampleComments[Math.floor(Math.random() * sampleComments.length)];
    pushEvent({
      event: "chat",
      data: {
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: "",
        badges: user.badges,
        comment
      }
    });
  }
}

function clamp(n, min, max, fallback) {
  const v = Number(n);
  if (Number.isNaN(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function sanitizeBox(patchBox, fallback, allowRadius = false) {
  const out = {
    x: clamp(patchBox.x, -50, 98, fallback.x),
    y: clamp(patchBox.y, -50, 98, fallback.y),
    width: clamp(patchBox.width, 6, 150, fallback.width),
    height: clamp(patchBox.height, 6, 150, fallback.height),
    zIndex: clamp(patchBox.zIndex, 1, 99, fallback.zIndex ?? 1),
    visible: patchBox.visible !== undefined ? Boolean(patchBox.visible) : fallback.visible !== false,
    locked: patchBox.locked !== undefined ? Boolean(patchBox.locked) : Boolean(fallback.locked)
  };
  if (allowRadius) {
    out.borderRadius = clamp(patchBox.borderRadius, 0, 50, fallback.borderRadius ?? 0);
  }
  return out;
}

function sanitizeElement(el, idx) {
  if (!el || typeof el !== "object") return null;
  const type = ["text", "overlay", "image"].includes(el.type) ? el.type : "text";
  const id = typeof el.id === "string" && el.id.trim() ? el.id.trim().slice(0, 40) : `el_${Date.now()}_${idx}`;
  const safeUrl = (u) => {
    const s = String(u || "").trim();
    if (!s) return "";
    if (/^(https?:\/\/|\/|data:image\/)/i.test(s)) return s.slice(0, 450000);
    return `https://${s}`.slice(0, 2000);
  };
  return {
    id,
    type,
    label: String(el.label || (type === "overlay" ? "Link Overlay" : type === "image" ? "Gambar" : "Teks")).slice(0, 60),
    content: String(el.content || "").slice(0, 300),
    url: type === "text" ? "" : safeUrl(el.url),
    x: clamp(el.x, -40, 98, 5),
    y: clamp(el.y, -40, 98, 5),
    width: clamp(el.width, 6, 150, type === "overlay" ? 55 : 48),
    height: clamp(el.height, 4, 150, type === "overlay" ? 30 : 12),
    zIndex: clamp(el.zIndex, 1, 99, 15 + idx),
    fontSize: clamp(el.fontSize, 8, 60, 16),
    color: typeof el.color === "string" && /^#[0-9a-fA-F]{6}$/.test(el.color) ? el.color : "#ffffff",
    bgColor: typeof el.bgColor === "string" && /^#[0-9a-fA-F]{6}$/.test(el.bgColor) ? el.bgColor : "#0f172a",
    bgOpacity: clamp(el.bgOpacity, 0, 100, type === "text" ? 72 : 0),
    bold: el.bold !== false,
    align: ["left", "center", "right"].includes(el.align) ? el.align : "center",
    visible: el.visible !== false,
    locked: Boolean(el.locked)
  };
}

function sanitizeConfig(patch) {
  const next = {
    ...appConfig,
    videoBox: { ...DEFAULT_CONFIG.videoBox, ...(appConfig.videoBox || {}) },
    camBox: { ...DEFAULT_CONFIG.camBox, ...(appConfig.camBox || {}) },
    chatBox: { ...DEFAULT_CONFIG.chatBox, ...(appConfig.chatBox || {}) },
    elements: Array.isArray(appConfig.elements) ? [...appConfig.elements] : [],
    stream: { ...appConfig.stream },
    widgets: { ...DEFAULT_CONFIG.widgets, ...(appConfig.widgets || {}) }
  };
  const validThemes = ["gaming-neon", "glass-clean", "compact-box", "transparent-text"];
  if (validThemes.includes(patch.theme)) next.theme = patch.theme;
  if (patch.fontSize !== undefined) next.fontSize = clamp(patch.fontSize, 7, 36, 16);
  if (patch.bgOpacity !== undefined) next.bgOpacity = clamp(patch.bgOpacity, 0, 100, 74);
  if (patch.maxMessages !== undefined) next.maxMessages = clamp(patch.maxMessages, 3, 40, 12);
  if (patch.autoHideSeconds !== undefined) next.autoHideSeconds = clamp(patch.autoHideSeconds, 0, 300, 0);

  for (const key of [
    "showAvatar",
    "showUsername",
    "showBadges",
    "showGift",
    "showFollow",
    "showJoin",
    "showLike",
    "showViewerBadge",
    "randomNameColor"
  ]) {
    if (typeof patch[key] === "boolean") next[key] = patch[key];
  }

  if (patch.align === "left" || patch.align === "right") next.align = patch.align;
  if (patch.direction === "bottom" || patch.direction === "top") next.direction = patch.direction;
  if (typeof patch.accentColor === "string" && /^#[0-9a-fA-F]{6}$/.test(patch.accentColor)) {
    next.accentColor = patch.accentColor;
  }
  if (["fill", "16:9", "9:16"].includes(patch.stageAspect)) next.stageAspect = patch.stageAspect;
  if (["contain", "cover"].includes(patch.videoFit)) next.videoFit = patch.videoFit;

  if (patch.videoBox && typeof patch.videoBox === "object") {
    next.videoBox = sanitizeBox(patch.videoBox, next.videoBox, true);
  }
  if (patch.camBox && typeof patch.camBox === "object") {
    next.camBox = sanitizeBox(patch.camBox, next.camBox, true);
  }
  if (patch.chatBox && typeof patch.chatBox === "object") {
    next.chatBox = sanitizeBox(patch.chatBox, next.chatBox, false);
  }

  if (Array.isArray(patch.elements)) {
    next.elements = patch.elements
      .slice(0, 20)
      .map((el, idx) => sanitizeElement(el, idx))
      .filter(Boolean);
  }

  if (patch.stream && typeof patch.stream === "object") {
    const s = patch.stream;
    if (["tiktok", "youtube", "twitch", "facebook", "custom"].includes(s.platform)) {
      next.stream.platform = s.platform;
    }
    if (typeof s.rtmpUrl === "string") next.stream.rtmpUrl = s.rtmpUrl.trim().slice(0, 300);
    if (typeof s.streamKey === "string") next.stream.streamKey = s.streamKey.trim().slice(0, 300);
    if (["720p", "1080p"].includes(s.resolution)) next.stream.resolution = s.resolution;
    if (s.fps !== undefined) next.stream.fps = Number(s.fps) === 60 ? 60 : 30;
    if (s.bitrateKbps !== undefined) next.stream.bitrateKbps = clamp(s.bitrateKbps, 1000, 12000, 3500);
    if (typeof s.captureDesktopAudio === "boolean") next.stream.captureDesktopAudio = s.captureDesktopAudio;
    if (typeof s.captureMic === "boolean") next.stream.captureMic = s.captureMic;
  }

  if (patch.widgets && typeof patch.widgets === "object") {
    const w = patch.widgets;
    const validWThemes = ["neon-glass", "tiktok-pill", "minimal"];
    if (typeof w.likeTitle === "string") next.widgets.likeTitle = w.likeTitle.trim().slice(0, 50) || "TOTAL LIKE";
    if (w.likeGoal !== undefined) next.widgets.likeGoal = clamp(w.likeGoal, 0, 100000000, 10000);
    if (w.likeCurrent !== undefined) next.widgets.likeCurrent = clamp(w.likeCurrent, 0, 100000000, 0);
    if (validWThemes.includes(w.likeTheme)) next.widgets.likeTheme = w.likeTheme;
    if (typeof w.likeColor === "string" && /^#[0-9a-fA-F]{6}$/.test(w.likeColor)) next.widgets.likeColor = w.likeColor;
    if (w.likeScale !== undefined) next.widgets.likeScale = clamp(w.likeScale, 60, 200, 100);
    if (typeof w.likeShowBar === "boolean") next.widgets.likeShowBar = w.likeShowBar;

    if (typeof w.followTitle === "string") next.widgets.followTitle = w.followTitle.trim().slice(0, 50) || "TARGET FOLLOWER";
    if (w.followGoal !== undefined) next.widgets.followGoal = clamp(w.followGoal, 1, 10000000, 50);
    if (w.followCurrent !== undefined) next.widgets.followCurrent = clamp(w.followCurrent, 0, 10000000, 0);
    if (validWThemes.includes(w.followTheme)) next.widgets.followTheme = w.followTheme;
    if (typeof w.followColor === "string" && /^#[0-9a-fA-F]{6}$/.test(w.followColor)) next.widgets.followColor = w.followColor;
    if (w.followScale !== undefined) next.widgets.followScale = clamp(w.followScale, 60, 200, 100);
    if (typeof w.followShowToast === "boolean") next.widgets.followShowToast = w.followShowToast;

    if (validWThemes.includes(w.statsTheme)) next.widgets.statsTheme = w.statsTheme;
    if (w.statsScale !== undefined) next.widgets.statsScale = clamp(w.statsScale, 60, 200, 100);
  }

  return next;
}

// ======================== DIRECT RTMP STREAMING ENGINE ========================
let rtmpFfmpegProc = null;
let rtmpPwAudioProc = null;
let activeRtmpWs = null;
let rtmpSecretKey = "";
let rtmpLogs = [];
let rtmpState = {
  streaming: false,
  mode: null, // "rtmp" | "local"
  startedAt: null,
  fps: 0,
  bitrate: "",
  message: "Siap Go Live langsung (tanpa OBS)",
  lastRecordFile: ""
};

function maskSecret(text) {
  let out = String(text || "");
  if (rtmpSecretKey && rtmpSecretKey.length >= 4) {
    out = out.split(rtmpSecretKey).join("****");
  }
  return out;
}

function pushRtmpLog(line) {
  const clean = maskSecret(line).trim();
  if (!clean) return;
  const entry = `[${new Date().toLocaleTimeString("id-ID")}] ${clean}`;
  rtmpLogs.push(entry);
  if (rtmpLogs.length > 60) rtmpLogs = rtmpLogs.slice(-60);
  broadcast({ event: "rtmp_log", data: entry });
}

function updateRtmpState(patch) {
  rtmpState = { ...rtmpState, ...patch };
  broadcast({ event: "rtmp_status", data: rtmpState });
}

function stopRtmpStream(reason = "Siaran RTMP dihentikan") {
  if (rtmpPwAudioProc) {
    try { rtmpPwAudioProc.kill("SIGTERM"); } catch (_e) {}
    rtmpPwAudioProc = null;
  }
  if (rtmpFfmpegProc) {
    try {
      rtmpFfmpegProc.stdin?.end();
      rtmpFfmpegProc.kill("SIGTERM");
    } catch (_e) {}
    rtmpFfmpegProc = null;
  }
  if (activeRtmpWs) {
    try {
      if (activeRtmpWs.readyState === WebSocket.OPEN) activeRtmpWs.close();
    } catch (_e) {}
    activeRtmpWs = null;
  }
  rtmpSecretKey = "";
  updateRtmpState({
    streaming: false,
    mode: null,
    startedAt: null,
    fps: 0,
    bitrate: "",
    message: reason
  });
}

rtmpWss.on("connection", (ws) => {
  let started = false;

  ws.on("message", (data, isBinary) => {
    if (!isBinary && !started) {
      try {
        const cfg = JSON.parse(data.toString());
        if (cfg.type !== "start") return;

        stopRtmpStream("Memulai sesi siaran baru...");
        activeRtmpWs = ws;
        started = true;

        const isLocal = Boolean(cfg.testLocalRecord);
        const rtmpUrl = String(cfg.rtmpUrl || appConfig.stream.rtmpUrl || "").trim();
        const streamKey = String(cfg.streamKey || appConfig.stream.streamKey || "").trim();
        rtmpSecretKey = streamKey;

        let outputTarget = "";
        if (isLocal) {
          fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
          const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
          outputTarget = path.join(RECORDINGS_DIR, `live-test-${stamp}.flv`);
        } else {
          if (!rtmpUrl || !/^rtmps?:\/\//i.test(rtmpUrl)) {
            pushRtmpLog("[ERROR] URL RTMP tidak valid (harus diawali rtmp:// atau rtmps://)");
            updateRtmpState({ streaming: false, message: "URL RTMP tidak valid" });
            ws.close();
            return;
          }
          outputTarget = streamKey
            ? `${rtmpUrl.replace(/\/+$/, "")}/${streamKey.replace(/^\/+/, "")}`
            : rtmpUrl;
        }

        const isPortrait = (cfg.aspect || appConfig.stageAspect) === "9:16";
        const is1080 = (cfg.resolution || appConfig.stream.resolution) === "1080p";
        const width = isPortrait ? (is1080 ? 1080 : 720) : (is1080 ? 1920 : 1280);
        const height = isPortrait ? (is1080 ? 1920 : 1280) : (is1080 ? 1080 : 720);
        const fps = Number(cfg.fps || appConfig.stream.fps) === 60 ? 60 : 30;
        const bitrate = clamp(cfg.bitrateKbps || appConfig.stream.bitrateKbps, 1000, 12000, 3500);
        const hasBrowserAudio = Boolean(cfg.hasBrowserAudio);
        const wantDesktopAudio = Boolean(cfg.captureDesktopAudio) && fs.existsSync("/usr/bin/pw-cat");

        const ffArgs = [
          "-hide_banner",
          "-loglevel", "info",
          "-fflags", "+genpts+discardcorrupt",
          "-thread_queue_size", "1024",
          "-f", "webm",
          "-i", "pipe:0"
        ];

        let stdioCfg = ["pipe", "pipe", "pipe"];
        if (wantDesktopAudio) {
          ffArgs.push(
            "-thread_queue_size", "1024",
            "-f", "s16le",
            "-ar", "48000",
            "-ac", "2",
            "-i", "pipe:3"
          );
          stdioCfg = ["pipe", "pipe", "pipe", "pipe"];
        } else if (!hasBrowserAudio) {
          ffArgs.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100");
        }

        if (wantDesktopAudio && hasBrowserAudio) {
          ffArgs.push(
            "-filter_complex",
            "[0:a]aresample=48000,volume=1.15[mic];[1:a]volume=0.95[desk];[mic][desk]amix=inputs=2:duration=first:dropout_transition=2[aout]",
            "-map", "0:v:0",
            "-map", "[aout]"
          );
        } else if (wantDesktopAudio && !hasBrowserAudio) {
          ffArgs.push("-map", "0:v:0", "-map", "1:a:0");
        } else if (!wantDesktopAudio && hasBrowserAudio) {
          ffArgs.push("-map", "0:v:0", "-map", "0:a:0");
        } else {
          ffArgs.push("-map", "0:v:0", "-map", "1:a:0", "-shortest");
        }

        ffArgs.push(
          "-vf",
          `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black,format=yuv420p`,
          "-c:v", "libx264",
          "-profile:v", "main",
          "-level", "4.1",
          "-preset", "veryfast",
          "-tune", "zerolatency",
          "-b:v", `${bitrate}k`,
          "-maxrate", `${bitrate}k`,
          "-bufsize", `${bitrate * 2}k`,
          "-r", String(fps),
          "-g", String(fps * 2),
          "-keyint_min", String(fps * 2),
          "-sc_threshold", "0",
          "-pix_fmt", "yuv420p",
          "-c:a", "aac",
          "-b:a", "128k",
          "-ar", "44100",
          "-flvflags", "no_duration_filesize",
          "-f", "flv",
          outputTarget
        );

        pushRtmpLog(
          `Memulai ${isLocal ? "Rekam Tes Lokal" : "Go Live RTMP"} (${width}x${height} @${fps}fps, ${bitrate}kbps, DesktopAudio=${wantDesktopAudio ? "ON" : "OFF"}, Mic=${hasBrowserAudio ? "ON" : "OFF"})`
        );

        const ff = spawn(FFMPEG_BIN, ffArgs, { stdio: stdioCfg });
        rtmpFfmpegProc = ff;

        ff.stdin.on("error", () => {});
        ff.stdout.on("error", () => {});
        ff.stderr.on("error", () => {});

        if (wantDesktopAudio && ff.stdio[3]) {
          ff.stdio[3].on("error", () => {});
          const pw = spawn(
            "pw-cat",
            ["-r", "--raw", "-P", "{ stream.capture.sink=true }", "--format=s16", "--rate=48000", "--channels=2", "-"],
            { stdio: ["ignore", "pipe", "pipe"] }
          );
          rtmpPwAudioProc = pw;
          pw.stdout.pipe(ff.stdio[3]);
          pw.stdout.on("error", () => {});
          pw.stderr.on("error", () => {});
          pw.on("error", (err) => pushRtmpLog(`[Audio] pw-cat error: ${err.message}`));
        }

        updateRtmpState({
          streaming: true,
          mode: isLocal ? "local" : "rtmp",
          startedAt: Date.now(),
          fps: 0,
          bitrate: `${bitrate}k`,
          lastRecordFile: isLocal ? outputTarget : rtmpState.lastRecordFile,
          message: isLocal ? `Merekam tes lokal: ${path.basename(outputTarget)}` : "ON AIR — Live ke RTMP!"
        });

        let loggedConnected = false;
        ff.stderr.on("data", (chunk) => {
          const text = chunk.toString();
          const fpsM = text.match(/fps=\s*([\d.]+)/);
          const brM = text.match(/bitrate=\s*([^\s]+)/);
          if (fpsM || brM) {
            if (!loggedConnected) {
              loggedConnected = true;
              pushRtmpLog(`[OK] Stream aktif terkirim (${isLocal ? "file lokal" : rtmpUrl})`);
            }
            updateRtmpState({
              fps: fpsM ? Math.round(Number(fpsM[1])) : rtmpState.fps,
              bitrate: brM ? brM[1] : rtmpState.bitrate
            });
            return;
          }
          for (const line of text.split(/\r?\n/)) {
            if (/Output #0|error|failed|refused|denied|invalid|rtmp|broken|connection|warning|closing|eof/i.test(line)) {
              pushRtmpLog(line);
            }
          }
        });

        ff.on("error", (err) => {
          pushRtmpLog(`[ERROR] FFmpeg gagal jalan: ${err.message}`);
          stopRtmpStream(`FFmpeg error: ${err.message}`);
        });

        ff.on("exit", (code) => {
          pushRtmpLog(`FFmpeg selesai (exit code: ${code ?? 0})`);
          if (rtmpFfmpegProc === ff) {
            rtmpFfmpegProc = null;
            stopRtmpStream(
              isLocal
                ? `Rekaman tes tersimpan: ${path.basename(outputTarget)}`
                : code === 0 || code === null
                  ? "Siaran LIVE selesai"
                  : `Siaran terhenti (code ${code}) — cek URL/Stream Key`
            );
          }
        });
      } catch (err) {
        pushRtmpLog(`[ERROR] Start stream gagal: ${err.message}`);
      }
      return;
    }

    if (isBinary && rtmpFfmpegProc && rtmpFfmpegProc.stdin && !rtmpFfmpegProc.stdin.destroyed) {
      try {
        rtmpFfmpegProc.stdin.write(data);
      } catch (_e) {}
    }
  });

  ws.on("close", () => {
    if (activeRtmpWs === ws) {
      stopRtmpStream(rtmpState.mode === "local" ? `Rekaman tes selesai (${path.basename(rtmpState.lastRecordFile || "")})` : "Siaran LIVE dihentikan");
    }
  });
});

// ======================== WEBSOCKET ROUTER ========================
wss.on("connection", (ws) => {
  ws.send(
    JSON.stringify({
      event: "init",
      data: {
        status: connectionState,
        scrcpy: scrcpyState,
        scrcpyLogs,
        rtmp: rtmpState,
        rtmpLogs,
        lastWifiIp: readLastWifiIp(),
        presets: Object.entries(SCRCPY_PRESETS).map(([key, val]) => ({
          key,
          label: val.label,
          transport: val.transport
        })),
        config: appConfig,
        pinned: pinnedMessage,
        history: recentEvents
      }
    })
  );

  ws.on("message", async (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      switch (msg.type) {
        // TikTok LIVE
        case "connect_tiktok":
          if (msg.username) connectToTikTok(msg.username);
          break;
        case "auto_connect_if_idle":
          if (
            msg.username &&
            (!connectionState.connected ||
              connectionState.username.toLowerCase() !==
                String(msg.username).replace(/^@/, "").trim().toLowerCase())
          ) {
            connectToTikTok(msg.username);
          }
          break;
        case "disconnect_tiktok":
          disconnectTikTok("Koneksi diputus manual");
          break;
        case "update_config":
          if (msg.config && typeof msg.config === "object") {
            appConfig = sanitizeConfig(msg.config);
            saveConfig(appConfig);
            broadcast({ event: "config", data: appConfig });
          }
          break;
        case "pin_message":
          pinnedMessage = msg.message || null;
          broadcast({ event: "pin", data: pinnedMessage });
          break;
        case "clear_chat":
          recentEvents = [];
          pinnedMessage = null;
          broadcast({ event: "clear" });
          break;
        case "test_event":
          sendTestEvent(msg.kind || "chat");
          break;
        case "test_like_burst": {
          const delta = clamp(msg.amount ?? 150, 1, 100000, 150);
          appConfig.widgets.likeCurrent = Number(appConfig.widgets.likeCurrent || 0) + delta;
          saveConfig(appConfig);
          broadcast({
            event: "widget_stats",
            data: {
              likeCurrent: appConfig.widgets.likeCurrent,
              followCurrent: appConfig.widgets.followCurrent,
              lastLiker: "Penonton Tes",
              lastLikeDelta: delta,
              viewerCount: connectionState.viewerCount
            }
          });
          broadcast({ event: "config", data: appConfig });
          break;
        }
        case "test_follow_goal": {
          appConfig.widgets.followCurrent = Number(appConfig.widgets.followCurrent || 0) + 1;
          saveConfig(appConfig);
          broadcast({
            event: "widget_stats",
            data: {
              likeCurrent: appConfig.widgets.likeCurrent,
              followCurrent: appConfig.widgets.followCurrent,
              lastFollower: "Nadia ✨",
              viewerCount: connectionState.viewerCount
            }
          });
          broadcast({ event: "config", data: appConfig });
          sendTestEvent("follow");
          break;
        }
        case "reset_likes":
          appConfig.widgets.likeCurrent = 0;
          saveConfig(appConfig);
          broadcast({ event: "config", data: appConfig });
          broadcast({
            event: "widget_stats",
            data: { likeCurrent: 0, followCurrent: appConfig.widgets.followCurrent, viewerCount: connectionState.viewerCount }
          });
          break;
        case "reset_followers":
          appConfig.widgets.followCurrent = 0;
          saveConfig(appConfig);
          broadcast({ event: "config", data: appConfig });
          broadcast({
            event: "widget_stats",
            data: { likeCurrent: appConfig.widgets.likeCurrent, followCurrent: 0, viewerCount: connectionState.viewerCount }
          });
          break;

        // scrcpy & ADB
        case "adb_refresh":
          await refreshAdbDevices();
          break;
        case "adb_restart": {
          pushScrcpyLog("Merestart ADB Server...");
          await runCommand("adb", ["kill-server"], 5000);
          const startRes = await runCommand("adb", ["start-server"], 8000);
          if (startRes.stdout) pushScrcpyLog(startRes.stdout);
          if (startRes.stderr) pushScrcpyLog(startRes.stderr);
          await refreshAdbDevices();
          pushScrcpyLog("ADB Server siap.");
          break;
        }
        case "adb_connect": {
          const target = String(msg.target || "").trim();
          if (!target) break;
          saveLastWifiIp(target);
          broadcast({ event: "last_wifi", data: target });
          pushScrcpyLog(`adb connect ${target}...`);
          const res = await runCommand("adb", ["connect", target], 8000);
          pushScrcpyLog(res.stdout || res.stderr || "Selesai");
          await refreshAdbDevices();
          break;
        }
        case "adb_pair": {
          const addr = String(msg.addr || "").trim();
          const code = String(msg.code || "").trim();
          if (!addr || !code) break;
          pushScrcpyLog(`adb pair ${addr}...`);
          const res = await runCommand("adb", ["pair", addr, code], 10000);
          pushScrcpyLog(res.stdout || res.stderr || "Pairing selesai");
          break;
        }
        case "adb_disconnect": {
          pushScrcpyLog("Memutuskan semua koneksi ADB Wi-Fi...");
          const res = await runCommand("adb", ["disconnect"], 6000);
          pushScrcpyLog(res.stdout || res.stderr || "Semua koneksi Wi-Fi diputus");
          await refreshAdbDevices();
          break;
        }
        case "scrcpy_start":
          await startScrcpy(msg.preset, msg.target || "");
          break;
        case "scrcpy_stop":
          stopScrcpy("scrcpy dihentikan dari dashboard");
          break;
        case "open_stage_window":
          openStageAppWindow();
          break;
        case "open_dashboard_chrome":
          openUrlInBrowser(`http://localhost:${PORT}`, false);
          break;
        case "rtmp_stop":
          stopRtmpStream("Siaran dihentikan dari dashboard");
          break;
      }
    } catch (_err) {}
  });
});

// Cleanup scrcpy & FFmpeg saat server ditutup
process.on("SIGINT", () => {
  stopRtmpStream();
  stopScrcpy();
  process.exit(0);
});
process.on("SIGTERM", () => {
  stopRtmpStream();
  stopScrcpy();
  process.exit(0);
});

function getLanIPs() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === "IPv4" && !iface.internal) {
        ips.push({ name, address: iface.address });
      }
    }
  }
  return ips;
}

server.listen(PORT, "0.0.0.0", () => {
  refreshAdbDevices();
  const lanIPs = getLanIPs();
  console.log("================================================================");
  console.log("  LIVE GAMING STUDIO — scrcpy + TikTok Chat (1 LOCALHOST)");
  console.log("================================================================");
  console.log(`  Dashboard Kontrol : http://localhost:${PORT}`);
  console.log(`  Stage OBS Capture : http://localhost:${PORT}/stage`);
  console.log(`  Overlay Chat Saja : http://localhost:${PORT}/overlay`);
  if (lanIPs.length > 0) {
    lanIPs.forEach(({ name, address }) => {
      console.log(`  Akses LAN (${name}) : http://${address}:${PORT}`);
    });
  }
  console.log("================================================================");
});
