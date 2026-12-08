(() => {
  // Status pills & Metric Tiles
  const pageTitle = document.getElementById("pageTitle");
  const statViewers = document.getElementById("statViewers");
  const statFps = document.getElementById("statFps");
  const statDevices = document.getElementById("statDevices");
  const statChatCount = document.getElementById("statChatCount");

  const scrcpyStatusBadge = document.getElementById("scrcpyStatusBadge");
  const scrcpyStatusText = document.getElementById("scrcpyStatusText");
  const fpsChip = document.getElementById("fpsChip");

  const statusBadge = document.getElementById("statusBadge");
  const statusText = document.getElementById("statusText");
  const viewerChip = document.getElementById("viewerChip");

  // Top connect & stage controls
  const connectForm = document.getElementById("connectForm");
  const usernameInput = document.getElementById("usernameInput");
  const connectBtn = document.getElementById("connectBtn");
  const disconnectBtn = document.getElementById("disconnectBtn");

  const openStageAppBtn = document.getElementById("openStageAppBtn");
  const copyOverlayBtn = document.getElementById("copyOverlayBtn");

  // scrcpy & ADB controls
  const refreshAdbBtn = document.getElementById("refreshAdbBtn");
  const restartAdbBtn = document.getElementById("restartAdbBtn");
  const stopScrcpyBtn = document.getElementById("stopScrcpyBtn");
  const deviceList = document.getElementById("deviceList");
  const wifiIpInput = document.getElementById("wifiIpInput");
  const adbConnectBtn = document.getElementById("adbConnectBtn");
  const adbDisconnectBtn = document.getElementById("adbDisconnectBtn");
  const togglePairBtn = document.getElementById("togglePairBtn");
  const pairBox = document.getElementById("pairBox");
  const pairAddrInput = document.getElementById("pairAddrInput");
  const pairCodeInput = document.getElementById("pairCodeInput");
  const adbPairBtn = document.getElementById("adbPairBtn");
  const scrcpyLogBox = document.getElementById("scrcpyLogBox");

  // Moderation & Pin
  const moderationFeed = document.getElementById("moderationFeed");
  const pinnedBar = document.getElementById("pinnedBar");
  const pinnedBarText = document.getElementById("pinnedBarText");
  const unpinBtn = document.getElementById("unpinBtn");
  const clearChatBtn = document.getElementById("clearChatBtn");

  // Preview Canvas elements (OBS-style)
  const previewCanvas = document.getElementById("previewCanvas");
  const previewVideoLayer = document.getElementById("previewVideoLayer");
  const previewScrcpyVideo = document.getElementById("previewScrcpyVideo");
  const previewSnapshotImg = document.getElementById("previewSnapshotImg");
  const previewEmptyHint = document.getElementById("previewEmptyHint");
  const previewErrorBox = document.getElementById("previewErrorBox");
  const previewErrorText = document.getElementById("previewErrorText");
  const openChromeDashBtn = document.getElementById("openChromeDashBtn");
  const previewPickScrcpyBtn = document.getElementById("previewPickScrcpyBtn");
  const previewSnapBtn = document.getElementById("previewSnapBtn");
  const previewCenterPickBtn = document.getElementById("previewCenterPickBtn");
  const previewCamBtn = document.getElementById("previewCamBtn");
  const previewCamLayer = document.getElementById("previewCamLayer");
  const previewCamVideo = document.getElementById("previewCamVideo");
  const previewChatLayer = document.getElementById("previewChatLayer");
  const previewEditPosBtn = document.getElementById("previewEditPosBtn");
  const previewRatioBadge = document.getElementById("previewRatioBadge");
  const previewStageLabel = document.getElementById("previewStageLabel");
  const snapGuideV = document.getElementById("snapGuideV");
  const snapGuideH = document.getElementById("snapGuideH");
  const obsSelectionBox = document.getElementById("obsSelectionBox");
  const obsSelLabel = document.getElementById("obsSelLabel");
  const transformBar = document.getElementById("transformBar");
  const transformName = document.getElementById("transformName");
  const tfLockBtn = document.getElementById("tfLockBtn");
  const tfScaleRange = document.getElementById("tfScaleRange");
  const tfScaleVal = document.getElementById("tfScaleVal");
  const tfVideoTools = document.getElementById("tfVideoTools");
  const tfVideoFitSelect = document.getElementById("tfVideoFitSelect");
  const previewAddSourceBtn = document.getElementById("previewAddSourceBtn");

  // Customizer controls
  const stageAspectSelect = document.getElementById("stageAspectSelect");
  const videoFitSelect = document.getElementById("videoFitSelect");
  const resetChatPosBtn = document.getElementById("resetChatPosBtn");

  const themeSelect = document.getElementById("themeSelect");
  const alignSelect = document.getElementById("alignSelect");
  const directionSelect = document.getElementById("directionSelect");
  const fontSizeRange = document.getElementById("fontSizeRange");
  const fontSizeVal = document.getElementById("fontSizeVal");
  const bgOpacityRange = document.getElementById("bgOpacityRange");
  const bgOpacityVal = document.getElementById("bgOpacityVal");
  const maxMessagesRange = document.getElementById("maxMessagesRange");
  const maxMessagesVal = document.getElementById("maxMessagesVal");
  const autoHideRange = document.getElementById("autoHideRange");
  const autoHideVal = document.getElementById("autoHideVal");
  const accentColorPicker = document.getElementById("accentColorPicker");

  const toggles = {
    showAvatar: document.getElementById("showAvatarToggle"),
    showUsername: document.getElementById("showUsernameToggle"),
    showBadges: document.getElementById("showBadgesToggle"),
    randomNameColor: document.getElementById("randomNameColorToggle"),
    showGift: document.getElementById("showGiftToggle"),
    showFollow: document.getElementById("showFollowToggle"),
    showJoin: document.getElementById("showJoinToggle"),
    showLike: document.getElementById("showLikeToggle")
  };

  let ws = null;
  let reconnectTimer = null;
  let currentConfig = {};
  let incomingChatCount = 0;

  function sendWS(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function applyScrcpyStatus(st) {
    scrcpyStatusBadge.className = `status-pill ${st.running ? "status-connected" : "status-disconnected"}`;
    scrcpyStatusText.textContent = st.running ? `scrcpy: Aktif` : `scrcpy: Standby`;
    stopScrcpyBtn.classList.toggle("hidden", !st.running);

    if (st.running && st.fps) {
      fpsChip.textContent = `${st.fps} FPS`;
      fpsChip.classList.remove("hidden");
      if (statFps) statFps.textContent = `${st.fps}`;
    } else {
      fpsChip.classList.add("hidden");
      if (statFps) statFps.textContent = st.running ? "ON" : "--";
    }

    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.classList.toggle("running", Boolean(st.running && btn.dataset.preset === st.preset));
    });

    if (Array.isArray(st.devices)) {
      if (statDevices) statDevices.textContent = String(st.devices.length);
      renderDevices(st.devices);
    }
  }

  function renderDevices(devices) {
    deviceList.innerHTML = "";
    if (!devices.length) {
      deviceList.innerHTML =
        '<span class="muted-note">Belum ada HP terdeteksi. Colok kabel USB (USB Debugging ON) atau Connect IP Wi-Fi di bawah.</span>';
      return;
    }
    for (const d of devices) {
      const pill = document.createElement("div");
      pill.className = `device-pill ${d.state === "device" ? "" : "offline"}`;

      const badge = document.createElement("span");
      badge.className = "dev-transport";
      badge.textContent = d.transport || "USB";

      const info = document.createElement("span");
      info.textContent = `${d.model} (${d.serial}) — ${d.state}`;

      pill.appendChild(badge);
      pill.appendChild(info);
      deviceList.appendChild(pill);
    }
  }

  function appendLog(line) {
    if (!line) return;
    if (scrcpyLogBox.textContent === "Siap menjalankan scrcpy...") {
      scrcpyLogBox.textContent = "";
    }
    scrcpyLogBox.textContent += (scrcpyLogBox.textContent ? "\n" : "") + line;
    const lines = scrcpyLogBox.textContent.split("\n");
    if (lines.length > 60) {
      scrcpyLogBox.textContent = lines.slice(-60).join("\n");
    }
    scrcpyLogBox.scrollTop = scrcpyLogBox.scrollHeight;
  }

  function applyStatus(st) {
    statusBadge.className = `status-pill status-${st.state || "disconnected"}`;
    statusText.textContent = st.message || "TikTok: Offline";

    if (st.connected) {
      connectBtn.textContent = "Ganti Akun";
      disconnectBtn.classList.remove("hidden");
      const vText = Number(st.viewerCount || 0).toLocaleString("id-ID");
      viewerChip.textContent = `${vText} penonton`;
      viewerChip.classList.remove("hidden");
      if (statViewers) statViewers.textContent = vText;
    } else {
      connectBtn.textContent = st.state === "connecting" ? "Menghubungkan..." : "Hubungkan";
      disconnectBtn.classList.toggle("hidden", st.state !== "connecting");
      viewerChip.classList.add("hidden");
      if (statViewers) statViewers.textContent = "0";
    }

    if (st.username && !usernameInput.value) {
      usernameInput.value = st.username;
    }
  }

  const DEFAULT_VIDEO_BOX = { x: 0, y: 0, width: 100, height: 100, zIndex: 1, visible: true, locked: false, borderRadius: 0 };
  const DEFAULT_CAM_BOX = { x: 68, y: 74, width: 28, height: 22, zIndex: 5, visible: true, locked: false, borderRadius: 12 };
  const DEFAULT_CHAT_BOX = { x: 2, y: 35, width: 34, height: 62, zIndex: 10, visible: true, locked: false };

  function applyBoxStyles(domEl, box, fallback) {
    if (!domEl) return;
    const b = { ...fallback, ...(box || {}) };
    domEl.style.left = `${b.x}%`;
    domEl.style.top = `${b.y}%`;
    domEl.style.width = `${b.width}%`;
    domEl.style.height = `${b.height}%`;
    domEl.style.zIndex = String(b.zIndex ?? fallback.zIndex ?? 1);
    domEl.style.right = "auto";
    domEl.style.bottom = "auto";
    if (b.borderRadius !== undefined) {
      domEl.style.borderRadius = `${b.borderRadius}px`;
    }
    domEl.classList.toggle("is-locked", Boolean(b.locked));
    domEl.style.display = b.visible === false ? "none" : "";
  }

  function syncPreviewCanvas(cfg) {
    const aspect = cfg.stageAspect || "fill";
    previewCanvas.classList.remove("aspect-fill", "aspect-16-9", "aspect-9-16");
    if (aspect === "16:9") {
      previewCanvas.classList.add("aspect-16-9");
      previewRatioBadge.textContent = "16:9 Landscape";
      previewStageLabel.textContent = "16:9 Landscape — Klik elemen untuk geser & resize";
    } else if (aspect === "9:16") {
      previewCanvas.classList.add("aspect-9-16");
      previewRatioBadge.textContent = "9:16 Portrait";
      previewStageLabel.textContent = "9:16 Portrait — Klik elemen untuk geser & resize";
    } else {
      previewCanvas.classList.add("aspect-fill");
      previewRatioBadge.textContent = "Penuh";
      previewStageLabel.textContent = "Canvas Penuh — Klik elemen untuk geser & resize";
    }

    document.querySelectorAll(".aspect-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.aspect === aspect);
    });

    applyBoxStyles(previewVideoLayer, cfg.videoBox, DEFAULT_VIDEO_BOX);
    applyBoxStyles(previewCamLayer, cfg.camBox, DEFAULT_CAM_BOX);
    applyBoxStyles(previewChatLayer, cfg.chatBox, DEFAULT_CHAT_BOX);

    const vFit = cfg.videoFit || "contain";
    previewScrcpyVideo.classList.toggle("fit-cover", vFit === "cover");
    previewScrcpyVideo.classList.toggle("fit-fill", vFit === "fill");
    previewScrcpyVideo.classList.toggle("fit-contain", vFit !== "cover" && vFit !== "fill");
    previewSnapshotImg.classList.toggle("fit-cover", vFit === "cover");
    previewSnapshotImg.classList.toggle("fit-fill", vFit === "fill");
    previewSnapshotImg.classList.toggle("fit-contain", vFit !== "cover" && vFit !== "fill");
    if (tfVideoFitSelect) tfVideoFitSelect.value = vFit;

    if (typeof updateObsSelectionUI === "function") {
      updateObsSelectionUI();
    }
  }

  function applyConfigToForm(cfg) {
    currentConfig = {
      ...cfg,
      videoBox: { ...DEFAULT_VIDEO_BOX, ...(cfg.videoBox || {}) },
      camBox: { ...DEFAULT_CAM_BOX, ...(cfg.camBox || {}) },
      chatBox: { ...DEFAULT_CHAT_BOX, ...(cfg.chatBox || {}) },
      elements: Array.isArray(cfg.elements) ? cfg.elements : [],
      soundboard: {
        masterVolume: 80,
        previewInDashboard: false,
        items: [],
        ...(cfg.soundboard || {})
      },
      widgets: { ...(cfg.widgets || {}) }
    };
    if (cfg.username && !usernameInput.value) {
      usernameInput.value = cfg.username;
    }

    stageAspectSelect.value = cfg.stageAspect || "fill";
    videoFitSelect.value = cfg.videoFit || "contain";
    syncPreviewCanvas(currentConfig);
    renderCustomElements(currentConfig.elements);
    renderElementList();
    if (typeof applyWidgetsConfigToForm === "function") {
      applyWidgetsConfigToForm(currentConfig.widgets);
    }
    if (typeof applySoundboardConfig === "function") {
      applySoundboardConfig(currentConfig.soundboard);
    }

    themeSelect.value = cfg.theme || "gaming-neon";
    alignSelect.value = cfg.align || "left";
    directionSelect.value = cfg.direction || "bottom";

    fontSizeRange.value = cfg.fontSize ?? 16;
    fontSizeVal.textContent = `${fontSizeRange.value}px`;

    bgOpacityRange.value = cfg.bgOpacity ?? 74;
    bgOpacityVal.textContent = `${bgOpacityRange.value}%`;

    maxMessagesRange.value = cfg.maxMessages ?? 12;
    maxMessagesVal.textContent = `${maxMessagesRange.value}`;

    autoHideRange.value = cfg.autoHideSeconds ?? 0;
    autoHideVal.textContent = Number(autoHideRange.value) === 0 ? "Tetap Tampil" : `${autoHideRange.value} detik`;

    const accent = cfg.accentColor || "#00f2ea";
    accentColorPicker.value = accent;
    document.querySelectorAll(".swatch").forEach((el) => {
      el.classList.toggle("active", el.dataset.color.toLowerCase() === accent.toLowerCase());
    });

    for (const [key, el] of Object.entries(toggles)) {
      if (el) el.checked = Boolean(cfg[key]);
    }
  }

  function pushConfigPatch(patch) {
    currentConfig = { ...currentConfig, ...patch };
    sendWS({ type: "update_config", config: currentConfig });
  }

  function renderPinnedBar(msg) {
    if (!msg) {
      pinnedBar.classList.add("hidden");
      pinnedBarText.textContent = "";
      return;
    }
    pinnedBarText.textContent = `${msg.nickname}: ${msg.comment}`;
    pinnedBar.classList.remove("hidden");
  }

  function appendFeedItem(evt) {
    const empty = moderationFeed.querySelector(".empty-feed");
    if (empty) empty.remove();

    const d = evt.data || {};
    const row = document.createElement("div");
    row.className = "feed-row";

    const content = document.createElement("div");
    content.className = "feed-row-content";

    const time = new Date(evt.timestamp || Date.now()).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit"
    });

    const meta = document.createElement("span");
    meta.className = "feed-meta";
    meta.textContent = `[${time}]`;
    content.appendChild(meta);

    const userSpan = document.createElement("span");
    userSpan.className = "feed-user";
    userSpan.textContent = d.nickname || d.uniqueId || "Penonton";
    content.appendChild(userSpan);

    const textSpan = document.createElement("span");
    if (evt.event === "chat") {
      textSpan.textContent = d.comment || "";
    } else if (evt.event === "gift") {
      textSpan.textContent = `🎁 kirim ${d.giftName || "Gift"} ×${d.repeatCount || 1}`;
    } else if (evt.event === "follow") {
      textSpan.textContent = "✨ baru saja follow";
    } else if (evt.event === "member") {
      textSpan.textContent = "👋 bergabung ke live";
    } else {
      return;
    }
    content.appendChild(textSpan);
    row.appendChild(content);

    if (evt.event === "chat") {
      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.className = "btn btn-mini";
      pinBtn.textContent = "Pin";
      pinBtn.onclick = () => {
        sendWS({
          type: "pin_message",
          message: {
            uniqueId: d.uniqueId,
            nickname: d.nickname,
            avatar: d.avatar,
            comment: d.comment
          }
        });
      };
      row.appendChild(pinBtn);
    }

    moderationFeed.prepend(row);
    while (moderationFeed.children.length > 80) {
      moderationFeed.removeChild(moderationFeed.lastElementChild);
    }
  }

  // TikTok Connect / Disconnect
  connectForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = usernameInput.value.replace(/^@/, "").trim();
    if (!user) {
      usernameInput.focus();
      return;
    }
    usernameInput.value = user;
    sendWS({ type: "connect_tiktok", username: user });
  });

  disconnectBtn.addEventListener("click", () => sendWS({ type: "disconnect_tiktok" }));

  // Launch Stage App Window & Copy /overlay URL
  openStageAppBtn.addEventListener("click", () => {
    sendWS({ type: "open_stage_window" });
  });

  copyOverlayBtn.addEventListener("click", async () => {
    const url = `${window.location.origin}/overlay`;
    try {
      await navigator.clipboard.writeText(url);
      copyOverlayBtn.textContent = "Tersalin!";
      setTimeout(() => (copyOverlayBtn.textContent = "Salin /overlay"), 1500);
    } catch (_err) {
      window.prompt("Salin URL Overlay OBS:", url);
    }
  });

  // scrcpy & ADB Event Listeners
  refreshAdbBtn.addEventListener("click", () => sendWS({ type: "adb_refresh" }));
  restartAdbBtn.addEventListener("click", () => sendWS({ type: "adb_restart" }));
  stopScrcpyBtn.addEventListener("click", () => sendWS({ type: "scrcpy_stop" }));

  adbConnectBtn.addEventListener("click", () => {
    const target = wifiIpInput.value.trim();
    if (!target) return wifiIpInput.focus();
    sendWS({ type: "adb_connect", target });
  });

  adbDisconnectBtn.addEventListener("click", () => sendWS({ type: "adb_disconnect" }));

  togglePairBtn.addEventListener("click", () => {
    pairBox.classList.toggle("hidden");
  });

  adbPairBtn.addEventListener("click", () => {
    const addr = pairAddrInput.value.trim();
    const code = pairCodeInput.value.trim();
    if (!addr || !code) return;
    sendWS({ type: "adb_pair", addr, code });
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.dataset.preset;
      const target = preset.startsWith("wifi_") ? wifiIpInput.value.trim() : "";
      sendWS({ type: "scrcpy_start", preset, target });
    });
  });

  // Tabs (Sidebar Navigation)
  function switchTab(target) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const isMatch = b.dataset.tab === target;
      b.classList.toggle("active", isMatch);
      if (isMatch && pageTitle && b.dataset.title) {
        pageTitle.textContent = b.dataset.title;
      }
    });
    document.getElementById("scrcpyTab")?.classList.toggle("active", target === "scrcpy");
    document.getElementById("previewTab")?.classList.toggle("active", target === "preview");
    document.getElementById("overlaysTab")?.classList.toggle("active", target === "overlays");
    document.getElementById("soundTab")?.classList.toggle("active", target === "sound");
    document.getElementById("feedTab")?.classList.toggle("active", target === "feed");
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  const bannerOverlaysBtn = document.getElementById("bannerOverlaysBtn");
  if (bannerOverlaysBtn) {
    bannerOverlaysBtn.addEventListener("click", () => switchTab("overlays"));
  }

  // Quick Tests & Clear
  document.querySelectorAll("[data-test]").forEach((btn) => {
    btn.addEventListener("click", () => sendWS({ type: "test_event", kind: btn.dataset.test }));
  });
  clearChatBtn.addEventListener("click", () => sendWS({ type: "clear_chat" }));
  unpinBtn.addEventListener("click", () => sendWS({ type: "pin_message", message: null }));

  function getDefaultChatBoxForAspect(aspect) {
    if (aspect === "9:16") {
      return { x: 4, y: 50, width: 92, height: 46 };
    }
    return { x: 2, y: 35, width: 34, height: 62 };
  }

  function getTargetCanvasAspect(aspect) {
    if (aspect === "9:16") return 9 / 16;
    if (aspect === "16:9") return 16 / 9;
    const rect = previewCanvas?.getBoundingClientRect();
    if (rect && rect.width > 20 && rect.height > 20) return rect.width / rect.height;
    return 16 / 9;
  }

  function setStageAspect(aspect) {
    const patch = { stageAspect: aspect };
    // Jika berpindah antara portrait dan landscape dan posisi masih default, sesuaikan otomatis agar proporsional
    const cur = currentConfig.chatBox || { x: 2, y: 35, width: 34, height: 62 };
    if (aspect === "9:16" && cur.width <= 40) {
      patch.chatBox = getDefaultChatBoxForAspect("9:16");
    } else if (aspect !== "9:16" && cur.width >= 80) {
      patch.chatBox = getDefaultChatBoxForAspect(aspect);
    }

    // Re-sync tinggi overlay 1-ukuran (lockAspect) agar tetap proporsional saat ganti rasio canvas
    if (Array.isArray(currentConfig.elements) && currentConfig.elements.length > 0) {
      const targetAspect = getTargetCanvasAspect(aspect);
      let changed = false;
      const nextEls = currentConfig.elements.map((el) => {
        if (el.type === "overlay" && el.lockAspect !== false) {
          changed = true;
          const bw = Number(el.baseWidth) || 420;
          const bh = Number(el.baseHeight) || 150;
          const nextW = aspect === "9:16" ? Math.min(96, Math.max(el.width, 45)) : Math.min(75, el.width);
          const nextH = Number(Math.max(3, Math.min(100, (nextW * targetAspect) / (bw / bh))).toFixed(1));
          const nextX = Number(Math.max(0, Math.min(100 - nextW, el.x)).toFixed(1));
          const nextY = Number(Math.max(0, Math.min(100 - nextH, el.y)).toFixed(1));
          return { ...el, x: nextX, y: nextY, width: Number(nextW.toFixed(1)), height: nextH };
        }
        return el;
      });
      if (changed) patch.elements = nextEls;
    }

    pushConfigPatch(patch);
    syncPreviewCanvas(currentConfig);
    if (patch.elements) renderCustomElements(currentConfig.elements);
  }

  // Live scrcpy Window Capture langsung di Canvas Preview (ala CapCut)
  let previewStream = null;
  let previewCamStream = null;

  function showPreviewError(msg) {
    previewErrorText.textContent = msg;
    previewErrorBox.classList.remove("hidden");
    previewEmptyHint.classList.remove("hidden");
  }

  function hidePreviewError() {
    previewErrorBox.classList.add("hidden");
    previewErrorText.textContent = "";
  }

  function stopPreviewCapture() {
    if (previewStream) {
      previewStream.getTracks().forEach((t) => t.stop());
      previewStream = null;
    }
    previewScrcpyVideo.srcObject = null;
    previewScrcpyVideo.classList.add("hidden");
    if (previewSnapshotImg.classList.contains("hidden")) {
      previewEmptyHint.classList.remove("hidden");
    }
    previewPickScrcpyBtn.classList.remove("active");
    previewPickScrcpyBtn.classList.add("btn-teal");
    previewPickScrcpyBtn.textContent = "Tampilkan scrcpy";
  }

  async function togglePreviewScrcpyCapture(forcePick = false) {
    hidePreviewError();
    if (previewStream && !forcePick) {
      stopPreviewCapture();
      return;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== "function") {
      showPreviewError(
        "Browser bawaan ini belum mendukung Screen Picker 60 FPS. Klik tombol di bawah untuk buka di Google Chrome, atau klik 'Snapshot HP'."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 60, max: 90 } },
        audio: false
      });
      if (previewStream) {
        previewStream.getTracks().forEach((t) => t.stop());
      }
      previewStream = stream;
      previewSnapshotImg.classList.add("hidden");
      previewScrcpyVideo.srcObject = stream;
      previewScrcpyVideo.classList.remove("hidden");
      previewEmptyHint.classList.add("hidden");
      previewPickScrcpyBtn.classList.remove("btn-teal");
      previewPickScrcpyBtn.classList.add("active");
      previewPickScrcpyBtn.textContent = "Stop scrcpy";
      selectObsSource("video");

      const track = stream.getVideoTracks()[0];
      if (track) {
        track.addEventListener("ended", stopPreviewCapture);
      }
    } catch (err) {
      const msg = err?.message || String(err || "");
      if (err?.name === "NotAllowedError" && /dismiss|cancel|denied by user/i.test(msg)) {
        return;
      }
      showPreviewError(
        `Tidak bisa membuka Screen Picker di browser ini (${err?.name || "Error"}). Buka di Google Chrome untuk 60 FPS live, atau pakai Snapshot HP.`
      );
    }
  }

  previewPickScrcpyBtn.addEventListener("click", () => togglePreviewScrcpyCapture(false));
  previewCenterPickBtn.addEventListener("click", () => togglePreviewScrcpyCapture(true));
  openChromeDashBtn.addEventListener("click", () => sendWS({ type: "open_dashboard_chrome" }));

  // Snapshot HP langsung via ADB (jalan di semua browser termasuk browser bawaan!)
  previewSnapBtn.addEventListener("click", async () => {
    hidePreviewError();
    previewSnapBtn.textContent = "Mengambil...";
    try {
      const res = await fetch(`/api/adb/screenshot?t=${Date.now()}`);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "HP belum terdeteksi di ADB");
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      stopPreviewCapture();
      previewSnapshotImg.src = objUrl;
      previewSnapshotImg.classList.remove("hidden");
      previewEmptyHint.classList.add("hidden");
    } catch (err) {
      showPreviewError(`Gagal ambil snapshot HP: ${err.message}`);
    } finally {
      previewSnapBtn.textContent = "Snapshot HP";
    }
  });

  // Kamera PiP opsional di Canvas Preview
  previewCamBtn.addEventListener("click", async () => {
    if (previewCamStream) {
      previewCamStream.getTracks().forEach((t) => t.stop());
      previewCamStream = null;
      previewCamVideo.srcObject = null;
      previewCamLayer.classList.add("hidden");
      previewCamBtn.classList.remove("active");
      previewCamBtn.textContent = "Kamera";
      if (selectedSourceId === "cam") selectObsSource(null);
      renderElementList();
      return;
    }
    try {
      previewCamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      previewCamVideo.srcObject = previewCamStream;
      previewCamLayer.classList.remove("hidden");
      previewCamBtn.classList.add("active");
      previewCamBtn.textContent = "Kamera: ON";
      syncPreviewCanvas(currentConfig);
      renderElementList();
      selectObsSource("cam");
    } catch (err) {
      alert(`Tidak bisa membuka kamera: ${err.message}`);
    }
  });

  // Orientation buttons di Preview Canvas
  document.querySelectorAll(".aspect-btn").forEach((btn) => {
    btn.addEventListener("click", () => setStageAspect(btn.dataset.aspect));
  });

  // Mode Bersih (sembunyikan semua kotak seleksi agar preview 100% murni)
  let previewCleanMode = false;
  previewEditPosBtn.addEventListener("click", () => {
    previewCleanMode = !previewCleanMode;
    previewCanvas.classList.toggle("clean-mode", previewCleanMode);
    previewEditPosBtn.classList.toggle("active", previewCleanMode);
    previewEditPosBtn.textContent = previewCleanMode ? "Mode Edit" : "Mode Bersih";
    if (previewCleanMode) selectObsSource(null);
  });

  // Live Customizer Controls
  stageAspectSelect.addEventListener("change", () => setStageAspect(stageAspectSelect.value));
  videoFitSelect.addEventListener("change", () => pushConfigPatch({ videoFit: videoFitSelect.value }));
  resetChatPosBtn.addEventListener("click", () => {
    const chatBox = { ...DEFAULT_CHAT_BOX, ...getDefaultChatBoxForAspect(currentConfig.stageAspect || "fill") };
    const videoBox = { ...DEFAULT_VIDEO_BOX };
    const camBox = { ...DEFAULT_CAM_BOX };
    pushConfigPatch({ chatBox, videoBox, camBox });
    syncPreviewCanvas(currentConfig);
  });

  themeSelect.addEventListener("change", () => pushConfigPatch({ theme: themeSelect.value }));
  alignSelect.addEventListener("change", () => pushConfigPatch({ align: alignSelect.value }));
  directionSelect.addEventListener("change", () => pushConfigPatch({ direction: directionSelect.value }));

  fontSizeRange.addEventListener("input", () => {
    fontSizeVal.textContent = `${fontSizeRange.value}px`;
    pushConfigPatch({ fontSize: Number(fontSizeRange.value) });
  });

  bgOpacityRange.addEventListener("input", () => {
    bgOpacityVal.textContent = `${bgOpacityRange.value}%`;
    pushConfigPatch({ bgOpacity: Number(bgOpacityRange.value) });
  });

  maxMessagesRange.addEventListener("input", () => {
    maxMessagesVal.textContent = `${maxMessagesRange.value}`;
    pushConfigPatch({ maxMessages: Number(maxMessagesRange.value) });
  });

  autoHideRange.addEventListener("input", () => {
    const val = Number(autoHideRange.value);
    autoHideVal.textContent = val === 0 ? "Tetap Tampil" : `${val} detik`;
    pushConfigPatch({ autoHideSeconds: val });
  });

  document.querySelectorAll(".swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      const color = btn.dataset.color;
      accentColorPicker.value = color;
      pushConfigPatch({ accentColor: color });
    });
  });

  accentColorPicker.addEventListener("input", () => {
    pushConfigPatch({ accentColor: accentColorPicker.value });
  });

  for (const [key, el] of Object.entries(toggles)) {
    el?.addEventListener("change", () => pushConfigPatch({ [key]: el.checked }));
  }

  // ==================== UNIFIED OBS-STYLE CANVAS ENGINE (8-HANDLE, SNAP, LAYERS) ====================
  const OVERLAY_BASE_W = 420;
  const OVERLAY_BASE_H = 150;
  const BUILTIN_WIDGET_OVERLAYS = {
    likes: {
      widgetKey: "likes",
      label: "Total Like",
      url: "/overlay/likes",
      baseWidth: OVERLAY_BASE_W,
      baseHeight: OVERLAY_BASE_H
    },
    followers: {
      widgetKey: "followers",
      label: "Target Follower",
      url: "/overlay/followers",
      baseWidth: OVERLAY_BASE_W,
      baseHeight: OVERLAY_BASE_H
    },
    stats: {
      widgetKey: "stats",
      label: "Stats Bar",
      url: "/overlay/stats",
      baseWidth: OVERLAY_BASE_W,
      baseHeight: OVERLAY_BASE_H
    }
  };

  const customElementsLayer = document.getElementById("customElementsLayer");
  const elementList = document.getElementById("elementList");
  const toggleSourceMenuBtn = document.getElementById("toggleSourceMenuBtn");
  const sourcePickerMenu = document.getElementById("sourcePickerMenu");
  const addTextElBtn = document.getElementById("addTextElBtn");
  const addOverlayElBtn = document.getElementById("addOverlayElBtn");
  const addImageElBtn = document.getElementById("addImageElBtn");
  const uploadImageInput = document.getElementById("uploadImageInput");
  const pickLocalImgBtn = document.getElementById("pickLocalImgBtn");
  const addUrlBox = document.getElementById("addUrlBox");
  const addUrlLabel = document.getElementById("addUrlLabel");
  const addUrlInput = document.getElementById("addUrlInput");
  const confirmAddUrlBtn = document.getElementById("confirmAddUrlBtn");
  const cancelAddUrlBtn = document.getElementById("cancelAddUrlBtn");

  const elementEditor = document.getElementById("elementEditor");
  const editorTitle = document.getElementById("editorTitle");
  const closeEditorBtn = document.getElementById("closeEditorBtn");
  const edTextGroup = document.getElementById("edTextGroup");
  const edUrlGroup = document.getElementById("edUrlGroup");
  const edOverlayScaleGroup = document.getElementById("edOverlayScaleGroup");
  const edScaleRange = document.getElementById("edScaleRange");
  const edScaleVal = document.getElementById("edScaleVal");
  const edLockAspect = document.getElementById("edLockAspect");
  const edCustomizeWidgetBtn = document.getElementById("edCustomizeWidgetBtn");
  const edStyleGroup = document.getElementById("edStyleGroup");
  const edOpacityGroup = document.getElementById("edOpacityGroup");
  const edContentInput = document.getElementById("edContentInput");
  const edUrlInput = document.getElementById("edUrlInput");
  const edFontSize = document.getElementById("edFontSize");
  const edColor = document.getElementById("edColor");
  const edBgColor = document.getElementById("edBgColor");
  const edBgOpacity = document.getElementById("edBgOpacity");
  const edBgOpacityVal = document.getElementById("edBgOpacityVal");

  let pendingUrlType = "overlay";
  let editingElementId = null;
  let selectedSourceId = null;
  let obsDrag = null; // { id, mode: "move"|"resize", dir, startX, startY, orig }
  const externalScaleObservers = new Map();

  function isBuiltinWidgetUrl(url) {
    if (!url) return false;
    const clean = String(url).split("?")[0].trim();
    return clean === "/overlay/likes" || clean === "/overlay/followers" || clean === "/overlay/stats";
  }

  function withEmbedQuery(url) {
    if (!isBuiltinWidgetUrl(url)) return url;
    return url.includes("?") ? `${url}&embed=1` : `${url}?embed=1`;
  }

  function getLiveCanvasAspect() {
    const rect = previewCanvas?.getBoundingClientRect();
    if (rect && rect.width > 20 && rect.height > 20) return rect.width / rect.height;
    return getTargetCanvasAspect(currentConfig.stageAspect || "fill");
  }

  function computeHeightForOverlayWidth(widthPct, baseW = OVERLAY_BASE_W, baseH = OVERLAY_BASE_H) {
    const canvasAspect = getLiveCanvasAspect();
    const overlayAspect = (Number(baseW) || OVERLAY_BASE_W) / (Number(baseH) || OVERLAY_BASE_H);
    return Number(Math.max(3, Math.min(150, (widthPct * canvasAspect) / overlayAspect)).toFixed(1));
  }

  function computeWidthForOverlayHeight(heightPct, baseW = OVERLAY_BASE_W, baseH = OVERLAY_BASE_H) {
    const canvasAspect = getLiveCanvasAspect();
    const overlayAspect = (Number(baseW) || OVERLAY_BASE_W) / (Number(baseH) || OVERLAY_BASE_H);
    return Number(Math.max(6, Math.min(150, (heightPct * overlayAspect) / canvasAspect)).toFixed(1));
  }

  function setSourceMenuOpen(open) {
    if (!sourcePickerMenu || !toggleSourceMenuBtn) return;
    sourcePickerMenu.classList.toggle("hidden", !open);
    toggleSourceMenuBtn.classList.toggle("open", Boolean(open));
  }

  function findWidgetElementOnCanvas(widgetKey) {
    const def = BUILTIN_WIDGET_OVERLAYS[widgetKey];
    if (!def) return null;
    return (currentConfig.elements || []).find(
      (el) => el.type === "overlay" && (el.widgetKey === widgetKey || String(el.url || "").split("?")[0] === def.url)
    );
  }

  function syncWidgetCanvasBadges() {
    for (const key of Object.keys(BUILTIN_WIDGET_OVERLAYS)) {
      const exists = Boolean(findWidgetElementOnCanvas(key));
      document.querySelectorAll(`[data-widget-badge="${key}"]`).forEach((b) => {
        b.classList.toggle("hidden", !exists);
      });
      document.querySelectorAll(`.add-widget-canvas-btn[data-add-widget="${key}"]`).forEach((btn) => {
        btn.textContent = exists ? "✓ Di Canvas (Pilih)" : "+ Tambah ke Canvas";
      });
    }
  }

  function addBuiltinWidgetToCanvas(widgetKey, focusPreviewTab = true) {
    const def = BUILTIN_WIDGET_OVERLAYS[widgetKey];
    if (!def) return;

    const existing = findWidgetElementOnCanvas(widgetKey);
    if (existing) {
      if (existing.visible === false) {
        updateSourceBox(existing.id, { visible: true }, true);
      }
      if (focusPreviewTab) switchTab("preview");
      switchInspectorTab("sources");
      setSourceMenuOpen(false);
      selectObsSource(existing.id);
      return;
    }

    if (focusPreviewTab) switchTab("preview");
    switchInspectorTab("sources");
    setSourceMenuOpen(false);

    const aspect = currentConfig.stageAspect || "fill";
    const width = aspect === "9:16" ? 72 : 36;
    const height = computeHeightForOverlayWidth(width, def.baseWidth, def.baseHeight);
    const existingOverlaysCount = (currentConfig.elements || []).filter((x) => x.type === "overlay").length;
    const x = aspect === "9:16"
      ? Number(((100 - width) / 2).toFixed(1))
      : Number(Math.max(2, 100 - width - 3).toFixed(1));
    const y = Number(Math.min(82, 5 + (existingOverlaysCount % 4) * (height + 3)).toFixed(1));
    const maxZ = Math.max(15, ...getAllSourcesSorted().map((s) => s.box.zIndex ?? 1));
    const id = `el_${widgetKey}_${Date.now()}`;

    const nextEl = {
      id,
      type: "overlay",
      widgetKey,
      label: def.label,
      url: def.url,
      x,
      y,
      width,
      height,
      baseWidth: def.baseWidth,
      baseHeight: def.baseHeight,
      lockAspect: true,
      zIndex: Math.min(95, maxZ + 2),
      visible: true,
      locked: false
    };

    const next = [...(currentConfig.elements || []), nextEl];
    currentConfig.elements = next;
    renderCustomElements(next);
    pushConfigPatch({ elements: next });
    renderElementList();
    selectObsSource(id);
  }

  function scaleSelectedSourceToWidth(id, nextW, commit = false) {
    const entry = getSourceEntry(id);
    if (!entry || entry.box.locked) return;
    const o = entry.box;
    const maxW = id === "video" ? 350 : 150;
    const clampedW = Number(Math.max(8, Math.min(maxW, nextW)).toFixed(1));
    let nextH = o.height;

    if (entry.kind === "overlay" && o.lockAspect !== false) {
      nextH = computeHeightForOverlayWidth(clampedW, o.baseWidth || OVERLAY_BASE_W, o.baseHeight || OVERLAY_BASE_H);
    } else if (o.width > 0) {
      const ratio = clampedW / o.width;
      nextH = Number(Math.max(4, Math.min(maxW, o.height * ratio)).toFixed(1));
    }

    const cx = o.x + o.width / 2;
    const cy = o.y + o.height / 2;
    const minPos = id === "video" ? -200 : -40;
    const nextX = Number(Math.max(minPos, Math.min(98 - clampedW * 0.2, cx - clampedW / 2)).toFixed(1));
    const nextY = Number(Math.max(minPos, Math.min(98 - nextH * 0.2, cy - nextH / 2)).toFixed(1));

    updateSourceBox(id, { x: nextX, y: nextY, width: clampedW, height: nextH }, commit);
  }

  function fitVideoBoxToNativeAspect() {
    const vw = previewScrcpyVideo.videoWidth || previewSnapshotImg.naturalWidth || 0;
    const vh = previewScrcpyVideo.videoHeight || previewSnapshotImg.naturalHeight || 0;
    const canvasAspect = getLiveCanvasAspect();
    const mediaAspect = vw > 0 && vh > 0 ? vw / vh : (16 / 9);
    let nextW = 100;
    let nextH = Number(((nextW * canvasAspect) / mediaAspect).toFixed(1));
    if (nextH > 100) {
      nextH = 100;
      nextW = Number(((nextH * mediaAspect) / canvasAspect).toFixed(1));
    }
    const nextX = Number(((100 - nextW) / 2).toFixed(1));
    const nextY = Number(((100 - nextH) / 2).toFixed(1));
    updateSourceBox("video", { x: nextX, y: nextY, width: nextW, height: nextH }, true);
  }

  function hexToRgba(hex, alphaPct) {
    const clean = (hex || "#0f172a").replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) || 15;
    const g = parseInt(clean.slice(2, 4), 16) || 23;
    const b = parseInt(clean.slice(4, 6), 16) || 42;
    return `rgba(${r}, ${g}, ${b}, ${(Number(alphaPct ?? 72) / 100).toFixed(2)})`;
  }

  function getSourceEntry(id) {
    if (id === "video") {
      return { id: "video", kind: "video", tag: "HP", label: "Layar HP (scrcpy)", box: { ...DEFAULT_VIDEO_BOX, ...(currentConfig.videoBox || {}) } };
    }
    if (id === "cam") {
      return { id: "cam", kind: "cam", tag: "CAM", label: "Kamera PiP", box: { ...DEFAULT_CAM_BOX, ...(currentConfig.camBox || {}) } };
    }
    if (id === "chat") {
      return { id: "chat", kind: "chat", tag: "CHAT", label: "Chat TikTok LIVE", box: { ...DEFAULT_CHAT_BOX, ...(currentConfig.chatBox || {}) } };
    }
    const el = (currentConfig.elements || []).find((x) => x.id === id);
    if (!el) return null;
    return {
      id: el.id,
      kind: el.type,
      tag: el.type === "overlay" ? (el.widgetKey ? "OVL" : "URL") : el.type === "image" ? "IMG" : "TEKS",
      label: el.type === "text" ? (el.content || el.label || "Teks") : (el.label || el.url || "Elemen"),
      box: el,
      isCustom: true
    };
  }

  function getAllSourcesSorted() {
    const items = [
      getSourceEntry("video"),
      getSourceEntry("chat"),
      ...(previewCamStream ? [getSourceEntry("cam")] : []),
      ...(currentConfig.elements || []).map((el) => getSourceEntry(el.id))
    ].filter(Boolean);
    return items.sort((a, b) => (b.box.zIndex ?? 1) - (a.box.zIndex ?? 1));
  }

  function updateSourceBox(id, patch, commit = false) {
    if (id === "video") {
      currentConfig.videoBox = { ...DEFAULT_VIDEO_BOX, ...(currentConfig.videoBox || {}), ...patch };
      syncPreviewCanvas(currentConfig);
      if (commit) pushConfigPatch({ videoBox: currentConfig.videoBox });
    } else if (id === "cam") {
      currentConfig.camBox = { ...DEFAULT_CAM_BOX, ...(currentConfig.camBox || {}), ...patch };
      syncPreviewCanvas(currentConfig);
      if (commit) pushConfigPatch({ camBox: currentConfig.camBox });
    } else if (id === "chat") {
      currentConfig.chatBox = { ...DEFAULT_CHAT_BOX, ...(currentConfig.chatBox || {}), ...patch };
      syncPreviewCanvas(currentConfig);
      if (commit) pushConfigPatch({ chatBox: currentConfig.chatBox });
    } else {
      const list = (currentConfig.elements || []).map((el) => (el.id === id ? { ...el, ...patch } : el));
      currentConfig.elements = list;
      renderCustomElements(list);
      if (commit) pushConfigPatch({ elements: list });
    }
    updateObsSelectionUI();
    if (commit) renderElementList();
  }

  function updateObsSelectionUI() {
    if (!obsSelectionBox || !transformBar) return;
    const entry = selectedSourceId && !previewCleanMode ? getSourceEntry(selectedSourceId) : null;
    if (!entry || entry.box.visible === false) {
      obsSelectionBox.classList.add("hidden");
      transformBar.classList.add("hidden");
      return;
    }
    const b = entry.box;
    obsSelectionBox.style.left = `${b.x}%`;
    obsSelectionBox.style.top = `${b.y}%`;
    obsSelectionBox.style.width = `${b.width}%`;
    obsSelectionBox.style.height = `${b.height}%`;
    obsSelectionBox.classList.toggle("is-locked", Boolean(b.locked));
    obsSelectionBox.classList.toggle("at-left", b.x <= 1.5);
    obsSelectionBox.classList.toggle("at-top", b.y <= 3.5);
    obsSelectionBox.classList.toggle("at-right", b.x + b.width >= 98.5);
    obsSelectionBox.classList.toggle("at-bottom", b.y + b.height >= 98.5);
    obsSelectionBox.classList.remove("hidden");

    obsSelLabel.textContent = `${entry.label} • ${Math.round(b.width)}%×${Math.round(b.height)}%${b.locked ? " 🔒" : ""}`;
    transformName.textContent = `${entry.label} (Layer ${b.zIndex ?? 1})`;
    tfLockBtn.textContent = b.locked ? "🔒 Buka Kunci" : "🔓 Kunci";
    if (tfVideoTools) {
      tfVideoTools.classList.toggle("hidden", entry.id !== "video");
      if (tfVideoFitSelect) tfVideoFitSelect.value = currentConfig.videoFit || "contain";
    }
    if (tfScaleRange && tfScaleVal) {
      const maxSlider = entry.id === "video" ? 300 : 120;
      tfScaleRange.max = String(maxSlider);
      const wRound = Math.round(b.width);
      tfScaleRange.value = String(Math.max(12, Math.min(maxSlider, wRound)));
      tfScaleRange.disabled = Boolean(b.locked);
      tfScaleVal.textContent = `${wRound}%`;
    }
    if (editingElementId === entry.id && edScaleRange && edScaleVal) {
      const wRound = Math.round(b.width);
      edScaleRange.value = String(Math.max(12, Math.min(100, wRound)));
      edScaleVal.textContent = `${wRound}%`;
    }
    transformBar.classList.remove("hidden");
  }

  function selectObsSource(id) {
    selectedSourceId = id;
    updateObsSelectionUI();
    renderElementList();
  }

  function hideSnapGuides() {
    snapGuideV?.classList.add("hidden");
    snapGuideH?.classList.add("hidden");
  }

  function startObsDrag(id, mode, dir, e) {
    if (previewCleanMode) return;
    const entry = getSourceEntry(id);
    if (!entry) return;
    selectObsSource(id);
    if (entry.box.locked) return;
    e.preventDefault();
    e.stopPropagation();
    obsDrag = {
      id,
      mode,
      dir,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...entry.box }
    };
  }

  // Bind direct click-drag on built-in OBS sources (Video, Cam, Chat)
  [
    [previewVideoLayer, "video"],
    [previewCamLayer, "cam"],
    [previewChatLayer, "chat"]
  ].forEach(([domEl, id]) => {
    domEl?.addEventListener("mousedown", (e) => startObsDrag(id, "move", null, e));
  });

  // Bind 8 resize handles on selection box
  obsSelectionBox?.querySelectorAll(".obs-handle").forEach((handle) => {
    handle.addEventListener("mousedown", (e) => {
      if (!selectedSourceId) return;
      startObsDrag(selectedSourceId, "resize", handle.dataset.dir, e);
    });
  });

  // Click empty canvas background -> deselect
  previewCanvas?.addEventListener("mousedown", (e) => {
    if (e.target === previewCanvas) selectObsSource(null);
  });

  window.addEventListener("mousemove", (e) => {
    if (!obsDrag) return;
    const rect = previewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = ((e.clientX - obsDrag.startX) / rect.width) * 100;
    const dy = ((e.clientY - obsDrag.startY) / rect.height) * 100;
    const o = obsDrag.orig;
    let { x, y, width, height } = o;

    hideSnapGuides();
    const SNAP = 1.6;

    if (obsDrag.mode === "move") {
      x = o.x + dx;
      y = o.y + dy;

      // Magnetic snap X (left edge 0, center 50, right edge 100)
      if (Math.abs(x) < SNAP) { x = 0; snapGuideV.style.left = "0%"; snapGuideV.classList.remove("hidden"); }
      else if (Math.abs(x + width / 2 - 50) < SNAP) { x = 50 - width / 2; snapGuideV.style.left = "50%"; snapGuideV.classList.remove("hidden"); }
      else if (Math.abs(x + width - 100) < SNAP) { x = 100 - width; snapGuideV.style.left = "calc(100% - 1.5px)"; snapGuideV.classList.remove("hidden"); }

      // Magnetic snap Y (top edge 0, middle 50, bottom edge 100)
      if (Math.abs(y) < SNAP) { y = 0; snapGuideH.style.top = "0%"; snapGuideH.classList.remove("hidden"); }
      else if (Math.abs(y + height / 2 - 50) < SNAP) { y = 50 - height / 2; snapGuideH.style.top = "50%"; snapGuideH.classList.remove("hidden"); }
      else if (Math.abs(y + height - 100) < SNAP) { y = 100 - height; snapGuideH.style.top = "calc(100% - 1.5px)"; snapGuideH.classList.remove("hidden"); }

      const minPanX = obsDrag.id === "video" ? Math.min(-50, 12 - width) : -50;
      const minPanY = obsDrag.id === "video" ? Math.min(-50, 12 - height) : -50;
      x = Math.max(minPanX, Math.min(98, x));
      y = Math.max(minPanY, Math.min(98, y));
    } else {
      const dir = obsDrag.dir || "se";
      const minW = 8;
      const minH = 3;
      const maxDim = obsDrag.id === "video" ? 350 : 150;
      const entry = getSourceEntry(obsDrag.id);
      const isCorner = dir.length === 2;
      const keepRatio = Boolean(
        (entry?.kind === "overlay" && o.lockAspect !== false) ||
        (obsDrag.id === "video" && isCorner && !e.altKey) ||
        e.shiftKey
      );

      if (keepRatio) {
        const baseW = entry?.kind === "overlay" ? (o.baseWidth || OVERLAY_BASE_W) : o.width * (rect.width / rect.height);
        const baseH = entry?.kind === "overlay" ? (o.baseHeight || OVERLAY_BASE_H) : o.height;

        if (dir === "n" || dir === "s") {
          const rawH = dir === "s" ? o.height + dy : o.height - dy;
          height = Math.max(minH, Math.min(maxDim, rawH));
          width = computeWidthForOverlayHeight(height, baseW, baseH);
          x = o.x + (o.width - width) / 2;
          if (dir === "n") y = o.y + (o.height - height);
        } else {
          const rawW = dir.includes("w") ? o.width - dx : o.width + dx;
          width = Math.max(minW, Math.min(maxDim, rawW));
          height = computeHeightForOverlayWidth(width, baseW, baseH);
          if (dir.includes("w")) x = o.x + (o.width - width);
          if (dir.includes("n")) y = o.y + (o.height - height);
        }
      } else {
        if (dir.includes("e")) width = Math.max(minW, Math.min(maxDim, o.width + dx));
        if (dir.includes("s")) height = Math.max(minH, Math.min(maxDim, o.height + dy));
        if (dir.includes("w")) {
          const nextW = Math.max(minW, Math.min(maxDim, o.width - dx));
          x = o.x + (o.width - nextW);
          width = nextW;
        }
        if (dir.includes("n")) {
          const nextH = Math.max(minH, Math.min(maxDim, o.height - dy));
          y = o.y + (o.height - nextH);
          height = nextH;
        }
      }
    }

    updateSourceBox(
      obsDrag.id,
      {
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        width: Number(width.toFixed(1)),
        height: Number(height.toFixed(1))
      },
      false
    );
  });

  window.addEventListener("mouseup", () => {
    if (!obsDrag) return;
    const finishedId = obsDrag.id;
    obsDrag = null;
    hideSnapGuides();
    const entry = getSourceEntry(finishedId);
    if (entry) updateSourceBox(finishedId, entry.box, true);
  });

  // Keyboard shortcuts (Arrow nudge, Esc deselect, Delete custom element)
  window.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (["input", "textarea", "select"].includes(tag)) return;
    if (!selectedSourceId) return;
    if (e.key === "Escape") return selectObsSource(null);

    const entry = getSourceEntry(selectedSourceId);
    if (!entry) return;

    if ((e.key === "Delete" || e.key === "Backspace") && entry.isCustom) {
      e.preventDefault();
      const next = (currentConfig.elements || []).filter((x) => x.id !== selectedSourceId);
      selectObsSource(null);
      pushConfigPatch({ elements: next });
      return;
    }

    if (entry.box.locked) return;
    const step = e.shiftKey ? 2 : 0.5;
    if (e.key === "ArrowLeft") { e.preventDefault(); updateSourceBox(selectedSourceId, { x: Number((entry.box.x - step).toFixed(1)) }, true); }
    else if (e.key === "ArrowRight") { e.preventDefault(); updateSourceBox(selectedSourceId, { x: Number((entry.box.x + step).toFixed(1)) }, true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); updateSourceBox(selectedSourceId, { y: Number((entry.box.y - step).toFixed(1)) }, true); }
    else if (e.key === "ArrowDown") { e.preventDefault(); updateSourceBox(selectedSourceId, { y: Number((entry.box.y + step).toFixed(1)) }, true); }
  });

  // Quick Transform Bar actions
  transformBar?.querySelectorAll("[data-tf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!selectedSourceId) return;
      const entry = getSourceEntry(selectedSourceId);
      if (!entry) return;
      const action = btn.dataset.tf;
      if (action === "deselect") return selectObsSource(null);
      if (action === "lock") return updateSourceBox(selectedSourceId, { locked: !entry.box.locked }, true);
      if (action === "up") return updateSourceBox(selectedSourceId, { zIndex: Math.min(99, (entry.box.zIndex ?? 1) + 2) }, true);
      if (action === "down") return updateSourceBox(selectedSourceId, { zIndex: Math.max(1, (entry.box.zIndex ?? 1) - 2) }, true);
      if (entry.box.locked) return;
      const step = selectedSourceId === "video" ? 10 : 6;
      if (action === "scaleUp") return scaleSelectedSourceToWidth(selectedSourceId, entry.box.width + step, true);
      if (action === "scaleDown") return scaleSelectedSourceToWidth(selectedSourceId, entry.box.width - step, true);
      if (action === "scaleReset") {
        if (selectedSourceId === "video") {
          return updateSourceBox("video", { x: 0, y: 0, width: 100, height: 100 }, true);
        }
        return scaleSelectedSourceToWidth(selectedSourceId, currentConfig.stageAspect === "9:16" ? 72 : 38, true);
      }
      if (action === "fitVideoRatio") return fitVideoBoxToNativeAspect();
      if (action === "fit") return updateSourceBox(selectedSourceId, { x: 0, y: 0, width: 100, height: 100 }, true);
      if (action === "centerH") return updateSourceBox(selectedSourceId, { x: Number(((100 - entry.box.width) / 2).toFixed(1)) }, true);
      if (action === "centerV") return updateSourceBox(selectedSourceId, { y: Number(((100 - entry.box.height) / 2).toFixed(1)) }, true);
    });
  });

  tfVideoFitSelect?.addEventListener("change", () => {
    const val = tfVideoFitSelect.value;
    if (videoFitSelect) videoFitSelect.value = val;
    pushConfigPatch({ videoFit: val });
    syncPreviewCanvas(currentConfig);
  });

  tfScaleRange?.addEventListener("input", () => {
    if (!selectedSourceId) return;
    scaleSelectedSourceToWidth(selectedSourceId, Number(tfScaleRange.value), false);
  });
  tfScaleRange?.addEventListener("change", () => {
    if (!selectedSourceId) return;
    scaleSelectedSourceToWidth(selectedSourceId, Number(tfScaleRange.value), true);
  });

  function updateExternalOverlayScale(wrap, stage, baseW, baseH) {
    if (!wrap || !stage) return;
    const cw = wrap.clientWidth || baseW;
    const ch = wrap.clientHeight || baseH;
    const scale = Math.max(0.08, Math.min(cw / baseW, ch / baseH));
    stage.style.width = `${baseW}px`;
    stage.style.height = `${baseH}px`;
    stage.style.transform = `scale(${scale})`;
  }

  function renderCustomElements(elements = []) {
    if (!customElementsLayer) return;
    const visibleEls = elements.filter((el) => el && el.visible !== false);
    const keepIds = new Set(visibleEls.map((el) => el.id));

    // Hapus elemen DOM yang sudah tidak ada atau disembunyikan
    Array.from(customElementsLayer.children).forEach((node) => {
      const sid = node.dataset?.sourceId;
      if (!keepIds.has(sid)) {
        const obs = externalScaleObservers.get(sid);
        if (obs) {
          obs.disconnect();
          externalScaleObservers.delete(sid);
        }
        node.remove();
      }
    });

    for (const el of visibleEls) {
      let wrap = customElementsLayer.querySelector(`.canvas-el[data-source-id="${CSS.escape(el.id)}"]`);
      const isNew = !wrap || wrap.dataset.elType !== el.type;

      if (wrap && wrap.dataset.elType !== el.type) {
        const obs = externalScaleObservers.get(el.id);
        if (obs) {
          obs.disconnect();
          externalScaleObservers.delete(el.id);
        }
        wrap.remove();
        wrap = null;
      }

      if (!wrap) {
        wrap = document.createElement("div");
        wrap.className = "canvas-el obs-source";
        wrap.dataset.sourceId = el.id;
        wrap.dataset.elType = el.type;
        wrap.addEventListener("mousedown", (e) => startObsDrag(el.id, "move", null, e));
        wrap.addEventListener("dblclick", (e) => {
          e.stopPropagation();
          openElementEditor(el.id);
        });
        customElementsLayer.appendChild(wrap);
      }

      wrap.classList.toggle("is-locked", Boolean(el.locked));
      wrap.style.left = `${el.x}%`;
      wrap.style.top = `${el.y}%`;
      wrap.style.width = `${el.width}%`;
      wrap.style.height = `${el.height}%`;
      wrap.style.zIndex = String(el.zIndex ?? 15);

      if (el.type === "text") {
        let box = wrap.querySelector(".canvas-el-text");
        if (!box) {
          wrap.innerHTML = "";
          box = document.createElement("div");
          box.className = "canvas-el-text";
          wrap.appendChild(box);
        }
        box.textContent = el.content || "Teks Custom";
        box.style.fontSize = `${el.fontSize || 16}px`;
        box.style.color = el.color || "#ffffff";
        box.style.fontWeight = el.bold === false ? "500" : "800";
        box.style.background = hexToRgba(el.bgColor, el.bgOpacity);
        box.style.textAlign = el.align || "center";
      } else if (el.type === "overlay" && el.url) {
        const targetSrc = withEmbedQuery(el.url);
        const isBuiltin = isBuiltinWidgetUrl(el.url);
        const baseW = Number(el.baseWidth) || OVERLAY_BASE_W;
        const baseH = Number(el.baseHeight) || OVERLAY_BASE_H;

        if (isBuiltin) {
          let ifr = wrap.querySelector(":scope > iframe.canvas-el-iframe");
          if (!ifr) {
            wrap.innerHTML = "";
            ifr = document.createElement("iframe");
            ifr.className = "canvas-el-iframe";
            ifr.allow = "autoplay";
            wrap.appendChild(ifr);
          }
          if (ifr.dataset.loadedSrc !== targetSrc) {
            ifr.src = targetSrc;
            ifr.dataset.loadedSrc = targetSrc;
          }
          ifr.title = el.label || "Overlay";
        } else {
          // Overlay eksternal (Saweria, dll) tetap 1 ukuran dasar & otomatis scale mengikuti kotak!
          let shell = wrap.querySelector(":scope > .canvas-el-scale-shell");
          let stage = shell?.querySelector(".canvas-el-scale-stage");
          let ifr = stage?.querySelector("iframe");
          if (!shell || !stage || !ifr) {
            wrap.innerHTML = "";
            shell = document.createElement("div");
            shell.className = "canvas-el-scale-shell";
            stage = document.createElement("div");
            stage.className = "canvas-el-scale-stage";
            ifr = document.createElement("iframe");
            ifr.allow = "autoplay";
            stage.appendChild(ifr);
            shell.appendChild(stage);
            wrap.appendChild(shell);

            if (typeof ResizeObserver !== "undefined") {
              const prevObs = externalScaleObservers.get(el.id);
              if (prevObs) prevObs.disconnect();
              const ro = new ResizeObserver(() => {
                const cur = (currentConfig.elements || []).find((x) => x.id === el.id);
                updateExternalOverlayScale(wrap, stage, Number(cur?.baseWidth) || OVERLAY_BASE_W, Number(cur?.baseHeight) || OVERLAY_BASE_H);
              });
              ro.observe(wrap);
              externalScaleObservers.set(el.id, ro);
            }
          }
          if (ifr.dataset.loadedSrc !== targetSrc) {
            ifr.src = targetSrc;
            ifr.dataset.loadedSrc = targetSrc;
          }
          ifr.title = el.label || "Overlay";
          updateExternalOverlayScale(wrap, stage, baseW, baseH);
        }
      } else if (el.type === "image" && el.url) {
        let img = wrap.querySelector(".canvas-el-img");
        if (!img) {
          wrap.innerHTML = "";
          img = document.createElement("img");
          img.className = "canvas-el-img";
          wrap.appendChild(img);
        }
        if (img.dataset.loadedSrc !== el.url) {
          img.src = el.url;
          img.dataset.loadedSrc = el.url;
        }
        img.alt = el.label || "Gambar";
      } else if (isNew) {
        wrap.innerHTML = "";
      }
    }

    syncWidgetCanvasBadges();
    updateObsSelectionUI();
  }

  // Right Inspector Sidebar Tabs (Sources & Layer | Tampilan Chat)
  function switchInspectorTab(target) {
    document.querySelectorAll(".inspector-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.inspector === target);
    });
    document.getElementById("inspectorSources")?.classList.toggle("active", target === "sources");
    document.getElementById("inspectorStyle")?.classList.toggle("active", target === "style");
  }

  document.querySelectorAll(".inspector-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchInspectorTab(btn.dataset.inspector));
  });

  function openElementEditor(id) {
    const el = (currentConfig.elements || []).find((x) => x.id === id);
    if (!el) return;
    switchInspectorTab("sources");
    editingElementId = id;
    editorTitle.textContent = `Edit: ${el.label || el.type}`;
    const isText = el.type === "text";
    const isOverlay = el.type === "overlay";
    edTextGroup.classList.toggle("hidden", !isText);
    edStyleGroup.classList.toggle("hidden", !isText);
    edOpacityGroup.classList.toggle("hidden", !isText);
    edUrlGroup.classList.toggle("hidden", isText);
    edOverlayScaleGroup?.classList.toggle("hidden", !isOverlay);
    edCustomizeWidgetBtn?.classList.toggle("hidden", !el.widgetKey);

    edContentInput.value = el.content || "";
    edUrlInput.value = el.url || "";
    edFontSize.value = el.fontSize || 16;
    edColor.value = el.color || "#ffffff";
    edBgColor.value = el.bgColor || "#0f172a";
    edBgOpacity.value = el.bgOpacity ?? 72;
    edBgOpacityVal.textContent = `${edBgOpacity.value}%`;
    if (edScaleRange && edScaleVal) {
      const wRound = Math.round(el.width || 45);
      edScaleRange.value = String(Math.max(12, Math.min(100, wRound)));
      edScaleVal.textContent = `${wRound}%`;
    }
    if (edLockAspect) edLockAspect.checked = el.lockAspect !== false;
    elementEditor.classList.remove("hidden");
  }

  function updateEditingElement(patch) {
    if (!editingElementId) return;
    const list = (currentConfig.elements || []).map((el) =>
      el.id === editingElementId ? { ...el, ...patch } : el
    );
    currentConfig.elements = list;
    renderCustomElements(list);
    renderElementList();
    pushConfigPatch({ elements: list });
  }

  function renderElementList() {
    if (!elementList) return;
    elementList.innerHTML = "";
    const sources = getAllSourcesSorted();

    for (const s of sources) {
      const row = document.createElement("div");
      row.className = `el-row ${selectedSourceId === s.id ? "selected" : ""} ${s.box.visible === false ? "is-hidden-layer" : ""}`;
      row.onclick = () => selectObsSource(s.id);

      const info = document.createElement("div");
      info.className = "el-row-info";
      const tag = document.createElement("span");
      tag.className = "el-type-tag";
      tag.textContent = s.tag;
      const title = document.createElement("span");
      title.className = "el-row-title";
      title.textContent = s.label;
      info.appendChild(tag);
      info.appendChild(title);

      const actions = document.createElement("div");
      actions.className = "btn-row";
      actions.onclick = (e) => e.stopPropagation();

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "btn-icon-sm";
      upBtn.title = "Naikkan Layer";
      upBtn.textContent = "↑";
      upBtn.onclick = () => updateSourceBox(s.id, { zIndex: Math.min(99, (s.box.zIndex ?? 1) + 2) }, true);

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "btn-icon-sm";
      downBtn.title = "Turunkan Layer";
      downBtn.textContent = "↓";
      downBtn.onclick = () => updateSourceBox(s.id, { zIndex: Math.max(1, (s.box.zIndex ?? 1) - 2) }, true);

      const visBtn = document.createElement("button");
      visBtn.type = "button";
      visBtn.className = "btn-icon-sm";
      visBtn.title = s.box.visible === false ? "Tampilkan" : "Sembunyikan";
      visBtn.textContent = s.box.visible === false ? "🚫" : "👁";
      visBtn.onclick = () => updateSourceBox(s.id, { visible: s.box.visible === false }, true);

      const lockBtn = document.createElement("button");
      lockBtn.type = "button";
      lockBtn.className = `btn-icon-sm ${s.box.locked ? "active-lock" : ""}`;
      lockBtn.title = s.box.locked ? "Buka Kunci" : "Kunci Posisi";
      lockBtn.textContent = s.box.locked ? "🔒" : "🔓";
      lockBtn.onclick = () => updateSourceBox(s.id, { locked: !s.box.locked }, true);

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(visBtn);
      actions.appendChild(lockBtn);

      if (s.isCustom) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn-icon-sm";
        editBtn.title = "Edit";
        editBtn.textContent = "✎";
        editBtn.onclick = () => openElementEditor(s.id);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-icon-sm";
        delBtn.title = "Hapus";
        delBtn.textContent = "🗑";
        delBtn.onclick = () => {
          const next = (currentConfig.elements || []).filter((item) => item.id !== s.id);
          if (selectedSourceId === s.id) selectObsSource(null);
          if (editingElementId === s.id) {
            editingElementId = null;
            elementEditor.classList.add("hidden");
          }
          pushConfigPatch({ elements: next });
        };

        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
      }

      row.appendChild(info);
      row.appendChild(actions);
      elementList.appendChild(row);
    }
    syncWidgetCanvasBadges();
  }

  // Menu Source / Tambah Elemen
  toggleSourceMenuBtn?.addEventListener("click", () => {
    const willOpen = sourcePickerMenu?.classList.contains("hidden");
    setSourceMenuOpen(willOpen);
  });

  previewAddSourceBtn?.addEventListener("click", () => {
    switchInspectorTab("sources");
    const willOpen = sourcePickerMenu?.classList.contains("hidden");
    setSourceMenuOpen(willOpen);
    if (willOpen) {
      sourcePickerMenu?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  document.querySelectorAll("[data-add-source]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.addSource;
      if (action === "widget_likes") return addBuiltinWidgetToCanvas("likes", true);
      if (action === "widget_followers") return addBuiltinWidgetToCanvas("followers", true);
      if (action === "widget_stats") return addBuiltinWidgetToCanvas("stats", true);
      if (action === "builtin_chat") {
        setSourceMenuOpen(false);
        switchTab("preview");
        if (currentConfig.chatBox?.visible === false) updateSourceBox("chat", { visible: true }, true);
        selectObsSource("chat");
        return;
      }
      if (action === "builtin_video") {
        setSourceMenuOpen(false);
        switchTab("preview");
        if (currentConfig.videoBox?.visible === false) updateSourceBox("video", { visible: true }, true);
        selectObsSource("video");
        if (!previewStream && previewSnapshotImg.classList.contains("hidden")) {
          togglePreviewScrcpyCapture(true);
        }
        return;
      }
      if (action === "builtin_cam") {
        setSourceMenuOpen(false);
        switchTab("preview");
        if (!previewCamStream) {
          previewCamBtn?.click();
        } else {
          if (currentConfig.camBox?.visible === false) updateSourceBox("cam", { visible: true }, true);
          selectObsSource("cam");
        }
      }
    });
  });

  document.querySelectorAll(".add-widget-canvas-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      addBuiltinWidgetToCanvas(btn.dataset.addWidget, true);
    });
  });

  document.getElementById("focusChatCanvasBtn")?.addEventListener("click", () => {
    switchTab("preview");
    if (currentConfig.chatBox?.visible === false) updateSourceBox("chat", { visible: true }, true);
    selectObsSource("chat");
  });

  addTextElBtn?.addEventListener("click", () => {
    setSourceMenuOpen(false);
    const id = `el_${Date.now()}`;
    const maxZ = Math.max(15, ...getAllSourcesSorted().map((s) => s.box.zIndex ?? 1));
    const nextEl = {
      id,
      type: "text",
      label: "Teks Live",
      content: "LIVE PUSH RANK • TAP TAP 🔥",
      x: 10,
      y: 6,
      width: 80,
      height: 10,
      zIndex: Math.min(95, maxZ + 2),
      fontSize: 15,
      color: "#ffffff",
      bgColor: "#0f172a",
      bgOpacity: 75,
      bold: true,
      align: "center",
      visible: true,
      locked: false
    };
    const next = [...(currentConfig.elements || []), nextEl];
    currentConfig.elements = next;
    renderCustomElements(next);
    pushConfigPatch({ elements: next });
    renderElementList();
    selectObsSource(id);
    openElementEditor(id);
  });

  addOverlayElBtn?.addEventListener("click", () => {
    setSourceMenuOpen(false);
    pendingUrlType = "overlay";
    addUrlLabel.placeholder = "Nama Overlay (mis. Saweria Alert / Goal Bar)";
    addUrlInput.placeholder = "Tempel URL Overlay (https://saweria.co/overlays/...)";
    addUrlLabel.value = "";
    addUrlInput.value = "";
    pickLocalImgBtn?.classList.add("hidden");
    addUrlBox.classList.remove("hidden");
    addUrlInput.focus();
  });

  addImageElBtn?.addEventListener("click", () => {
    setSourceMenuOpen(false);
    pendingUrlType = "image";
    addUrlLabel.placeholder = "Nama Logo / Gambar";
    addUrlInput.placeholder = "Tempel URL PNG/JPG atau klik 'Pilih File'";
    addUrlLabel.value = "";
    addUrlInput.value = "";
    pickLocalImgBtn?.classList.remove("hidden");
    addUrlBox.classList.remove("hidden");
    addUrlInput.focus();
  });

  pickLocalImgBtn?.addEventListener("click", () => uploadImageInput?.click());

  uploadImageInput?.addEventListener("change", () => {
    const file = uploadImageInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 640;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = cv.toDataURL("image/png");
        const maxZ = Math.max(15, ...getAllSourcesSorted().map((s) => s.box.zIndex ?? 1));
        const id = `el_${Date.now()}`;
        const nextEl = {
          id,
          type: "image",
          label: addUrlLabel.value.trim() || file.name.replace(/\.[^.]+$/, ""),
          url: dataUrl,
          x: 68,
          y: 6,
          width: 26,
          height: 15,
          zIndex: Math.min(95, maxZ + 2),
          visible: true,
          locked: false
        };
        const next = [...(currentConfig.elements || []), nextEl];
        pushConfigPatch({ elements: next });
        selectObsSource(id);
        addUrlBox.classList.add("hidden");
        uploadImageInput.value = "";
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  cancelAddUrlBtn?.addEventListener("click", () => addUrlBox.classList.add("hidden"));

  confirmAddUrlBtn?.addEventListener("click", () => {
    const url = addUrlInput.value.trim();
    if (!url) return addUrlInput.focus();
    const label = addUrlLabel.value.trim() || (pendingUrlType === "overlay" ? "Link Overlay" : "Logo");
    const maxZ = Math.max(15, ...getAllSourcesSorted().map((s) => s.box.zIndex ?? 1));
    const id = `el_${Date.now()}`;
    const isOverlay = pendingUrlType === "overlay";
    const aspect = currentConfig.stageAspect || "fill";
    const width = isOverlay ? (aspect === "9:16" ? 72 : 38) : 24;
    const height = isOverlay ? computeHeightForOverlayWidth(width, OVERLAY_BASE_W, OVERLAY_BASE_H) : 15;
    const nextEl = {
      id,
      type: pendingUrlType,
      label,
      url,
      x: isOverlay ? Number(((100 - width) / 2).toFixed(1)) : 70,
      y: 8,
      width,
      height,
      baseWidth: OVERLAY_BASE_W,
      baseHeight: OVERLAY_BASE_H,
      lockAspect: isOverlay,
      zIndex: Math.min(95, maxZ + 2),
      visible: true,
      locked: false
    };
    const next = [...(currentConfig.elements || []), nextEl];
    currentConfig.elements = next;
    renderCustomElements(next);
    pushConfigPatch({ elements: next });
    renderElementList();
    selectObsSource(id);
    addUrlBox.classList.add("hidden");
  });

  closeEditorBtn?.addEventListener("click", () => {
    editingElementId = null;
    elementEditor.classList.add("hidden");
  });

  edContentInput?.addEventListener("input", () => updateEditingElement({ content: edContentInput.value }));
  edUrlInput?.addEventListener("change", () => updateEditingElement({ url: edUrlInput.value.trim() }));
  edScaleRange?.addEventListener("input", () => {
    if (!editingElementId) return;
    edScaleVal.textContent = `${edScaleRange.value}%`;
    scaleSelectedSourceToWidth(editingElementId, Number(edScaleRange.value), false);
  });
  edScaleRange?.addEventListener("change", () => {
    if (!editingElementId) return;
    scaleSelectedSourceToWidth(editingElementId, Number(edScaleRange.value), true);
  });
  edLockAspect?.addEventListener("change", () => {
    if (!editingElementId) return;
    const lock = edLockAspect.checked;
    const el = (currentConfig.elements || []).find((x) => x.id === editingElementId);
    if (!el) return;
    const patch = { lockAspect: lock };
    if (lock && el.type === "overlay") {
      patch.height = computeHeightForOverlayWidth(el.width, el.baseWidth || OVERLAY_BASE_W, el.baseHeight || OVERLAY_BASE_H);
    }
    updateEditingElement(patch);
  });
  edCustomizeWidgetBtn?.addEventListener("click", () => {
    switchTab("overlays");
  });
  edFontSize?.addEventListener("input", () => updateEditingElement({ fontSize: Number(edFontSize.value) || 16 }));
  edColor?.addEventListener("input", () => updateEditingElement({ color: edColor.value }));
  edBgColor?.addEventListener("input", () => updateEditingElement({ bgColor: edBgColor.value }));
  edBgOpacity?.addEventListener("input", () => {
    edBgOpacityVal.textContent = `${edBgOpacity.value}%`;
    updateEditingElement({ bgOpacity: Number(edBgOpacity.value) });
  });

  // ==================== OVERLAY OBS WIDGETS MANAGER (LIKES, FOLLOWERS, STATS) ====================
  const urlLikesInput = document.getElementById("urlLikesInput");
  const urlFollowersInput = document.getElementById("urlFollowersInput");
  const urlStatsInput = document.getElementById("urlStatsInput");
  const urlChatOverlayInput = document.getElementById("urlChatOverlayInput");

  const wLikeTitle = document.getElementById("wLikeTitle");
  const wLikeCurrent = document.getElementById("wLikeCurrent");
  const wLikeGoal = document.getElementById("wLikeGoal");
  const wLikeTheme = document.getElementById("wLikeTheme");
  const wLikeColor = document.getElementById("wLikeColor");
  const wLikeScale = document.getElementById("wLikeScale");
  const wLikeScaleVal = document.getElementById("wLikeScaleVal");
  const wLikeShowBar = document.getElementById("wLikeShowBar");

  const wFollowTitle = document.getElementById("wFollowTitle");
  const wFollowCurrent = document.getElementById("wFollowCurrent");
  const wFollowGoal = document.getElementById("wFollowGoal");
  const wFollowTheme = document.getElementById("wFollowTheme");
  const wFollowColor = document.getElementById("wFollowColor");
  const wFollowScale = document.getElementById("wFollowScale");
  const wFollowScaleVal = document.getElementById("wFollowScaleVal");
  const wFollowShowToast = document.getElementById("wFollowShowToast");

  const wStatsTheme = document.getElementById("wStatsTheme");
  const wStatsScale = document.getElementById("wStatsScale");
  const wStatsScaleVal = document.getElementById("wStatsScaleVal");

  if (urlLikesInput) urlLikesInput.value = `${window.location.origin}/overlay/likes`;
  if (urlFollowersInput) urlFollowersInput.value = `${window.location.origin}/overlay/followers`;
  if (urlStatsInput) urlStatsInput.value = `${window.location.origin}/overlay/stats`;
  if (urlChatOverlayInput) urlChatOverlayInput.value = `${window.location.origin}/overlay`;

  document.querySelectorAll(".copy-widget-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const inp = document.getElementById(btn.dataset.copy);
      if (!inp) return;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(inp.value);
      } catch (_e) {
        inp.select();
        document.execCommand("copy");
      }
      btn.textContent = "Tersalin!";
      setTimeout(() => (btn.textContent = orig), 1500);
    });
  });

  function applyWidgetsConfigToForm(w = {}) {
    if (!wLikeTitle) return;
    if (document.activeElement !== wLikeTitle) wLikeTitle.value = w.likeTitle || "TOTAL LIKE";
    if (document.activeElement !== wLikeCurrent) wLikeCurrent.value = w.likeCurrent ?? 0;
    if (document.activeElement !== wLikeGoal) wLikeGoal.value = w.likeGoal ?? 10000;
    wLikeTheme.value = w.likeTheme || "neon-glass";
    wLikeColor.value = w.likeColor || "#ff2a5f";
    wLikeScale.value = w.likeScale ?? 100;
    wLikeScaleVal.textContent = `${wLikeScale.value}%`;
    wLikeShowBar.checked = w.likeShowBar !== false;

    if (document.activeElement !== wFollowTitle) wFollowTitle.value = w.followTitle || "TARGET FOLLOWER";
    if (document.activeElement !== wFollowCurrent) wFollowCurrent.value = w.followCurrent ?? 0;
    if (document.activeElement !== wFollowGoal) wFollowGoal.value = w.followGoal ?? 50;
    wFollowTheme.value = w.followTheme || "neon-glass";
    wFollowColor.value = w.followColor || "#00f2ea";
    wFollowScale.value = w.followScale ?? 100;
    wFollowScaleVal.textContent = `${wFollowScale.value}%`;
    wFollowShowToast.checked = w.followShowToast !== false;

    wStatsTheme.value = w.statsTheme || "neon-glass";
    wStatsScale.value = w.statsScale ?? 100;
    wStatsScaleVal.textContent = `${wStatsScale.value}%`;
  }

  function pushWidgetsUpdate() {
    pushConfigPatch({
      widgets: {
        likeTitle: wLikeTitle.value.trim() || "TOTAL LIKE",
        likeCurrent: Number(wLikeCurrent.value) || 0,
        likeGoal: Number(wLikeGoal.value) || 0,
        likeTheme: wLikeTheme.value,
        likeColor: wLikeColor.value,
        likeScale: Number(wLikeScale.value) || 100,
        likeShowBar: wLikeShowBar.checked,
        followTitle: wFollowTitle.value.trim() || "TARGET FOLLOWER",
        followCurrent: Number(wFollowCurrent.value) || 0,
        followGoal: Math.max(1, Number(wFollowGoal.value) || 50),
        followTheme: wFollowTheme.value,
        followColor: wFollowColor.value,
        followScale: Number(wFollowScale.value) || 100,
        followShowToast: wFollowShowToast.checked,
        statsTheme: wStatsTheme.value,
        statsScale: Number(wStatsScale.value) || 100
      }
    });
  }

  [wLikeTitle, wLikeCurrent, wLikeGoal, wLikeTheme, wLikeColor, wLikeShowBar, wFollowTitle, wFollowCurrent, wFollowGoal, wFollowTheme, wFollowColor, wFollowShowToast, wStatsTheme].forEach(
    (el) => el?.addEventListener("change", pushWidgetsUpdate)
  );
  [wLikeTitle, wFollowTitle, wLikeColor, wFollowColor].forEach((el) =>
    el?.addEventListener("input", pushWidgetsUpdate)
  );
  wLikeScale?.addEventListener("input", () => {
    wLikeScaleVal.textContent = `${wLikeScale.value}%`;
    pushWidgetsUpdate();
  });
  wFollowScale?.addEventListener("input", () => {
    wFollowScaleVal.textContent = `${wFollowScale.value}%`;
    pushWidgetsUpdate();
  });
  wStatsScale?.addEventListener("input", () => {
    wStatsScaleVal.textContent = `${wStatsScale.value}%`;
    pushWidgetsUpdate();
  });

  document.getElementById("testLikeBurstBtn")?.addEventListener("click", () => sendWS({ type: "test_like_burst", amount: 150 }));
  document.getElementById("resetLikesBtn")?.addEventListener("click", () => sendWS({ type: "reset_likes" }));
  document.getElementById("testFollowGoalBtn")?.addEventListener("click", () => sendWS({ type: "test_follow_goal" }));
  document.getElementById("resetFollowersBtn")?.addEventListener("click", () => sendWS({ type: "reset_followers" }));

  // ==================== SOUNDBOARD (PLAYER OBS /overlay/sound) ====================
  const urlSoundInput = document.getElementById("urlSoundInput");
  const stopAllSoundsBtn = document.getElementById("stopAllSoundsBtn");
  const addSoundBtn = document.getElementById("addSoundBtn");
  const soundFileInput = document.getElementById("soundFileInput");
  const soundMasterVol = document.getElementById("soundMasterVol");
  const soundMasterVolVal = document.getElementById("soundMasterVolVal");
  const soundPreviewToggle = document.getElementById("soundPreviewToggle");
  const soundUploadStatus = document.getElementById("soundUploadStatus");
  const soundGrid = document.getElementById("soundGrid");
  const soundEditor = document.getElementById("soundEditor");
  const soundEditorTitle = document.getElementById("soundEditorTitle");
  const closeSoundEditorBtn = document.getElementById("closeSoundEditorBtn");
  const sndLabel = document.getElementById("sndLabel");
  const sndEmoji = document.getElementById("sndEmoji");
  const sndColor = document.getElementById("sndColor");
  const sndVolume = document.getElementById("sndVolume");
  const sndVolumeVal = document.getElementById("sndVolumeVal");
  const sndTrigger = document.getElementById("sndTrigger");
  const sndKeyword = document.getElementById("sndKeyword");
  const sndCooldown = document.getElementById("sndCooldown");
  const sndTestBtn = document.getElementById("sndTestBtn");
  const sndDeleteBtn = document.getElementById("sndDeleteBtn");

  if (urlSoundInput) urlSoundInput.value = `${window.location.origin}/overlay/sound`;

  const SOUND_PALETTE = ["#148391", "#e11d48", "#7c3aed", "#d97706", "#059669", "#2563eb"];
  const TRIGGER_BADGE = {
    gift: "🎁 Gift",
    follow: "⭐ Follow",
    join: "👋 Join",
    chat: "💬 Chat"
  };
  let editingSoundId = null;
  const localPreviewAudios = new Set();

  function getSoundboardState() {
    return {
      masterVolume: 80,
      previewInDashboard: false,
      items: [],
      ...(currentConfig.soundboard || {})
    };
  }

  function pushSoundboardPatch(patch) {
    const next = { ...getSoundboardState(), ...patch };
    currentConfig.soundboard = next;
    pushConfigPatch({ soundboard: next });
    renderSoundboardGrid();
  }

  function renderSoundboardGrid() {
    if (!soundGrid) return;
    const sb = getSoundboardState();
    const items = Array.isArray(sb.items) ? sb.items : [];
    soundGrid.innerHTML = "";

    if (!items.length) {
      soundGrid.innerHTML =
        '<div class="sound-empty">Belum ada tombol suara. Klik <b>+ Upload Suara</b> untuk menambahkan file MP3, WAV, OGG, atau M4A.</div>';
      return;
    }

    for (const item of items) {
      const pad = document.createElement("div");
      pad.className = `sound-pad ${editingSoundId === item.id ? "editing" : ""}`;
      pad.dataset.soundId = item.id;
      pad.style.setProperty("--pad-color", item.color || "#148391");

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "sound-pad-edit";
      editBtn.title = "Edit tombol suara";
      editBtn.textContent = "✎";
      editBtn.onclick = (e) => {
        e.stopPropagation();
        openSoundEditor(item.id);
      };

      const emojiEl = document.createElement("div");
      emojiEl.className = "sound-pad-emoji";
      emojiEl.textContent = item.emoji || "🔊";

      const labelEl = document.createElement("div");
      labelEl.className = "sound-pad-label";
      labelEl.textContent = item.label || "Sound";

      const metaEl = document.createElement("div");
      metaEl.className = "sound-pad-meta";
      const trigText = TRIGGER_BADGE[item.trigger]
        ? `${TRIGGER_BADGE[item.trigger]}${item.keyword ? `: ${item.keyword}` : ""}`
        : `Vol ${item.volume ?? 100}%`;
      metaEl.textContent = trigText;

      pad.appendChild(editBtn);
      pad.appendChild(emojiEl);
      pad.appendChild(labelEl);
      pad.appendChild(metaEl);

      pad.onclick = () => {
        sendWS({ type: "play_sound", id: item.id });
      };

      soundGrid.appendChild(pad);
    }
  }

  function applySoundboardConfig(sb = {}) {
    if (soundMasterVol && document.activeElement !== soundMasterVol) {
      soundMasterVol.value = String(sb.masterVolume ?? 80);
    }
    if (soundMasterVolVal) soundMasterVolVal.textContent = `${sb.masterVolume ?? 80}%`;
    if (soundPreviewToggle) soundPreviewToggle.checked = Boolean(sb.previewInDashboard);
    renderSoundboardGrid();

    if (editingSoundId) {
      const exists = (sb.items || []).some((x) => x.id === editingSoundId);
      if (!exists) {
        editingSoundId = null;
        soundEditor?.classList.add("hidden");
      }
    }
  }

  function openSoundEditor(id) {
    const item = (getSoundboardState().items || []).find((x) => x.id === id);
    if (!item || !soundEditor) return;
    editingSoundId = id;
    soundEditorTitle.textContent = `Edit: ${item.label || "Sound"}`;
    sndLabel.value = item.label || "";
    sndEmoji.value = item.emoji || "🔊";
    sndColor.value = item.color || "#148391";
    sndVolume.value = String(item.volume ?? 100);
    sndVolumeVal.textContent = `${item.volume ?? 100}%`;
    sndTrigger.value = item.trigger || "none";
    sndKeyword.value = item.keyword || "";
    sndCooldown.value = String(item.cooldown ?? 3);
    soundEditor.classList.remove("hidden");
    renderSoundboardGrid();
  }

  function updateEditingSound(patch) {
    if (!editingSoundId) return;
    const sb = getSoundboardState();
    const items = (sb.items || []).map((it) => (it.id === editingSoundId ? { ...it, ...patch } : it));
    pushSoundboardPatch({ items });
  }

  function handleSoundPlayEvent(data) {
    if (!data) return;
    const pad = soundGrid?.querySelector(`.sound-pad[data-sound-id="${CSS.escape(String(data.id || ""))}"]`);
    if (pad) {
      pad.classList.remove("playing");
      void pad.offsetWidth;
      pad.classList.add("playing");
      setTimeout(() => pad.classList.remove("playing"), 650);
    }
    if (getSoundboardState().previewInDashboard && data.url) {
      try {
        const audio = new Audio(data.url);
        audio.volume = Math.max(0, Math.min(1, Number(data.volume ?? 0.8)));
        localPreviewAudios.add(audio);
        audio.addEventListener("ended", () => localPreviewAudios.delete(audio));
        audio.addEventListener("error", () => localPreviewAudios.delete(audio));
        audio.play().catch(() => localPreviewAudios.delete(audio));
      } catch (_e) {}
    }
  }

  function stopLocalPreviewAudios() {
    localPreviewAudios.forEach((a) => {
      try { a.pause(); a.currentTime = 0; } catch (_e) {}
    });
    localPreviewAudios.clear();
  }

  addSoundBtn?.addEventListener("click", () => soundFileInput?.click());

  soundFileInput?.addEventListener("change", async () => {
    const files = Array.from(soundFileInput.files || []);
    if (!files.length) return;
    soundUploadStatus.textContent = `Mengunggah ${files.length} file suara...`;
    soundUploadStatus.classList.remove("hidden");

    const sb = getSoundboardState();
    const nextItems = [...(sb.items || [])];
    let uploaded = 0;
    let lastErr = "";

    for (const file of files) {
      try {
        const res = await fetch("/api/sounds/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-File-Name": encodeURIComponent(file.name)
          },
          body: file
        });
        const j = await res.json();
        if (!res.ok || !j.ok) throw new Error(j.error || "Upload gagal");
        const color = SOUND_PALETTE[nextItems.length % SOUND_PALETTE.length];
        nextItems.push({
          id: `snd_${Date.now()}_${uploaded}`,
          label: j.label || file.name.replace(/\.[^.]+$/, "").slice(0, 40),
          file: j.file,
          volume: 100,
          color,
          emoji: "🔊",
          trigger: "none",
          keyword: "",
          cooldown: 3
        });
        uploaded++;
      } catch (err) {
        lastErr = err.message;
      }
    }

    soundFileInput.value = "";
    if (uploaded > 0) {
      pushSoundboardPatch({ items: nextItems });
      soundUploadStatus.textContent = `Berhasil menambahkan ${uploaded} suara.${lastErr ? ` (${lastErr})` : ""}`;
    } else {
      soundUploadStatus.textContent = `Gagal upload: ${lastErr || "Format tidak didukung"}`;
    }
    setTimeout(() => soundUploadStatus.classList.add("hidden"), 3500);
  });

  soundMasterVol?.addEventListener("input", () => {
    soundMasterVolVal.textContent = `${soundMasterVol.value}%`;
  });
  soundMasterVol?.addEventListener("change", () => {
    pushSoundboardPatch({ masterVolume: Number(soundMasterVol.value) || 0 });
  });
  soundPreviewToggle?.addEventListener("change", () => {
    pushSoundboardPatch({ previewInDashboard: soundPreviewToggle.checked });
  });
  stopAllSoundsBtn?.addEventListener("click", () => {
    stopLocalPreviewAudios();
    sendWS({ type: "stop_sounds" });
  });

  closeSoundEditorBtn?.addEventListener("click", () => {
    editingSoundId = null;
    soundEditor?.classList.add("hidden");
    renderSoundboardGrid();
  });
  sndLabel?.addEventListener("change", () => updateEditingSound({ label: sndLabel.value.trim() || "Sound" }));
  sndEmoji?.addEventListener("change", () => updateEditingSound({ emoji: sndEmoji.value.trim() || "🔊" }));
  sndColor?.addEventListener("input", () => updateEditingSound({ color: sndColor.value }));
  sndVolume?.addEventListener("input", () => {
    sndVolumeVal.textContent = `${sndVolume.value}%`;
  });
  sndVolume?.addEventListener("change", () => updateEditingSound({ volume: Number(sndVolume.value) || 0 }));
  sndTrigger?.addEventListener("change", () => updateEditingSound({ trigger: sndTrigger.value }));
  sndKeyword?.addEventListener("change", () => updateEditingSound({ keyword: sndKeyword.value.trim() }));
  sndCooldown?.addEventListener("change", () => updateEditingSound({ cooldown: Number(sndCooldown.value) || 0 }));
  sndTestBtn?.addEventListener("click", () => {
    if (editingSoundId) sendWS({ type: "play_sound", id: editingSoundId });
  });
  sndDeleteBtn?.addEventListener("click", () => {
    if (!editingSoundId) return;
    const id = editingSoundId;
    editingSoundId = null;
    soundEditor?.classList.add("hidden");
    sendWS({ type: "delete_sound", id });
  });

  // WebSocket
  function connectWS() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    ws = new WebSocket(`${proto}//${window.location.host}`);

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === "init") {
          applyStatus(msg.data.status || {});
          if (msg.data.scrcpy) applyScrcpyStatus(msg.data.scrcpy);
          if (msg.data.lastWifiIp && !wifiIpInput.value) wifiIpInput.value = msg.data.lastWifiIp;
          if (Array.isArray(msg.data.scrcpyLogs) && msg.data.scrcpyLogs.length) {
            scrcpyLogBox.textContent = msg.data.scrcpyLogs.join("\n");
            scrcpyLogBox.scrollTop = scrcpyLogBox.scrollHeight;
          }
          applyConfigToForm(msg.data.config || {});
          renderPinnedBar(msg.data.pinned || null);

          moderationFeed.innerHTML = "";
          const history = Array.isArray(msg.data.history) ? msg.data.history : [];
          incomingChatCount = history.filter((x) => x.event === "chat").length;
          if (statChatCount) statChatCount.textContent = incomingChatCount.toLocaleString("id-ID");
          if (!history.length) {
            moderationFeed.innerHTML =
              '<div class="empty-feed">Belum ada chat masuk. Klik <b>Simulasi Chat</b> di sidebar kiri atau hubungkan akun TikTok LIVE.</div>';
          } else {
            history.forEach((evt) => appendFeedItem(evt));
          }
        } else if (msg.event === "scrcpy_status") {
          applyScrcpyStatus(msg.data || {});
        } else if (msg.event === "scrcpy_log") {
          appendLog(msg.data);
        } else if (msg.event === "last_wifi") {
          wifiIpInput.value = msg.data || "";
        } else if (msg.event === "status") {
          applyStatus(msg.data || {});
        } else if (msg.event === "viewers") {
          const vText = Number(msg.data?.viewerCount || 0).toLocaleString("id-ID");
          viewerChip.textContent = `${vText} penonton`;
          if (statViewers) statViewers.textContent = vText;
        } else if (msg.event === "widget_stats" && msg.data) {
          if (msg.data.likeCurrent !== undefined && wLikeCurrent && document.activeElement !== wLikeCurrent) {
            wLikeCurrent.value = msg.data.likeCurrent;
          }
          if (msg.data.followCurrent !== undefined && wFollowCurrent && document.activeElement !== wFollowCurrent) {
            wFollowCurrent.value = msg.data.followCurrent;
          }
        } else if (msg.event === "sound_play") {
          handleSoundPlayEvent(msg.data);
        } else if (msg.event === "sound_stop") {
          stopLocalPreviewAudios();
        } else if (msg.event === "config") {
          applyConfigToForm(msg.data || {});
        } else if (msg.event === "pin") {
          renderPinnedBar(msg.data || null);
        } else if (msg.event === "clear") {
          incomingChatCount = 0;
          if (statChatCount) statChatCount.textContent = "0";
          renderPinnedBar(null);
          moderationFeed.innerHTML = '<div class="empty-feed">Chat dibersihkan.</div>';
        } else if (["chat", "gift", "follow", "member"].includes(msg.event)) {
          if (msg.event === "chat") {
            incomingChatCount++;
            if (statChatCount) statChatCount.textContent = incomingChatCount.toLocaleString("id-ID");
          }
          appendFeedItem(msg);
        }
      } catch (_err) {}
    };

    ws.onclose = () => {
      statusBadge.className = "status-pill status-error";
      statusText.textContent = "Server terputus — menyambung ulang...";
      reconnectTimer = setTimeout(connectWS, 2000);
    };
  }

  connectWS();
})();
