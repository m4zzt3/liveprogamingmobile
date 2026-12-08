(() => {
  const chatStream = document.getElementById("chatStream");
  const pinnedSlot = document.getElementById("pinnedSlot");
  const viewerPill = document.getElementById("viewerPill");
  const viewerCountEl = document.getElementById("viewerCount");

  const NAME_PALETTE = [
    "#25f4ee",
    "#ff4d8d",
    "#fbbf24",
    "#4ade80",
    "#60a5fa",
    "#c084fc",
    "#fb923c",
    "#38bdf8",
    "#f472b6",
    "#a3e635"
  ];

  let config = {
    theme: "gaming-neon",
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
    showViewerBadge: false,
    align: "left",
    direction: "bottom",
    accentColor: "#00f2ea",
    randomNameColor: true
  };

  let statusState = { connected: false, username: "", viewerCount: 0 };
  let ws = null;
  let reconnectTimer = null;

  const urlParams = new URLSearchParams(window.location.search);
  const queryUser = (urlParams.get("user") || "").replace(/^@/, "").trim();

  function hashColor(str) {
    let hash = 0;
    const s = String(str || "user");
    for (let i = 0; i < s.length; i++) {
      hash = (hash * 31 + s.charCodeAt(i)) | 0;
    }
    return NAME_PALETTE[Math.abs(hash) % NAME_PALETTE.length];
  }

  function applyConfig(nextCfg) {
    config = { ...config, ...nextCfg };
    const root = document.documentElement;
    root.style.setProperty("--font-size", `${config.fontSize}px`);
    root.style.setProperty("--bg-alpha", (config.bgOpacity / 100).toFixed(2));
    root.style.setProperty("--accent", config.accentColor || "#00f2ea");

    document.body.className = [
      `theme-${config.theme}`,
      `align-${config.align}`,
      `dir-${config.direction}`,
      config.showAvatar ? "" : "hide-avatar",
      config.showUsername === false ? "hide-username" : "",
      config.showBadges ? "" : "hide-badges"
    ]
      .filter(Boolean)
      .join(" ");

    updateViewerPill();
    trimOverflow();
  }

  function updateViewerPill() {
    if (config.showViewerBadge && statusState.connected) {
      viewerCountEl.textContent = Number(statusState.viewerCount || 0).toLocaleString("id-ID");
      viewerPill.classList.remove("hidden");
    } else {
      viewerPill.classList.add("hidden");
    }
  }

  function createAvatarEl(nickname, avatarUrl, color) {
    const wrap = document.createElement("div");
    wrap.className = "avatar-wrap";
    wrap.style.background = color;
    const initial = (nickname || "?").trim().charAt(0).toUpperCase() || "?";

    if (avatarUrl) {
      const img = document.createElement("img");
      img.src = avatarUrl;
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.onerror = () => {
        wrap.textContent = initial;
      };
      wrap.appendChild(img);
    } else {
      wrap.textContent = initial;
    }
    return wrap;
  }

  function createBadgesEl(badges) {
    if (!Array.isArray(badges) || badges.length === 0) return null;
    const holder = document.createElement("span");
    holder.className = "badges";
    for (const b of badges) {
      const span = document.createElement("span");
      span.className = `badge badge-${b.type || "team"}`;
      span.textContent = b.label || "";
      holder.appendChild(span);
    }
    return holder;
  }

  function trimOverflow() {
    const limit = Number(config.maxMessages) || 12;
    while (chatStream.children.length > limit) {
      if (config.direction === "top") {
        chatStream.removeChild(chatStream.lastElementChild);
      } else {
        chatStream.removeChild(chatStream.firstElementChild);
      }
    }
  }

  function scheduleAutoHide(el) {
    const sec = Number(config.autoHideSeconds) || 0;
    if (sec <= 0) return;
    setTimeout(() => {
      if (!el.isConnected) return;
      el.classList.add("fading-out");
      setTimeout(() => {
        if (el.isConnected) el.remove();
      }, 480);
    }, sec * 1000);
  }

  function appendCard(el) {
    if (config.direction === "top") {
      chatStream.prepend(el);
    } else {
      chatStream.appendChild(el);
    }
    trimOverflow();
    scheduleAutoHide(el);
  }

  function renderEvent(evt, isReplay = false) {
    const type = evt.event;
    const d = evt.data || {};

    if (type === "gift" && !config.showGift) return;
    if (type === "follow" && !config.showFollow) return;
    if (type === "member" && !config.showJoin) return;
    if (type === "like" && !config.showLike) return;

    const nameColor = config.randomNameColor
      ? hashColor(d.uniqueId || d.nickname)
      : config.accentColor || "#25f4ee";

    const item = document.createElement("div");
    item.className = `chat-item event-${type}`;
    if (isReplay) {
      item.style.animation = "none";
    }

    if (type === "chat") {
      item.appendChild(createAvatarEl(d.nickname, d.avatar, nameColor));
      const body = document.createElement("div");
      body.className = "chat-body";

      const header = document.createElement("div");
      header.className = "chat-header";
      const badgesEl = createBadgesEl(d.badges);
      if (badgesEl) header.appendChild(badgesEl);

      const nameEl = document.createElement("span");
      nameEl.className = "chat-name";
      nameEl.style.color = nameColor;
      nameEl.textContent = d.nickname || d.uniqueId || "Penonton";
      header.appendChild(nameEl);

      const textEl = document.createElement("div");
      textEl.className = "chat-text";
      textEl.textContent = d.comment || "";

      body.appendChild(header);
      body.appendChild(textEl);
      item.appendChild(body);
      appendCard(item);
    } else if (type === "gift") {
      item.appendChild(createAvatarEl(d.nickname, d.avatar, "#ff0050"));
      const body = document.createElement("div");
      body.className = "chat-body";

      const header = document.createElement("div");
      header.className = "chat-header";
      const nameEl = document.createElement("span");
      nameEl.className = "chat-name";
      nameEl.style.color = "#ffffff";
      nameEl.textContent = d.nickname || "Penonton";
      header.appendChild(nameEl);

      const textEl = document.createElement("div");
      textEl.className = "gift-pill";
      if (d.giftIcon) {
        const icon = document.createElement("img");
        icon.className = "gift-icon";
        icon.src = d.giftIcon;
        icon.alt = "";
        icon.referrerPolicy = "no-referrer";
        textEl.appendChild(icon);
      } else {
        textEl.appendChild(document.createTextNode("🎁 "));
      }
      const qty = Number(d.repeatCount || 1);
      textEl.appendChild(
        document.createTextNode(`kirim ${d.giftName || "Gift"}${qty > 1 ? ` ×${qty}` : ""}`)
      );

      body.appendChild(header);
      body.appendChild(textEl);
      item.appendChild(body);
      appendCard(item);
    } else if (type === "follow") {
      item.appendChild(createAvatarEl(d.nickname, d.avatar, "#00f2ea"));
      const body = document.createElement("div");
      body.className = "chat-body";

      const nameEl = document.createElement("span");
      nameEl.className = "chat-name";
      nameEl.style.color = nameColor;
      nameEl.textContent = d.nickname || "Penonton";

      const sub = document.createElement("span");
      sub.className = "event-subtext";
      sub.textContent = " baru saja follow! ✨";

      body.appendChild(nameEl);
      body.appendChild(sub);
      item.appendChild(body);
      appendCard(item);
    } else if (type === "member") {
      const body = document.createElement("div");
      body.className = "chat-body";

      const nameEl = document.createElement("span");
      nameEl.className = "chat-name";
      nameEl.style.color = nameColor;
      nameEl.textContent = d.nickname || "Penonton";

      const sub = document.createElement("span");
      sub.className = "event-subtext";
      sub.textContent = " bergabung ke live";

      body.appendChild(nameEl);
      body.appendChild(sub);
      item.appendChild(body);
      appendCard(item);
    } else if (type === "like") {
      const body = document.createElement("div");
      body.className = "chat-body";

      const nameEl = document.createElement("span");
      nameEl.className = "chat-name";
      nameEl.style.color = nameColor;
      nameEl.textContent = d.nickname || "Penonton";

      const sub = document.createElement("span");
      sub.className = "event-subtext";
      sub.textContent = ` tap layar ❤️ ×${d.likeCount || 1}`;

      body.appendChild(nameEl);
      body.appendChild(sub);
      item.appendChild(body);
      appendCard(item);
    }
  }

  function renderPinned(msg) {
    pinnedSlot.innerHTML = "";
    if (!msg) {
      pinnedSlot.classList.add("hidden");
      return;
    }

    const nameColor = config.randomNameColor
      ? hashColor(msg.uniqueId || msg.nickname)
      : config.accentColor || "#25f4ee";

    const card = document.createElement("div");
    card.className = "pinned-card";
    card.appendChild(createAvatarEl(msg.nickname, msg.avatar, nameColor));

    const body = document.createElement("div");
    body.className = "chat-body";

    const header = document.createElement("div");
    header.className = "chat-header";

    const pinTag = document.createElement("span");
    pinTag.className = "pinned-tag";
    pinTag.textContent = "PINNED";
    header.appendChild(pinTag);

    const nameEl = document.createElement("span");
    nameEl.className = "chat-name";
    nameEl.style.color = nameColor;
    nameEl.textContent = msg.nickname || "Penonton";
    header.appendChild(nameEl);

    const textEl = document.createElement("div");
    textEl.className = "chat-text";
    textEl.textContent = msg.comment || "";

    body.appendChild(header);
    body.appendChild(textEl);
    card.appendChild(body);

    pinnedSlot.appendChild(card);
    pinnedSlot.classList.remove("hidden");
  }

  function connectWS() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    ws = new WebSocket(`${proto}//${window.location.host}`);

    ws.onopen = () => {
      if (queryUser) {
        ws.send(JSON.stringify({ type: "auto_connect_if_idle", username: queryUser }));
      }
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === "init") {
          statusState = msg.data.status || statusState;
          if (msg.data.config) applyConfig(msg.data.config);
          renderPinned(msg.data.pinned || null);
          chatStream.innerHTML = "";
          const history = Array.isArray(msg.data.history) ? msg.data.history : [];
          history.slice(-config.maxMessages).forEach((evt) => renderEvent(evt, true));
        } else if (msg.event === "config") {
          applyConfig(msg.data);
        } else if (msg.event === "status") {
          statusState = msg.data;
          updateViewerPill();
        } else if (msg.event === "viewers") {
          statusState.viewerCount = msg.data?.viewerCount ?? 0;
          updateViewerPill();
        } else if (msg.event === "pin") {
          renderPinned(msg.data);
        } else if (msg.event === "clear") {
          chatStream.innerHTML = "";
          renderPinned(null);
        } else if (["chat", "gift", "follow", "member", "like"].includes(msg.event)) {
          renderEvent(msg, false);
        }
      } catch (_err) {}
    };

    ws.onclose = () => {
      reconnectTimer = setTimeout(connectWS, 2000);
    };
  }

  connectWS();
})();
