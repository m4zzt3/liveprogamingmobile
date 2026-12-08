(() => {
  const toolbarZone = document.getElementById("toolbarZone");
  const pickScreenBtn = document.getElementById("pickScreenBtn");
  const heroPickBtn = document.getElementById("heroPickBtn");
  const toggleEditBtn = document.getElementById("toggleEditBtn");
  const toggleCamBtn = document.getElementById("toggleCamBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");

  const stageCanvas = document.getElementById("stageCanvas");
  const scrcpyVideo = document.getElementById("scrcpyVideo");
  const emptyPrompt = document.getElementById("emptyPrompt");
  const captureError = document.getElementById("captureError");

  const chatLayer = document.getElementById("chatLayer");
  const chatDragHandle = document.getElementById("chatDragHandle");
  const chatResizeHandle = document.getElementById("chatResizeHandle");

  const camLayer = document.getElementById("camLayer");
  const camVideo = document.getElementById("camVideo");
  const stageElementsLayer = document.getElementById("stageElementsLayer");

  function hexToRgba(hex, alphaPct) {
    const clean = (hex || "#0f172a").replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) || 15;
    const g = parseInt(clean.slice(2, 4), 16) || 23;
    const b = parseInt(clean.slice(4, 6), 16) || 42;
    return `rgba(${r}, ${g}, ${b}, ${(Number(alphaPct ?? 72) / 100).toFixed(2)})`;
  }

  const OVERLAY_BASE_W = 420;
  const OVERLAY_BASE_H = 150;
  const stageScaleObservers = new Map();

  function isBuiltinWidgetUrl(url) {
    if (!url) return false;
    const clean = String(url).split("?")[0].trim();
    return clean === "/overlay/likes" || clean === "/overlay/followers" || clean === "/overlay/stats";
  }

  function withEmbedQuery(url) {
    if (!isBuiltinWidgetUrl(url)) return url;
    return url.includes("?") ? `${url}&embed=1` : `${url}?embed=1`;
  }

  function updateStageExternalScale(wrap, stage, baseW, baseH) {
    if (!wrap || !stage) return;
    const cw = wrap.clientWidth || baseW;
    const ch = wrap.clientHeight || baseH;
    const scale = Math.max(0.08, Math.min(cw / baseW, ch / baseH));
    stage.style.width = `${baseW}px`;
    stage.style.height = `${baseH}px`;
    stage.style.transform = `scale(${scale})`;
  }

  function renderStageElements(elements = []) {
    if (!stageElementsLayer) return;
    const visibleEls = elements.filter((el) => el && el.visible !== false);
    const keepIds = new Set(visibleEls.map((el) => el.id));

    Array.from(stageElementsLayer.children).forEach((node) => {
      const sid = node.dataset?.elId;
      if (!keepIds.has(sid)) {
        const obs = stageScaleObservers.get(sid);
        if (obs) {
          obs.disconnect();
          stageScaleObservers.delete(sid);
        }
        node.remove();
      }
    });

    for (const el of visibleEls) {
      let wrap = stageElementsLayer.querySelector(`.stage-el[data-el-id="${CSS.escape(el.id)}"]`);
      if (wrap && wrap.dataset.elType !== el.type) {
        const obs = stageScaleObservers.get(el.id);
        if (obs) {
          obs.disconnect();
          stageScaleObservers.delete(el.id);
        }
        wrap.remove();
        wrap = null;
      }

      if (!wrap) {
        wrap = document.createElement("div");
        wrap.className = "stage-el";
        wrap.dataset.elId = el.id;
        wrap.dataset.elType = el.type;
        stageElementsLayer.appendChild(wrap);
      }

      wrap.style.left = `${el.x}%`;
      wrap.style.top = `${el.y}%`;
      wrap.style.width = `${el.width}%`;
      wrap.style.height = `${el.height}%`;
      wrap.style.zIndex = String(el.zIndex ?? 15);

      if (el.type === "text") {
        let box = wrap.querySelector(".stage-el-text");
        if (!box) {
          wrap.innerHTML = "";
          box = document.createElement("div");
          box.className = "stage-el-text";
          wrap.appendChild(box);
        }
        box.textContent = el.content || "";
        box.style.fontSize = `${el.fontSize || 16}px`;
        box.style.color = el.color || "#ffffff";
        box.style.fontWeight = el.bold === false ? "500" : "800";
        box.style.background = hexToRgba(el.bgColor, el.bgOpacity);
        box.style.textAlign = el.align || "center";
      } else if (el.type === "overlay" && el.url) {
        const targetSrc = withEmbedQuery(el.url);
        const baseW = Number(el.baseWidth) || OVERLAY_BASE_W;
        const baseH = Number(el.baseHeight) || OVERLAY_BASE_H;
        if (isBuiltinWidgetUrl(el.url)) {
          let ifr = wrap.querySelector(":scope > iframe.stage-el-iframe");
          if (!ifr) {
            wrap.innerHTML = "";
            ifr = document.createElement("iframe");
            ifr.className = "stage-el-iframe";
            ifr.allow = "autoplay";
            wrap.appendChild(ifr);
          }
          if (ifr.dataset.loadedSrc !== targetSrc) {
            ifr.src = targetSrc;
            ifr.dataset.loadedSrc = targetSrc;
          }
        } else {
          let shell = wrap.querySelector(":scope > .stage-el-scale-shell");
          let stage = shell?.querySelector(".stage-el-scale-stage");
          let ifr = stage?.querySelector("iframe");
          if (!shell || !stage || !ifr) {
            wrap.innerHTML = "";
            shell = document.createElement("div");
            shell.className = "stage-el-scale-shell";
            stage = document.createElement("div");
            stage.className = "stage-el-scale-stage";
            ifr = document.createElement("iframe");
            ifr.allow = "autoplay";
            stage.appendChild(ifr);
            shell.appendChild(stage);
            wrap.appendChild(shell);

            if (typeof ResizeObserver !== "undefined") {
              const prevObs = stageScaleObservers.get(el.id);
              if (prevObs) prevObs.disconnect();
              const ro = new ResizeObserver(() => {
                const cur = (config.elements || []).find((x) => x.id === el.id);
                updateStageExternalScale(wrap, stage, Number(cur?.baseWidth) || OVERLAY_BASE_W, Number(cur?.baseHeight) || OVERLAY_BASE_H);
              });
              ro.observe(wrap);
              stageScaleObservers.set(el.id, ro);
            }
          }
          if (ifr.dataset.loadedSrc !== targetSrc) {
            ifr.src = targetSrc;
            ifr.dataset.loadedSrc = targetSrc;
          }
          updateStageExternalScale(wrap, stage, baseW, baseH);
        }
      } else if (el.type === "image" && el.url) {
        let img = wrap.querySelector(".stage-el-img");
        if (!img) {
          wrap.innerHTML = "";
          img = document.createElement("img");
          img.className = "stage-el-img";
          img.alt = "";
          wrap.appendChild(img);
        }
        if (img.dataset.loadedSrc !== el.url) {
          img.src = el.url;
          img.dataset.loadedSrc = el.url;
        }
      }
    }
  }

  let ws = null;
  let reconnectTimer = null;
  let captureStream = null;
  let camStream = null;
  let isEditing = false;

  let config = {
    stageAspect: "fill",
    videoFit: "contain",
    videoBox: { x: 0, y: 0, width: 100, height: 100, zIndex: 1, visible: true, borderRadius: 0 },
    camBox: { x: 68, y: 74, width: 28, height: 22, zIndex: 5, visible: true, borderRadius: 12 },
    chatBox: { x: 2, y: 35, width: 34, height: 62, zIndex: 10, visible: true }
  };

  function sendWS(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function applyStageConfig(cfg) {
    config = {
      ...config,
      ...cfg,
      videoBox: { ...config.videoBox, ...(cfg.videoBox || {}) },
      camBox: { ...config.camBox, ...(cfg.camBox || {}) },
      chatBox: { ...config.chatBox, ...(cfg.chatBox || {}) }
    };

    document.body.classList.remove("aspect-fill", "aspect-16-9", "aspect-9-16");
    if (config.stageAspect === "16:9") document.body.classList.add("aspect-16-9");
    else if (config.stageAspect === "9:16") document.body.classList.add("aspect-9-16");
    else document.body.classList.add("aspect-fill");

    document.querySelectorAll(".tb-seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.aspect === (config.stageAspect || "fill"));
    });

    const vFit = config.videoFit || "contain";
    scrcpyVideo.classList.toggle("fit-cover", vFit === "cover");
    scrcpyVideo.classList.toggle("fit-fill", vFit === "fill");
    scrcpyVideo.classList.toggle("fit-contain", vFit !== "cover" && vFit !== "fill");

    const vb = config.videoBox;
    scrcpyVideo.style.inset = "auto";
    scrcpyVideo.style.left = `${vb.x}%`;
    scrcpyVideo.style.top = `${vb.y}%`;
    scrcpyVideo.style.width = `${vb.width}%`;
    scrcpyVideo.style.height = `${vb.height}%`;
    scrcpyVideo.style.zIndex = String(vb.zIndex ?? 1);
    scrcpyVideo.style.borderRadius = `${vb.borderRadius || 0}px`;
    scrcpyVideo.style.display = vb.visible === false ? "none" : "";

    const cb = config.camBox;
    camLayer.style.right = "auto";
    camLayer.style.bottom = "auto";
    camLayer.style.left = `${cb.x}%`;
    camLayer.style.top = `${cb.y}%`;
    camLayer.style.width = `${cb.width}%`;
    camLayer.style.height = `${cb.height}%`;
    camLayer.style.zIndex = String(cb.zIndex ?? 5);
    camLayer.style.borderRadius = `${cb.borderRadius ?? 12}px`;

    const box = config.chatBox;
    chatLayer.style.left = `${box.x}%`;
    chatLayer.style.top = `${box.y}%`;
    chatLayer.style.width = `${box.width}%`;
    chatLayer.style.height = `${box.height}%`;
    chatLayer.style.zIndex = String(box.zIndex ?? 10);
    chatLayer.style.display = box.visible === false ? "none" : "";

    if (Array.isArray(config.elements)) {
      renderStageElements(config.elements);
    }
  }

  function setEditingMode(enabled) {
    isEditing = Boolean(enabled);
    document.body.classList.toggle("layout-editing", isEditing);
    document.body.classList.toggle("layout-locked", !isEditing);
    toggleEditBtn.classList.toggle("active", isEditing);
    toggleEditBtn.textContent = isEditing ? "Kunci Posisi Chat (L)" : "Atur Posisi Chat";
  }

  async function pickScrcpyWindow() {
    captureError.classList.add("hidden");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 60, max: 90 }
        },
        audio: false
      });

      if (captureStream) {
        captureStream.getTracks().forEach((t) => t.stop());
      }
      captureStream = stream;
      scrcpyVideo.srcObject = stream;
      emptyPrompt.classList.add("hidden");
      toolbarZone.classList.remove("always-visible");
      pickScreenBtn.textContent = "Ganti Layar scrcpy";

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener("ended", () => {
          scrcpyVideo.srcObject = null;
          captureStream = null;
          emptyPrompt.classList.remove("hidden");
          toolbarZone.classList.add("always-visible");
          pickScreenBtn.textContent = "Pilih Jendela scrcpy";
        });
      }
    } catch (err) {
      if (err && err.name !== "NotAllowedError") {
        captureError.textContent = `Gagal menangkap layar: ${err.message}`;
        captureError.classList.remove("hidden");
      }
    }
  }

  async function toggleWebcam() {
    if (camStream) {
      camStream.getTracks().forEach((t) => t.stop());
      camStream = null;
      camVideo.srcObject = null;
      camLayer.classList.add("hidden");
      toggleCamBtn.textContent = "Kamera: OFF";
      toggleCamBtn.classList.remove("active");
      return;
    }

    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camVideo.srcObject = camStream;
      camLayer.classList.remove("hidden");
      toggleCamBtn.textContent = "Kamera: ON";
      toggleCamBtn.classList.add("active");
    } catch (err) {
      alert(`Tidak bisa membuka kamera: ${err.message}`);
    }
  }

  // Drag & Resize Chat Layer
  let dragMode = null; // "move" | "resize"
  let startMouse = { x: 0, y: 0 };
  let startBox = { x: 0, y: 0, width: 34, height: 62 };

  function beginDrag(mode, e) {
    if (!isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    dragMode = mode;
    document.body.classList.add("is-dragging");
    startMouse = { x: e.clientX, y: e.clientY };
    startBox = { ...config.chatBox };
  }

  chatResizeHandle.addEventListener("mousedown", (e) => beginDrag("resize", e));
  chatLayer.addEventListener("mousedown", (e) => {
    if (e.target === chatResizeHandle) return;
    beginDrag("move", e);
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragMode) return;
    const rect = stageCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dxPct = ((e.clientX - startMouse.x) / rect.width) * 100;
    const dyPct = ((e.clientY - startMouse.y) / rect.height) * 100;

    if (dragMode === "move") {
      const nextX = Math.max(0, Math.min(100 - startBox.width, startBox.x + dxPct));
      const nextY = Math.max(0, Math.min(100 - startBox.height, startBox.y + dyPct));
      config.chatBox.x = Number(nextX.toFixed(1));
      config.chatBox.y = Number(nextY.toFixed(1));
    } else if (dragMode === "resize") {
      const nextW = Math.max(15, Math.min(100 - startBox.x, startBox.width + dxPct));
      const nextH = Math.max(15, Math.min(100 - startBox.y, startBox.height + dyPct));
      config.chatBox.width = Number(nextW.toFixed(1));
      config.chatBox.height = Number(nextH.toFixed(1));
    }

    applyStageConfig(config);
  });

  window.addEventListener("mouseup", () => {
    if (!dragMode) return;
    dragMode = null;
    document.body.classList.remove("is-dragging");
    sendWS({ type: "update_config", config: { chatBox: config.chatBox } });
  });

  // Drag Webcam PiP
  let camDragging = false;
  let camStart = { x: 0, y: 0, left: 0, top: 0 };
  camLayer.addEventListener("mousedown", (e) => {
    camDragging = true;
    const rect = camLayer.getBoundingClientRect();
    const parentRect = stageCanvas.getBoundingClientRect();
    camStart = {
      x: e.clientX,
      y: e.clientY,
      left: rect.left - parentRect.left,
      top: rect.top - parentRect.top
    };
  });
  window.addEventListener("mousemove", (e) => {
    if (!camDragging) return;
    const parentRect = stageCanvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(parentRect.width - camLayer.offsetWidth, camStart.left + (e.clientX - camStart.x)));
    const ny = Math.max(0, Math.min(parentRect.height - camLayer.offsetHeight, camStart.top + (e.clientY - camStart.y)));
    camLayer.style.right = "auto";
    camLayer.style.bottom = "auto";
    camLayer.style.left = `${nx}px`;
    camLayer.style.top = `${ny}px`;
  });
  window.addEventListener("mouseup", () => {
    camDragging = false;
  });

  // Button Events & Shortcuts
  pickScreenBtn.addEventListener("click", pickScrcpyWindow);
  heroPickBtn.addEventListener("click", pickScrcpyWindow);
  document.querySelectorAll(".tb-seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const aspect = btn.dataset.aspect;
      const patch = { stageAspect: aspect };
      if (aspect === "9:16" && config.chatBox.width <= 40) {
        patch.chatBox = { x: 4, y: 50, width: 92, height: 46 };
      } else if (aspect !== "9:16" && config.chatBox.width >= 80) {
        patch.chatBox = { x: 2, y: 35, width: 34, height: 62 };
      }
      applyStageConfig(patch);
      sendWS({ type: "update_config", config: patch });
    });
  });
  toggleEditBtn.addEventListener("click", () => setEditingMode(!isEditing));
  toggleCamBtn.addEventListener("click", toggleWebcam);
  fullscreenBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "l" || e.key === "L") setEditingMode(!isEditing);
    if (e.key === "f" || e.key === "F") fullscreenBtn.click();
  });

  // WebSocket Sync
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
        if (msg.event === "init" && msg.data?.config) {
          applyStageConfig(msg.data.config);
        } else if (msg.event === "config" && msg.data) {
          applyStageConfig(msg.data);
        }
      } catch (_err) {}
    };

    ws.onclose = () => {
      reconnectTimer = setTimeout(connectWS, 2000);
    };
  }

  connectWS();
})();
