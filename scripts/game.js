(() => {
  const $ = (id) => document.getElementById(id),
    world = $("world"),
    ctx = world.getContext("2d"),
    overlay = $("overlay");
  let W = 960,
    H = 470,
    FLOOR = 370,
    ROAD_Y = 420,
    viewScale = 1,
    viewDpr = 1,
    MAP = 6900,
    END_X = MAP - 80;
  const SHOP_GAP = 700,
    TARGET = 500,
    SECONDS = 30;
  const purpleEnemySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <defs>
    <radialGradient id="blobGrad" cx="40%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#a488ff"/>
      <stop offset="55%" stop-color="#7d5ce6"/>
      <stop offset="100%" stop-color="#5a38b8"/>
    </radialGradient>
    <linearGradient id="footGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6946cf"/>
      <stop offset="100%" stop-color="#492b9e"/>
    </linearGradient>
  </defs>
  <g id="purple-enemy">
    <ellipse cx="42" cy="96" rx="18" ry="11" fill="url(#footGrad)"/>
    <ellipse cx="78" cy="96" rx="18" ry="11" fill="url(#footGrad)"/>
    <path d="M 60 18 C 92 18, 108 40, 106 66 C 104 88, 86 96, 60 96 C 34 96, 16 88, 14 66 C 12 40, 28 18, 60 18 Z" fill="url(#blobGrad)"/>
    <ellipse cx="52" cy="26" rx="18" ry="6" fill="#9a7ff5" opacity="0.35"/>
    <circle cx="43" cy="56" r="14" fill="#e8e8ec" stroke="#2d1a66" stroke-width="1.5"/>
    <circle cx="77" cy="56" r="14" fill="#e8e8ec" stroke="#2d1a66" stroke-width="1.5"/>
    <circle cx="47" cy="57" r="6" fill="#141418"/>
    <circle cx="73" cy="57" r="6" fill="#141418"/>
    <circle cx="45" cy="55" r="1.8" fill="#ffffff"/>
    <circle cx="71" cy="55" r="1.8" fill="#ffffff"/>
    <path d="M 24 38 L 54 45" stroke="#111115" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M 96 38 L 66 45" stroke="#111115" stroke-width="7.5" stroke-linecap="round"/>
  </g>
</svg>`;
  const purpleEnemyImage = new Image();
  purpleEnemyImage.decoding = "async";
  purpleEnemyImage.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(purpleEnemySvg);
  function resizeWorld() {
    const box = world.getBoundingClientRect(),
      vw = Math.max(1, box.width || window.innerWidth || 960),
      vh = Math.max(1, box.height || window.innerHeight || 540),
      portrait = vw < vh,
      baseW = portrait ? 390 : 960,
      baseH = portrait ? 844 : 540;
    viewScale = Math.min(vw / baseW, vh / baseH);
    viewDpr = Math.min(window.devicePixelRatio || 1, 2);
    W = vw / viewScale;
    H = vh / viewScale;
    FLOOR = Math.round(H * (portrait ? 0.56 : 0.65));
    ROAD_Y = Math.round(FLOOR + (H - FLOOR) * 0.24);
    world.width = Math.round(vw * viewDpr);
    world.height = Math.round(vh * viewDpr);
  }
  resizeWorld();
  const names = [
    "BAKERY",
    "BOOKSHOP",
    "FASHION",
    "FLOWERS",
    "CAFÉ",
    "MARKET",
    "BARBER",
    "TOY SHOP",
    "TECH",
    "EATERY",
  ];
  const shops = names.map((name, i) => ({
    name,
    type: i,
    x: 0,
    w: 320,
    h: 300,
  }));
function startX() {
  const screenW = W || window.innerWidth || 393;
return Math.round(screenW * 0.5);

}

  function layoutRoute() {
    const screenBuffer = startX() + Math.round(W * 0.65);
    shops.forEach((shop, index) => {
      shop.x = screenBuffer + index * SHOP_GAP;
    });
    const lastShop = shops[shops.length - 1];
    MAP = lastShop.x + lastShop.w + Math.round(W * 0.8);
    END_X = MAP - 80;
  }

  layoutRoute();
  const CAFE = 4,
    offerDiscounts = [15, 20, 25],
    shopOfferConfig = {
      0: { merchant: "Golden Crust Bakery", description: "bakery treats" },
      1: {
        merchant: "Story Corner Books",
        description: "books and stationery",
      },
      2: { merchant: "Thread & Needle", description: "fashion items" },
      3: { merchant: "Petal Florist", description: "fresh flowers" },
      4: { merchant: "Café Luna", description: "any coffee" },
      5: { merchant: "Corner Market", description: "market essentials" },
      6: { merchant: "Gentleman’s Cut", description: "barber services" },
      7: { merchant: "Toybox", description: "toys and games" },
      8: { merchant: "Bright Tech", description: "electronics" },
      9: { merchant: "Street Slice", description: "restaurant meals" },
    };
  // Keep pickups distributed from the first shop through the post-shop sprint.
  // The initial screen buffer remains shop-free; the route starts at shop one.
  const routeStart = shops[0].x + shops[0].w + 130,
    routeEnd = END_X - 55,
    coinArcs = [],
    coinRoute = [{ x: startX() + 180, h: 42, tier: 0, value: 10 }];

  for (let x = routeStart; x + 340 < routeEnd; x += 590) {
    const tier = Math.min(
      3,
      1 + (Math.floor((x - routeStart) / (SHOP_GAP * 3)) % 3),
    );
    coinArcs.push({
      start: x,
      end: x + 340,
      peak: tier === 1 ? 245 : tier === 2 ? 325 : 365,
      tier,
    });
  }
  // Anchor the final arc to the finish so the last sprint never becomes empty.
  const lastArc = coinArcs[coinArcs.length - 1];
  if (!lastArc || lastArc.end < routeEnd - 260) {
    const start = Math.max(routeStart, routeEnd - 340);
    coinArcs.push({ start, end: start + 280, peak: 325, tier: 2 });
  }
  // Ground coins fill the beats between arcs; include a few through the finish buffer.
  for (let x = routeStart + 480; x < routeEnd; x += 590) {
    coinRoute.push({ x, h: 42, tier: 0, value: 10 });
  }
  coinArcs.forEach((arc) => {
    arc.first = coinRoute.length;
    for (let i = 0; i < 5; i++) {
      const t = 0.1 + i * 0.2,
        h = 42 + (arc.peak - 42) * (1 - Math.pow((t - 0.5) * 2, 2)),
        value = arc.tier >= 3 ? 50 : arc.tier === 2 ? 25 : 10;
      coinRoute.push({
        x: arc.start + (arc.end - arc.start) * t,
        h,
        tier: arc.tier,
        value,
      });
    }
    arc.last = coinRoute.length - 1;
  });
  coinRoute.sort((a, b) => a.x - b.x);
  const coins = coinRoute.map((c) => ({
    x: c.x,
    y: ROAD_Y - c.h,
    h: c.h,
    tier: c.tier,
    value: c.value,
  })),
    tickets = [{ x: shops[CAFE].x + 95, y: ROAD_Y - 54 }],
    hazards = (() => {
      const positions = [];
      for (
        let x = shops[0].x + shops[0].w + 460;
        x < routeEnd - 120;
        x += 700
      ) {
        positions.push(x);
      }
      // Guarantee a final obstacle beat after the last shop, inside the sprint buffer.
      const finalHazard =
        shops[shops.length - 1].x + shops[shops.length - 1].w + 260;
      if (
        finalHazard < routeEnd - 30 &&
        positions.every((x) => Math.abs(x - finalHazard) > 180)
      ) {
        positions.push(finalHazard);
      }
      return positions.map((x, i) => ({ x, phase: i * 2.4 }));
    })();
  let layoutFrame = 0;
  function refreshWorldLayout() {
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      const oldRoad = ROAD_Y;
      resizeWorld();
      layoutRoute();
      player.y += ROAD_Y - oldRoad;
      coins.forEach((c, i) => {
        c.h = coinRoute[i].h;
        c.tier = coinRoute[i].tier;
        c.value = coinRoute[i].value;
        c.y = ROAD_Y - c.h;
      });
      tickets.forEach((t) => {
        t.x = shops[CAFE].x + 95;
        t.y = ROAD_Y - 54;
      });
      if (!$("gameUI").hidden) draw(performance.now());
    });
  }
  window.addEventListener("resize", refreshWorldLayout, { passive: true });
  window.addEventListener("orientationchange", refreshWorldLayout, {
    passive: true,
  });
  window.visualViewport?.addEventListener("resize", refreshWorldLayout, {
    passive: true,
  });
  let lastJumpAt = 0;
  let state = {
    collected: [],
    collectedTickets: [],
    coupons: [],
    coinBank: 0,
    runCount: 0,
    characterIndex: 0,
    coinStyle: 0,
    couponStyle: 0,
  },
    activeOffer = buildShopOffer(CAFE, 0),
    paused = false,
    pausedAt = 0,
    visualOffset = 0,
    player = {
     x: startX(),

      y: ROAD_Y,
      vy: 0,
      lives: 3,
      jumpStage: 0,
      jumpChainUntil: 0,
    },
    held = { jump: false },
    cam = 0,
    last = performance.now(),
    toastTimer,
    ended = false,
    cancelChallenge = null,
    coinFX = [],
    hurtUntil = 0,
    runSpeed = 148,
    stepClock = 0,
    startAt = 0,
    gamepadPrev = { jump: false, offer: false, back: false };
  try {
    const saved = JSON.parse(
      localStorage.getItem("deal-hunter-proposition-v4"),
    );
    if (saved) state = { ...state, ...saved };
    if (!Array.isArray(state.collected)) state.collected = [];
    if (!Array.isArray(state.collectedTickets)) state.collectedTickets = [];
    if (!Array.isArray(state.coupons))
      state.coupons = state.coupon ? [state.coupon] : [];
    delete state.coupon;
    if (!Number.isFinite(state.coinBank)) state.coinBank = 0;
    if (!Number.isFinite(state.runCount)) state.runCount = 0;
    if (
      !Number.isInteger(state.characterIndex) ||
      state.characterIndex < 0 ||
      state.characterIndex > 2
    )
      state.characterIndex = 0;
    if (
      !Number.isInteger(state.coinStyle) ||
      state.coinStyle < 0 ||
      state.coinStyle > 2
    )
      state.coinStyle = 0;
    if (
      !Number.isInteger(state.couponStyle) ||
      state.couponStyle < 0 ||
      state.couponStyle > 2
    )
      state.couponStyle = 0;
    delete state.avatarData;
    delete state.avatarEnabled;
    delete state.tries;
  } catch { }
  const save = () => {
    try {
      localStorage.setItem("deal-hunter-proposition-v4", JSON.stringify(state));
    } catch { }
  };
  function updateAvatarButtons() {
    $("avatarBtn").setAttribute("aria-label", "Open profile");
    $("avatarBtn").title = "Open profile";
    drawHudPortrait();
  }
  // All sound is generated locally: short action effects only, with no looping background tune.
  let audio = null,
    musicTimer = null,
    musicOn = false,
    stepNumber = 0;
  function musicButton() {
    const b = $("musicBtn");
    $("soundLabel").textContent = musicOn ? "Sound on" : "Sound off";
    $("soundWaves").style.display = musicOn ? "inline" : "none";
    $("soundSlash").style.display = musicOn ? "none" : "inline";
    b.setAttribute("aria-pressed", String(musicOn));
    b.setAttribute("aria-label", musicOn ? "Mute sound" : "Turn sound on");
    b.title = musicOn ? "Mute sound" : "Turn sound on";
  }
  async function toggleMusic() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        announce("Audio is not available in this browser.");
        return;
      }
      audio = new AC();
    }
    if (audio.state === "suspended") await audio.resume();
    musicOn = !musicOn;
    clearInterval(musicTimer);
    musicTimer = null;
    musicButton();
  }
  function playTone(freq, volume, wave, duration, endFreq = null) {
    if (!audio || !musicOn) return;
    const t = audio.currentTime,
      osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq)
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration * 0.65);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.035);
    gain.gain.setTargetAtTime(0.0001, t + duration * 0.68, duration * 0.18);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration);
  }
  // All action effects are synthesized here with Web Audio; no external audio files are used.
  function sfx(kind) {
    if (!musicOn || !audio) return;
    if (kind === "step")
      playTone(stepNumber++ % 2 ? 196 : 220, 0.018, "sine", 0.055);
    if (kind === "jump") playTone(330, 0.045, "triangle", 0.17, 523);
    if (kind === "land") playTone(175, 0.025, "sine", 0.09, 130);
    if (kind === "coin") {
      playTone(659, 0.05, "sine", 0.11);
      setTimeout(() => playTone(880, 0.038, "sine", 0.12), 65);
    }
    if (kind === "slice") playTone(740, 0.032, "triangle", 0.07);
    if (kind === "bad") playTone(196, 0.03, "triangle", 0.12, 147);
    if (kind === "win") {
      [523, 659, 784, 1046].forEach((n, i) =>
        setTimeout(() => playTone(n, 0.035, "triangle", 0.2), i * 115),
      );
    }
  }
  $("musicBtn").onclick = toggleMusic;
  function selectControlHelp(mode) {
    document.querySelectorAll("[data-control-mode]").forEach((el) => {
      el.hidden = el.dataset.controlMode !== mode;
    });
  }
  selectControlHelp(
    window.matchMedia("(pointer:coarse)").matches ? "touch" : "keyboard",
  );
  window.addEventListener("gamepadconnected", () => {
    if (!$("welcome").hidden) selectControlHelp("pad");
  });
  function hud() {
    const score = state.collected.length * 100,
      level = Math.floor(score / 500) + 1;
    $("coins").textContent = state.coinBank;
    $("tickets").textContent = state.coupons.length;
    $("routeScore").textContent = score;
    $("avatarLevel").textContent = "Lv " + level;
    $("avatarBtn").setAttribute("aria-label", "Open profile · level " + level);
    document
      .querySelector(".lives")
      ?.setAttribute("aria-label", `${player.lives} lives`);
    document
      .querySelectorAll(".life-icon")
      .forEach((icon, i) =>
        icon.classList.toggle("is-lost", i >= player.lives),
      );
    drawHudPortrait();
    if ($("profileLevel")) $("profileLevel").textContent = level;
    if ($("profileTier"))
      $("profileTier").textContent =
        coinTier().name + " tier · " + state.coinBank + " coins";
  }
  function announce(text) {
    $("status").textContent = text;
    const prompt = document.querySelector(".prompt");
    prompt.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      prompt.hidden = true;
      $("status").textContent = "";
    }, 1250);
  }
  function nearShop() {
    return shops.findIndex(
      (s) => Math.abs(player.x - (s.x + s.w / 2)) < s.w / 2 + 20,
    );
  }
  let lastFocus = null,
    offerTransitionTimer = null,
    offerLaunchId = 0;
  function open(html, onClose = close) {
    lastFocus = document.activeElement;
    const isChallenge = html.includes('id="challenge"'),
      isProfile = html.includes('id="profileView"'),
      isTickets = html.includes('id="ticketsWallet"'),
      isTransition = html.includes('id="offerTransition"'),
      isEnd = html.includes('class="end-result"');
    overlay.innerHTML = '<article class="dialog">' + html + "</article>";
    overlay.classList.toggle("game-panel", isChallenge);
    overlay.classList.toggle(
      "card-panel",
      !isChallenge && !isProfile && !isTickets && !isTransition && !isEnd,
    );
    overlay.classList.toggle("profile-panel", isProfile);
    overlay.classList.toggle("tickets-panel", isTickets);
    overlay.classList.toggle("transition-panel", isTransition);
    overlay.classList.toggle("end-panel", isEnd);
    if (!isChallenge && !isTransition && !isEnd) {
      const x = document.createElement("button");
      x.className = "modal-close";
      x.type = "button";
      x.setAttribute("aria-label", "Close");
      x.title = "Close";
      x.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      x.onclick = onClose;
      overlay.querySelector(".dialog").append(x);
    }
    overlay.classList.add("open");
    const first = overlay.querySelector("button:not(:disabled)");
    if (first) first.focus();
const barColor = isChallenge ? "#e7e4d3" : "#4d5e59";
    document.documentElement.style.backgroundColor = barColor;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", barColor);
  }
  function close() {
    clearTimeout(offerTransitionTimer);
    offerTransitionTimer = null;
    overlay.classList.remove(
      "open",
      "profile-panel",
      "tickets-panel",
      "transition-panel",
      "end-panel",
    );
    overlay.innerHTML = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    const isWelcome = $("welcome") && !$("welcome").hidden;
    const barColor = isWelcome ? "#efe7d2" : "#a8d7d2";
    document.documentElement.style.backgroundColor = barColor;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", barColor);
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else announce("Fullscreen is not available in this browser.");
    } catch {
      announce("Fullscreen is not available here.");
    }
  }
  const fullscreenBtn = document.createElement("button");
  fullscreenBtn.id = "fullscreenBtn";
  fullscreenBtn.type = "button";
  fullscreenBtn.title = "Fullscreen (F)";
  fullscreenBtn.setAttribute("aria-label", "Enter fullscreen");
  fullscreenBtn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5"/></svg><span>Fullscreen</span>';
  document.querySelector(".hud-actions").append(fullscreenBtn);
  fullscreenBtn.onclick = toggleFullscreen;
  function syncFullscreenButton() {
    const active = !!document.fullscreenElement;
    fullscreenBtn.setAttribute(
      "aria-label",
      active ? "Exit fullscreen" : "Enter fullscreen",
    );
    fullscreenBtn.title = active ? "Exit fullscreen (F)" : "Fullscreen (F)";
    fullscreenBtn.querySelector("span").textContent = active
      ? "Exit fullscreen"
      : "Fullscreen";
    fullscreenBtn
      .querySelector("path")
      .setAttribute(
        "d",
        active
          ? "M8 3v5H3M21 8h-5V3M16 21v-5h5M3 16h5v5"
          : "M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5",
      );
  }
  document.addEventListener("fullscreenchange", () => {
    syncFullscreenButton();
    refreshWorldLayout();
  });
  document.addEventListener("keydown", (e) => {
    const el = e.target,
      editing =
        el.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName || "");
    if (!editing && e.key.toLowerCase() === "f" && !e.repeat) {
      e.preventDefault();
      toggleFullscreen();
    }
  });
  function resetRun() {
    activeOffer = buildShopOffer(CAFE, state.runCount);
    state.runCount++;
    paused = false;
    pausedAt = 0;
    visualOffset = 0;
    $("gameUI").classList.remove("paused");
    syncPauseButton();
  player.x = startX();

    player.y = ROAD_Y;
    player.vy = 0;
    player.jumpStage = 0;
    player.jumpChainUntil = 0;
    player.lives = 3;
    cam = 0;
    coinFX = [];
    hurtUntil = 0;
    state.collected = [];
    state.collectedTickets = [];
    save();
    hud();
    ended = false;
    startAt = performance.now() + 3000;
  }

    function setStatusBarColor(hexColor) {
    document.documentElement.style.backgroundColor = hexColor;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", hexColor);
  }

  function startStreet() {
    close();
    $("welcome").hidden = true;
    $("gameUI").hidden = false;
    setStatusBarColor("#a8d7d2");
    resetRun();
    if (!musicOn) toggleMusic();
    world.focus();
  }
  $("startGame").onclick = startStreet;
  function showEnd(reason = "street") {
    ended = true;
    const won = reason === "street",
      actionId = won ? "nextRound" : "replay",
      actionLabel = won ? "Next round" : "Replay";
    open(
      '<div class="end-result"><h2>' +
      (won ? "SUCCESS" : "Game Over") +
      '</h2><p class="end-subtitle">' +
      (won ? "You completed the street." : "All three hearts are gone.") +
      '</p><p class="end-stats"><span>Score <b>' +
      state.collected.length * 100 +
      "</b></span><span>Level <b>" +
      (Math.floor(state.collected.length / 5) + 1) +
      "</b></span><span>Coins <b>" +
      state.coinBank +
      '</b></span></p><div class="actions"><button class="primary" id="' +
      actionId +
      '">' +
      actionLabel +
      "</button></div></div>",
    );
    $(actionId).onclick = startStreet;
  }
  function interact(index = nearShop()) {
    if (paused || overlay.classList.contains("open") || nowCountingIn()) return;
    const i = index;
    if (i < 0) return;
    activeOffer = buildShopOffer(i, Math.max(0, state.runCount - 1));
    showOffer();
  }
  function couponPngUrl(style = state.couponStyle) {
    const name = DEALHUNTER_ASSETS.catalog.coupons[
      Math.max(0, Math.min(2, style | 0))
    ]
      .split("/")
      .pop();
    return new URL("./assets/02_coupons/png/" + name + ".png", location.href)
      .href;
  }
  function coinPngUrl(style = state.coinStyle) {
    const name = DEALHUNTER_ASSETS.catalog.coins[
      Math.max(0, Math.min(2, style | 0))
    ]
      .split("/")
      .pop();
    return new URL("./assets/01_coins/png/" + name + ".png", location.href)
      .href;
  }
  const couponSvgSourceCache = new Map();
  function couponSvgUrl(style = state.couponStyle) {
    const index = Math.max(
      0,
      Math.min(DEALHUNTER_ASSETS.catalog.coupons.length - 1, style | 0),
    ),
      name = DEALHUNTER_ASSETS.catalog.coupons[index].split("/").pop();
    return new URL("./assets/02_coupons/svg/" + name + ".svg", location.href)
      .href;
  }
  function couponSvgSource(style = state.couponStyle) {
    const index = Math.max(
      0,
      Math.min(DEALHUNTER_ASSETS.catalog.coupons.length - 1, style | 0),
    );
    if (!couponSvgSourceCache.has(index)) {
      couponSvgSourceCache.set(
        index,
        fetch(couponSvgUrl(index)).then((response) => {
          if (!response.ok)
            throw new Error("Coupon SVG failed to load: " + index);
          return response.text();
        }),
      );
    }
    return couponSvgSourceCache.get(index);
  }
  async function couponSvgBaseData(style = state.couponStyle) {
    const source = await couponSvgSource(style),
      doc = new DOMParser().parseFromString(source, "image/svg+xml");
    if (doc.querySelector("parsererror"))
      throw new Error("Coupon SVG is invalid.");
    doc.querySelectorAll("text").forEach((node) => node.remove());
    return (
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        new XMLSerializer().serializeToString(doc.documentElement),
      )
    );
  }
  async function couponSvgData(
    offer,
    style = state.couponStyle,
    includeDiscount = true,
  ) {
    const source = await couponSvgSource(style),
      doc = new DOMParser().parseFromString(source, "image/svg+xml"),
      svg = doc.documentElement;
    if (doc.querySelector("parsererror"))
      throw new Error("Coupon SVG is invalid.");
    const couponStyle = Math.max(0, Math.min(2, style | 0)),
      discount = (offer?.discount || 0) + "%";
    const discountNodes = Array.from(svg.querySelectorAll("text")).filter(
      (node) => /%/.test(node.textContent || ""),
    );
    Array.from(svg.querySelectorAll("text")).forEach((node) => {
      if (!discountNodes.includes(node)) node.remove();
    });
    if (includeDiscount && discountNodes.length) {
      discountNodes.forEach((node, index) => {
        node.textContent = discount;
        node.setAttribute(
          "font-size",
          couponStyle === 0 ? "64" : couponStyle === 1 ? "52" : "60",
        );
        if (couponStyle === 0) {
          node.setAttribute("textLength", "132");
          node.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
        if (couponStyle === 1) {
          node.setAttribute("textLength", "112");
          node.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
        if (couponStyle === 2) {
          node.setAttribute("textLength", "128");
          node.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
        if (index > 0 && couponStyle === 1)
          node.setAttribute("font-size", "50");
      });
      if (couponStyle === 2) discountNodes[0].setAttribute("y", "18");
    }
    return (
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg))
    );
  }
  function showOffer() {
    if (offerTransitionTimer || cancelChallenge) return;
    const launchId = ++offerLaunchId;
    open(
      '<div id="offerTransition" class="challenge-transition" role="status" aria-live="polite"><span>' +
      escapeHtml(activeOffer.merchant) +
      "</span><strong>" +
      activeOffer.discount +
      "% OFF Challenge</strong></div>",
    );
    offerTransitionTimer = setTimeout(() => {
      offerTransitionTimer = null;
      startChallenge(launchId);
    }, 1500);
  }
  function expiryDateFor(coupon) {
    if (coupon.expiresAt) {
      const d = new Date(coupon.expiresAt);
      if (!Number.isNaN(d.getTime())) return d;
    }
    if (coupon.createdAt) {
      const d = new Date(coupon.createdAt);
      if (!Number.isNaN(d.getTime())) return new Date(d.getTime() + 30 * 864e5);
    }
    const old = String(coupon.expires || "");
    const uk = old.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (uk)
      return new Date(
        Number(uk[3]),
        Number(uk[2]) - 1,
        Number(uk[1]),
        23,
        59,
        59,
      );
    const parsed = new Date(old);
    return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  }
  function makeTicketCode() {
    return (
      "DH-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      Math.random().toString(36).slice(2, 6).toUpperCase()
    );
  }
  function ensureTicketCode(coupon) {
    if (
      !coupon.code ||
      new TextEncoder().encode(String(coupon.code)).length > 17
    ) {
      coupon.code = makeTicketCode();
      save();
    }
    return coupon.code;
  }
  function closeTicketDetails(
    layer = overlay.querySelector(".ticket-detail-layer"),
  ) {
    if (!layer) return false;
    const focusTarget = layer.returnFocus;
    layer.remove();
    overlay.classList.remove("ticket-detail-open");
    focusTarget?.focus?.();
    return true;
  }
  function loadSvgImage(svg) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }
  async function saveTicketImage(coupon, code, status) {
    const style = state.couponStyle,
      discount = Number(coupon.discount) || 0,
      art = await loadSvgImage(await couponSvgData(coupon, style, true)),
      qr = await loadSvgImage(window.DHQR.toSvg(code)),
      canvas = document.createElement("canvas"),
      scale = 3,
      w = 900,
      h = 1200,
      ctx = canvas.getContext("2d");
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#f5f2e8";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2f9f6c";
    ctx.fillRect(0, 0, w, 18);
    ctx.textAlign = "center";
    ctx.fillStyle = "#1c2118";
    ctx.font = '700 54px "Sour Gummy", system-ui, sans-serif';
    ctx.fillText(coupon.merchant || "Local shop", w / 2, 104);
    ctx.drawImage(art, 260, 125, 380, 380);
    ctx.font = "600 2rem Inter, system-ui, sans-serif";
    ctx.fillText(
      discount +
      "% OFF · " +
      (coupon.description || coupon.offer || "Shop offer"),
      w / 2,
      550,
    );
    ctx.fillStyle = "#fff";
    ctx.fillRect(300, 590, 300, 300);
    ctx.drawImage(qr, 312, 602, 276, 276);
    ctx.fillStyle = "#1c2118";
    ctx.font = "700 30px ui-monospace, monospace";
    ctx.fillText(code, w / 2, 955);
    ctx.font = "500 27px Inter, system-ui, sans-serif";
    ctx.fillText(status + " · 30-day offer", w / 2, 1015);
    ctx.font = "600 1.375rem Inter, system-ui, sans-serif";
    ctx.fillStyle = "#6d6657";
    ctx.fillText("Deal Hunter", w / 2, 1120);
    const link = document.createElement("a");
    link.download = "deal-hunter-ticket-" + code + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }
  function openTicketDetails(coupon) {
    const expiry = expiryDateFor(coupon),
      code = ensureTicketCode(coupon),
      status =
        coupon.used || coupon.claimed
          ? "Already used"
          : expiry.getTime() < Date.now()
            ? "Expired"
            : "Valid until " + expiry.toLocaleDateString(),
      layer = document.createElement("div"),
      dialog = document.createElement("section"),
      closeButton = document.createElement("button"),
      returnFocus = document.activeElement;
    layer.className = "ticket-detail-layer";
    layer.returnFocus = returnFocus;
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");
    layer.setAttribute(
      "aria-label",
      (coupon.merchant || "Shop") + " coupon details",
    );
    dialog.className = "ticket-detail-view";
    dialog.innerHTML =
      '<header class="ticket-detail-topbar"></header><div class="ticket-detail-content"><h2>' +
      escapeHtml(coupon.merchant || "Local shop") +
      '</h2><p class="ticket-detail-offer">' +
      escapeHtml(coupon.discount || 0) +
      "% OFF · " +
      escapeHtml(coupon.description || coupon.offer || "Shop offer") +
      '</p><div class="ticket-qr">' +
      window.DHQR.toSvg(code) +
      '</div><p class="ticket-redemption-code">' +
      escapeHtml(code) +
      '</p><p class="ticket-detail-expiry">' +
      status +
      ' · 30-day offer</p></div><footer class="ticket-detail-actions"><button class="ticket-save-button" type="button">Save ticket</button><button class="ticket-wallet-button" type="button">Add to Wallet</button></footer>';
    closeButton.type = "button";
    closeButton.className = "modal-close";
    closeButton.setAttribute("aria-label", "Close coupon details");
    closeButton.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    closeButton.onclick = () => closeTicketDetails(layer);
    dialog.querySelector(".ticket-detail-topbar").append(closeButton);
    dialog.querySelector(".ticket-save-button").onclick = (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      saveTicketImage(coupon, code, status)
        .catch((error) => {
          console.error("Could not save ticket image", error);
        })
        .finally(() => {
          if (button.isConnected) button.disabled = false;
        });
    };
    dialog.querySelector(".ticket-wallet-button").onclick = () =>
      announce("Apple Wallet pass is not configured for this coupon.");
    layer.addEventListener("click", (event) => {
      if (event.target === layer) closeTicketDetails(layer);
    });
    overlay.classList.add("ticket-detail-open");
    layer.append(dialog);
    overlay.append(layer);
    closeButton.focus();
  }
  function openTickets() {
    open(
      '<section id="ticketsWallet" class="tickets-wallet"><header class="tickets-header"><h2>My Tickets (<span id="ticketCount">' +
      state.coupons.length +
      '</span>)</h2></header><div id="ticketList" class="ticket-list"></div></section>',
    );
    const list = $("ticketList");
    if (!state.coupons.length) {
      const empty = document.createElement("p");
      empty.className = "ticket-empty";
      empty.textContent =
        "No tickets yet. Win a shop challenge to earn your first coupon.";
      list.append(empty);
      return;
    }
    state.coupons.forEach((coupon) => {
      const expiry = expiryDateFor(coupon),
        remaining = Math.max(
          0,
          Math.ceil((expiry.getTime() - Date.now()) / 864e5),
        ),
        card = document.createElement("button");
      ensureTicketCode(coupon);
      card.type = "button";
      card.className = "ticket-entry";
      card.setAttribute(
        "aria-label",
        "View " +
        (coupon.merchant || "shop") +
        " coupon, " +
        (coupon.discount || 0) +
        " percent off",
      );
      const badge = document.createElement("span");
      badge.className = "ticket-entry-badge";
      badge.dataset.couponStyle = String(state.couponStyle);
      const img = document.createElement("img");
      img.className = "ticket-entry-art";
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      couponSvgBaseData(state.couponStyle)
        .then((src) => {
          if (img.isConnected) img.src = src;
        })
        .catch(() => img.remove());
      const discount = document.createElement("span");
      discount.className = "ticket-entry-discount";
      discount.textContent = "-" + (coupon.discount || 0) + "%";
      badge.append(img, discount);
      const title = document.createElement("strong");
      title.className = "ticket-entry-merchant";
      title.textContent = coupon.merchant || "Local shop";
      const status = document.createElement("span");
      status.className = "ticket-entry-status";
      status.textContent = remaining + " days remaining";
      card.append(badge, title, status);
      card.onclick = () => openTicketDetails(coupon);
      list.append(card);
    });
  }
  function showTicketNotice(discount, merchant, sourceRect) {
    const notice = $("ticketNotice"),
      button = $("ticketsBtn");
    if (!button) return;
    let toast = document.getElementById("ticketToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ticketToast";
      toast.className = "ticket-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.hidden = true;
      document.body.append(toast);
    }
    if (notice) {
      notice.hidden = false;
      button.classList.remove("ticket-added");
      void button.offsetWidth;
      button.classList.add("ticket-added");
      clearTimeout(showTicketNotice.timer);
      showTicketNotice.timer = setTimeout(() => {
        notice.hidden = true;
        button.classList.remove("ticket-added");
      }, 2500);
    }
    if (toast) {
      toast.textContent =
        "Won " + discount + "% OFF · " + merchant + " — Saved to Tickets";
      toast.hidden = false;
      clearTimeout(showTicketNotice.toastTimer);
      showTicketNotice.toastTimer = setTimeout(() => {
        toast.hidden = true;
      }, 2500);
    }
    const target = button.getBoundingClientRect();
    if (
      !sourceRect ||
      !target.width ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const flyer = document.createElement("img");
    flyer.className = "ticket-flight";
    flyer.alt = "";
    flyer.setAttribute("aria-hidden", "true");
    flyer.style.left = sourceRect.left + sourceRect.width / 2 + "px";
    flyer.style.top = sourceRect.top + sourceRect.height / 2 + "px";
    document.body.append(flyer);
    const dx =
      target.left +
      target.width / 2 -
      (sourceRect.left + sourceRect.width / 2),
      dy =
        target.top +
        target.height / 2 -
        (sourceRect.top + sourceRect.height / 2);
    couponSvgData(
      { discount, merchant, description: "deal" },
      state.couponStyle,
      true,
    )
      .then((src) => {
        if (!flyer.isConnected) return;
        flyer.onload = () => {
          if (!flyer.isConnected) return;
          if (typeof flyer.animate !== "function") {
            flyer.remove();
            return;
          }
          const animation = flyer.animate(
            [
              { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
              {
                transform:
                  "translate3d(" +
                  dx +
                  "px," +
                  dy +
                  "px,0) translate(-50%,-50%) scale(.12)",
                opacity: 0.2,
              },
            ],
            {
              duration: 760,
              easing: "cubic-bezier(.2,.8,.25,1)",
              fill: "forwards",
            },
          );
          animation.onfinish = () => flyer.remove();
        };
        flyer.onerror = () => flyer.remove();
        flyer.src = src;
      })
      .catch(() => flyer.remove());
  }
  $("ticketsBtn").addEventListener("click", openTickets);
  async function startChallenge(launchId = null) {
    const art = DEALHUNTER_ASSETS.catalog.challengeArt;
    const assetPaths = [art.goodBean, art.burntBean, ...art.scenery];
    const images = await Promise.all(
      assetPaths.map((path) => DEALHUNTER_ASSETS.loadPng(path).promise),
    );
    if (
      launchId !== null &&
      (launchId !== offerLaunchId ||
        !overlay.classList.contains("transition-panel"))
    )
      return;
    const [goodBean, burntBean, ...sceneImages] = images;
    if (!goodBean || !burntBean) {
      announce("Coffee bean artwork could not be loaded.");
      return;
    }

    let cw = 640,
      ch = 360,
      dpr = 1;
    open(
      '<div id="challengeScene"><canvas class="gamecanvas" id="challenge" width="640" height="360" tabindex="0" aria-label="Slice flying coffee beans; avoid burnt beans"></canvas><header id="challengeHud" aria-label="Challenge status"><div class="challengeHud-row"><span class="challenge-score">Score <b id="score">0</b> <span>/ ' +
      TARGET +
      '</span></span><strong class="challenge-title">' +
      activeOffer.merchant +
      ' · coffee bean challenge</strong><div class="challenge-end"><span><b id="timer">' +
      SECONDS +
      '</b>s</span><button id="challengeBack" aria-label="Close challenge" title="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div></div><div class="challengeMeters"><div class="challengeMeter scoreMeter" role="progressbar" aria-label="Score progress" aria-valuemin="0" aria-valuemax="' +
      TARGET +
      '" aria-valuenow="0"><div id="scoreProgress"></div></div><div class="challengeMeter timeMeter" role="progressbar" aria-label="Time remaining" aria-valuemin="0" aria-valuemax="' +
      SECONDS +
      '" aria-valuenow="' +
      SECONDS +
      '"><div id="timeProgress"></div></div></div></header></div>',
    );
    const c = $("challenge"),
      g = c.getContext("2d", { alpha: false }),
      scoreProgress = $("scoreProgress"),
      timeProgress = $("timeProgress"),
      scoreMeter = scoreProgress.parentElement,
      timeMeter = timeProgress.parentElement;
    let items = [],
      trail = [],
      bursts = [],
      pendingSpawns = [],
      score = 0,
      time = SECONDS,
      spawnIn = 0.45,
      down = null,
      finished = false,
      prev = performance.now(),
      cursor = { x: cw / 2, y: ch - 95 },
      cursorVisible = false,
      shakeUntil = 0,
      waveIndex = 0;
    const sceneCanvas = document.createElement("canvas"),
      sceneCtx = sceneCanvas.getContext("2d", { alpha: false });
    function containImage(target, image, cx, bottomY, maxW, maxH) {
      if (!image?.naturalWidth) return;
      const scale = Math.min(
        maxW / image.naturalWidth,
        maxH / image.naturalHeight,
      ),
        w = image.naturalWidth * scale,
        h = image.naturalHeight * scale;
      target.drawImage(image, cx - w / 2, bottomY - h, w, h);
    }
    function paintScenery() {
      sceneCanvas.width = Math.max(1, Math.round(cw * dpr));
      sceneCanvas.height = Math.max(1, Math.round(ch * dpr));
      sceneCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = sceneCtx.createLinearGradient(0, 0, 0, ch);
      bg.addColorStop(0, "#e7e4d3");
      bg.addColorStop(0.66, "#eee5cf");
      bg.addColorStop(1, "#c7a77e");
      sceneCtx.fillStyle = bg;
      sceneCtx.fillRect(0, 0, cw, ch);
      sceneCtx.save();
      sceneCtx.globalAlpha = 0.22;
      sceneCtx.filter = "blur(1px)";
      const [building, tree, bush, ground, cloud] = sceneImages,
        groundTop = ch * 0.82;
      containImage(sceneCtx, cloud, cw * 0.22, ch * 0.59, cw * 0.19, ch * 0.09);
      containImage(sceneCtx, cloud, cw * 0.78, ch * 0.55, cw * 0.22, ch * 0.1);
      containImage(
        sceneCtx,
        building,
        cw * 0.32,
        groundTop,
        cw * 0.58,
        ch * 0.32,
      );
      containImage(sceneCtx, tree, cw * 0.67, groundTop, cw * 0.18, ch * 0.28);
      containImage(sceneCtx, bush, cw * 0.84, groundTop, cw * 0.2, ch * 0.16);
      if (ground?.naturalWidth) {
        const h = Math.min(
          ch * 0.18,
          ground.naturalHeight * (cw / ground.naturalWidth),
        ),
          w = (h * ground.naturalWidth) / ground.naturalHeight;
        for (let x = 0; x < cw; x += w)
          sceneCtx.drawImage(ground, x, groundTop, Math.min(w, cw - x), h);
      }
      sceneCtx.restore();
      sceneCtx.filter = "none";
    }
    function resizeChallenge() {
      const rect = c.getBoundingClientRect(),
        oldW = cw,
        oldH = ch;
      cw = Math.max(1, rect.width);
      ch = Math.max(1, rect.height);
      const sx = cw / oldW,
        sy = ch / oldH;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      items.forEach((it) => {
        it.x *= sx;
        it.y *= sy;
        it.vx *= sx;
        it.vy *= sy;
        it.w *= sx;
        it.h *= sy;
        it.r *= Math.min(sx, sy);
      });
      bursts.forEach((b) => {
        b.x *= sx;
        b.y *= sy;
      });
      trail.forEach((p) => {
        p.x *= sx;
        p.y *= sy;
      });
      cursor.x *= sx;
      cursor.y *= sy;
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      paintScenery();
    }
    resizeChallenge();
    window.addEventListener("resize", resizeChallenge);
    function updateHud() {
      const pct = Math.max(0, Math.min(100, (score / TARGET) * 100)),
        remaining = Math.max(0, (time / SECONDS) * 100);
      $("score").textContent = score;
      $("timer").textContent = Math.max(0, Math.ceil(time));
      scoreProgress.style.width = pct + "%";
      timeProgress.style.width = remaining + "%";
      scoreMeter.setAttribute("aria-valuenow", String(Math.max(0, score)));
      timeMeter.setAttribute(
        "aria-valuenow",
        String(Math.ceil(Math.max(0, time))),
      );
    }
    function sliceSegment(a, b) {
      let hitCount = 0;
      for (const it of items) {
        if (it.dead || !hits(a, b, it)) continue;
        it.dead = true;
        hitCount++;
        score += it.bad ? -25 : 50;
        bursts.push({
          x: it.x,
          y: it.y,
          t: 0,
          bad: it.bad,
          text: it.bad ? "−25" : "+50",
          parts: it.bad
            ? []
            : Array.from({ length: 8 }, (_, i) => ({
              a: (i * Math.PI) / 4,
              v: 65 + Math.random() * 125,
            })),
        });
        if (it.bad) {
          shakeUntil = performance.now() + 180;
          sfx("bad");
        } else sfx("slice");
      }
      if (hitCount) updateHud();
      if (!trail.length) trail.push({ x: a.x, y: a.y, life: 0.2 });
      trail.push({ x: b.x, y: b.y, life: 0.2 });
      if (trail.length > 24) trail.splice(0, trail.length - 24);
    }
    function launchBean(spec) {
      const width = 44 + Math.random() * 8,
        height = (width * spec.image.naturalHeight) / spec.image.naturalWidth,
        gravity = Math.max(560, ch * 2.15),
        startY = ch + height * 0.55,
        peakY = ch * (1 - spec.peakHeight),
        vy = -Math.sqrt(2 * gravity * (startY - peakY));
      items.push({
        image: spec.image,
        bad: spec.bad,
        x: spec.x,
        y: startY,
        vx: (spec.x - cw / 2) * 0.12 + (Math.random() - 0.5) * 95,
        vy,
        gravity,
        w: width,
        h: height,
        r: Math.max(width, height) * 0.43,
        dead: false,
        angle: (Math.random() - 0.5) * 0.7,
        rotation: (Math.random() - 0.5) * 2.2,
      });
    }
    function launchWave() {
      const count = 1 + Math.floor(Math.random() * 4),
        peakHeights = [0.65, 0.72, 0.78];
      let delay = 0;
      for (let i = 0; i < count; i++) {
        const bad = Math.random() < 0.25;
        pendingSpawns.push({
          delay,
          x: cw * (0.18 + Math.random() * 0.64),
          peakHeight: Math.max(
            0.63,
            Math.min(
              0.8,
              peakHeights[(waveIndex + i) % peakHeights.length] +
              (Math.random() - 0.5) * 0.04,
            ),
          ),
          bad,
          image: bad ? burntBean : goodBean,
        });
        delay += 0.15 + Math.random() * 0.15;
      }
      waveIndex++;
    }
    function resizePoint(e) {
      const r = c.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) * cw) / r.width,
        y: ((e.clientY - r.top) * ch) / r.height,
      };
    }
    const hits = (a, b, it) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = dx * dx + dy * dy || 1,
        u = Math.max(
          0,
          Math.min(1, ((it.x - a.x) * dx + (it.y - a.y) * dy) / len),
        );
      return Math.hypot(a.x + u * dx - it.x, a.y + u * dy - it.y) < it.r;
    };
    c.onpointerdown = (e) => {
      e.preventDefault();
      cursorVisible = false;
      c.setPointerCapture(e.pointerId);
      down = cursor = resizePoint(e);
      trail = [{ x: down.x, y: down.y, life: 0.2 }];
      sliceSegment(down, down);
    };
    c.onpointermove = (e) => {
      if (!down || finished) return;
      const p = resizePoint(e);
      sliceSegment(down, p);
      down = cursor = p;
    };
    c.onpointerup = c.onpointercancel = () => (down = null);
    c.focus();
    activeChallengeControl = {
      step(dx, dy, cut, dt) {
        cursorVisible = true;
        const from = { ...cursor };
        cursor.x = Math.max(12, Math.min(cw - 12, cursor.x + dx * 360 * dt));
        cursor.y = Math.max(12, Math.min(ch - 12, cursor.y + dy * 360 * dt));
        if (cut) sliceSegment(from, cursor);
      },
      key(key) {
        cursorVisible = true;
        const from = { ...cursor },
          step = 34;
        if (key === "ArrowLeft") cursor.x = Math.max(12, cursor.x - step);
        if (key === "ArrowRight") cursor.x = Math.min(cw - 12, cursor.x + step);
        if (key === "ArrowUp") cursor.y = Math.max(12, cursor.y - step);
        if (key === "ArrowDown") cursor.y = Math.min(ch - 12, cursor.y + step);
        if (key === "Enter" || key === " ") sliceSegment(from, cursor);
      },
    };
    $("challengeBack").onclick = () => cancelChallenge();
    cancelChallenge = () => {
      if (finished) return;
      finished = true;
      pendingSpawns = [];
      window.removeEventListener("resize", resizeChallenge);
      cancelChallenge = null;
      activeChallengeControl = null;
      close();
      announce("Back to the street.");
    };
    function finish(win) {
      if (finished) return;
      finished = true;
      pendingSpawns = [];
      window.removeEventListener("resize", resizeChallenge);
      cancelChallenge = null;
      activeChallengeControl = null;
      const percent = Math.max(
        0,
        Math.min(100, Math.floor((score / TARGET) * 100)),
      );
      if (win) {
        const createdAt = new Date(),
          expiresAt = new Date(createdAt.getTime() + 30 * 864e5),
          coupon = {
            id: "ticket-" + createdAt.getTime(),
            code: makeTicketCode(),
            merchant: activeOffer.merchant,
            description: activeOffer.description,
            baseDiscount: activeOffer.baseDiscount,
            tierBonus: activeOffer.tierBonus,
            coinTier: activeOffer.coinTier,
            discount: activeOffer.discount,
            offer: activeOffer.discount + "% off " + activeOffer.description,
            createdAt: createdAt.toISOString(),
            expiresAt: expiresAt.toISOString(),
            expires: expiresAt.toLocaleDateString(),
            used: false,
            claimed: false,
          },
          sourceRect = c.getBoundingClientRect();
        state.coupons.push(coupon);
        save();
        hud();
        close();
        showTicketNotice(coupon.discount, coupon.merchant, sourceRect);
        sfx("win");
        return;
      }
      open(
        '<div class="challenge-result"><h2>FAIL</h2><p>Score: ' +
        score +
        " / " +
        TARGET +
        " <br> " +
        percent +
        '% complete</p><div class="actions"><button class="primary" id="retry">Try again</button><button class="primary2" id="backToStreet">Back to street</button></div></div>',
      );
      $("retry").onclick = startChallenge;
      $("backToStreet").onclick = close;
      sfx("fail");
    }
    function frame(now) {
      if (finished) return;
      const dt = Math.min(0.035, (now - prev) / 1000);
      prev = now;
      time -= dt;
      spawnIn -= dt;
      if (spawnIn <= 0) {
        launchWave();
        spawnIn = 1.2 + Math.random() * 0.6;
      }
      for (const pending of pendingSpawns) pending.delay -= dt;
      while (pendingSpawns.length && pendingSpawns[0].delay <= 0)
        launchBean(pendingSpawns.shift());
      for (const it of items) {
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.vy += it.gravity * dt;
        it.angle += it.rotation * dt;
      }
      items = items.filter((it) => !it.dead && it.y < ch + it.h);
      bursts.forEach((b) => (b.t += dt));
      bursts = bursts.filter((b) => b.t < 0.55);
      trail.forEach((p) => (p.life -= dt));
      trail = trail.filter((p) => p.life > 0);
      g.clearRect(0, 0, cw, ch);
      g.save();
      if (now < shakeUntil)
        g.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5);
      g.drawImage(sceneCanvas, 0, 0, cw, ch);
      for (const it of items) {
        g.save();
        g.translate(it.x, it.y);
        g.rotate(it.angle);
        g.drawImage(it.image, -it.w / 2, -it.h / 2, it.w, it.h);
        g.restore();
      }
      for (const b of bursts) {
        const q = b.t / 0.55;
        g.save();
        g.globalAlpha = 1 - q;
        g.fillStyle = b.bad ? "#b84c3b" : "#bd8450";
        if (b.parts.length)
          for (const p of b.parts) {
            const d = p.v * q;
            g.beginPath();
            g.ellipse(
              b.x + Math.cos(p.a) * d,
              b.y + Math.sin(p.a) * d + q * q * 14,
              4 * (1 - q * 0.5),
              2.5,
              p.a,
              0,
              Math.PI * 2,
            );
            g.fill();
          }
        g.font = "900 17px system-ui";
        g.textAlign = "center";
        g.fillText(b.text, b.x, b.y - 24 - q * 36);
        g.restore();
      }
      if (trail.length > 1) {
        let alpha = 1;
        for (const point of trail) alpha = Math.min(alpha, point.life / 0.2);
        g.save();
        g.globalAlpha = Math.max(0.12, alpha);
        g.strokeStyle = "#ffd260";
        g.lineWidth = 7;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(trail[0].x, trail[0].y);
        for (let i = 1; i < trail.length - 1; i++) {
          const mx = (trail[i].x + trail[i + 1].x) / 2,
            my = (trail[i].y + trail[i + 1].y) / 2;
          g.quadraticCurveTo(trail[i].x, trail[i].y, mx, my);
        }
        const end = trail[trail.length - 1];
        g.lineTo(end.x, end.y);
        g.stroke();
        g.globalAlpha *= 0.48;
        g.strokeStyle = "#fff4bf";
        g.lineWidth = 2.5;
        g.stroke();
        g.restore();
      }
      if (cursorVisible) {
        g.save();
        g.strokeStyle = "#fff9e8";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(cursor.x, cursor.y, 13 + Math.sin(now / 90) * 2, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      g.restore();
      updateHud();
      if (score >= TARGET) return finish(true);
      if (time <= 0) return finish(false);
      requestAnimationFrame(frame);
    }
    updateHud();
    requestAnimationFrame(frame);
  }

  function syncPauseButton() {
    const b = $("pauseBtn");
    if (!b) return;
    const play = paused;
    b.setAttribute("aria-label", play ? "Continue game" : "Pause game");
    b.title = play ? "Continue game" : "Pause game";
    b.querySelector("span").textContent = play ? "Play" : "Pause";
    b.querySelector("path").setAttribute(
      "d",
      play ? "M8 5v14l11-7z" : "M7 5h4v14H7zM15 5h4v14h-4z",
    );
    $("gameUI").classList.toggle("paused", play);
  }
  function pauseGame() {
    if ($("gameUI").hidden || overlay.classList.contains("open") || ended)
      return;
    if (!paused) {
      paused = true;
      pausedAt = performance.now();
    } else {
      visualOffset += performance.now() - pausedAt;
      paused = false;
    }
    syncPauseButton();
  }
  function backToStart() {
    paused = false;
    $("gameUI").classList.remove("paused");
    syncPauseButton();
    if (cancelChallenge) {
      cancelChallenge();
      return;
    }
    if (overlay.classList.contains("open")) close();
    if (musicOn) toggleMusic();
    held.jump = false;
    if (ended) {
  player.x = startX();

      player.y = ROAD_Y;
      player.vy = 0;
    }
    ended = false;
    $("gameUI").hidden = true;
    $("welcome").hidden = false;
    setStatusBarColor("#efe7d2");
    $("startGame").focus();
  }
  $("pauseBtn").onclick = pauseGame;
  syncPauseButton();
  function jump() {
    if (
      paused ||
      $("gameUI").hidden ||
      overlay.classList.contains("open") ||
      nowCountingIn()
    )
      return;
    const now = performance.now(),
      gravity = 1250;
    if (player.y >= ROAD_Y - 1) {
      player.jumpStage = 1;
      player.y = ROAD_Y - 1;
      const apex = Math.min(210, ROAD_Y - 82);
      player.vy = -Math.sqrt(2 * gravity * apex);
      player.jumpChainUntil = now + 540;
      sfx("jump");
    } else if (
      player.vy < 0 &&
      now < player.jumpChainUntil &&
      player.jumpStage < 3
    ) {
      player.jumpStage++;
      const maxApex = Math.min(player.jumpStage === 2 ? 270 : 315, ROAD_Y - 82),
        currentApex = ROAD_Y - player.y,
        remaining = Math.max(10, maxApex - currentApex);
      player.vy = -Math.sqrt(2 * gravity * remaining);
      player.jumpChainUntil = now + 460;
      sfx("jump");
      announce(player.jumpStage === 2 ? "Double jump!" : "Triple jump!");
    }
  }
  document.addEventListener("keydown", (e) => {
    const button = e.target.closest && e.target.closest("button");
    if (
      overlay.classList.contains("open") &&
      activeChallengeControl &&
      !button &&
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Enter",
        " ",
      ].includes(e.key)
    ) {
      e.preventDefault();
      activeChallengeControl.key(e.key);
      return;
    }
    if (e.key === "Escape" && overlay.classList.contains("open")) {
      e.preventDefault();
      if (closeTicketDetails()) return;
      if (cancelChallenge) cancelChallenge();
      else close();
      return;
    }
    if (overlay.classList.contains("open") || nowCountingIn()) return;
    if ($("gameUI").hidden) {
      if (e.key === "Enter" && !button) {
        e.preventDefault();
        $("startGame").click();
      }
      return;
    }
    if (button && (e.key === "Enter" || e.key === " ")) return;
    if (e.key === " ") {
      e.preventDefault();
      if (!e.repeat) pauseGame();
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!e.repeat) jump();
      return;
    }
    if (e.key === "Enter" && !e.repeat) {
      e.preventDefault();
      interact();
    }
  });
  $("jumpBtn").addEventListener("click", jump);
  world.addEventListener("click", (e) => {
    if (paused || overlay.classList.contains("open") || nowCountingIn()) return;
    const r = world.getBoundingClientRect(),
      sx = ((e.clientX - r.left) * W) / r.width + cam,
      sy = ((e.clientY - r.top) * H) / r.height,
      i = shops.findIndex((s) => {
        const top = FLOOR - s.h;
        return (
          sx >= s.x && sx <= s.x + s.w && sy >= top - 18 && sy <= FLOOR + 40
        );
      });
    const ti = tickets.findIndex(
      (t, k) =>
        !state.collectedTickets.includes(k) &&
        Math.abs(sx - t.x) < 30 &&
        Math.abs(sy - t.y) < 28,
    );
    if (ti >= 0) {
      state.collectedTickets.push(ti);
      save();
      hud();
      showOffer();
      return;
    }
    if (i >= 0) interact(i);
  });
  world.addEventListener("pointerdown", (e) => {
    if (
      e.pointerType !== "touch" ||
      paused ||
      overlay.classList.contains("open") ||
      nowCountingIn()
    )
      return;
    const r = world.getBoundingClientRect(),
      sx = ((e.clientX - r.left) * W) / r.width + cam,
      sy = ((e.clientY - r.top) * H) / r.height,
      nearTicket = tickets.some(
        (t, k) =>
          !state.collectedTickets.includes(k) &&
          Math.abs(sx - t.x) < 34 &&
          Math.abs(sy - t.y) < 32,
      ),
      nearShop = shops.some(
        (sh) =>
          sx >= sh.x &&
          sx <= sh.x + sh.w &&
          sy >= FLOOR - sh.h - 18 &&
          sy <= FLOOR + 40,
      );
    if (!nearTicket && !nearShop) jump();
  });
  function nowCountingIn() {
    return !$("gameUI").hidden && performance.now() < startAt;
  }
  const daShopArt = window.DEALHUNTER_ART.shops;
  const daClayArt = window.DEALHUNTER_ART.clay;
  const characterCount = 3;
  function characterSvgUrl(index = state.characterIndex) {
    const name = DEALHUNTER_ASSETS.catalog.characters[
      (index + characterCount) % characterCount
    ]
      .split("/")
      .pop();
    return new URL("./assets/03_characters/svg/" + name + ".svg", location.href)
      .href;
  }
  function profileCharacterSvgUrl(index = state.characterIndex) {
    return characterSvgUrl(index);
  }
  function drawHudPortrait() {
    const portrait = $("avatarPortrait");
    if (portrait) portrait.src = characterSvgUrl();
  }
  function coinTier() {
    const n = state.coinBank;
    return n >= 15000
      ? { name: "VIP", bonus: 10 }
      : n > 5000
        ? { name: "Premium", bonus: 5 }
        : { name: "Basic", bonus: 0 };
  }
  function buildShopOffer(shopIndex, runIndex = state.runCount) {
    const config = shopOfferConfig[shopIndex] || shopOfferConfig[CAFE],
      baseDiscount =
        offerDiscounts[
        ((runIndex % offerDiscounts.length) + offerDiscounts.length) %
        offerDiscounts.length
        ],
      tier = coinTier();
    return {
      ...config,
      merchant: config.merchant || shops[shopIndex]?.name || "Local shop",
      baseDiscount,
      tierBonus: tier.bonus,
      discount: baseDiscount + tier.bonus,
      coinTier: tier.name,
      shopIndex,
    };
  }
 function drawWelcomeCharacter() {
  characterCards.forEach((card) => {
    const image = card.querySelector('.character-art');
    if (image) image.src = characterSvgUrl(Number(card.dataset.characterIndex));
  });
}

  function setCharacter(index) {
    state.characterIndex = (index + characterCount) % characterCount;
    save();
    updateAvatarButtons();
    updateCharacterPreview();
    if (!$("gameUI").hidden) {
      hud();
      draw(performance.now());
    }
  }
  const welcome = $("welcome");
  $("chooseAvatar")?.remove();
  const carousel = document.createElement("section");
  carousel.className = "welcome-carousel";
  carousel.id = "characterCarousel";
  carousel.setAttribute("aria-label", "Character selection");
  carousel.innerHTML =
    '<div class="character-track" id="characterTrack"></div>';
  $("characterTitle").closest(".onboarding-headings").after(carousel);
  const characterCards = [];
  for (let i = 0; i < characterCount; i++) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "character-card";
    card.dataset.characterIndex = String(i);
    card.setAttribute("aria-label", "Select character " + (i + 1));
    card.addEventListener("click", () => setCharacter(i));
    const image = document.createElement("img");
    image.className = "character-art";
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    image.src = characterSvgUrl(i);
    card.append(image);
    $("characterTrack").append(card);
    characterCards.push(card);
  }
  function characterCardAtPoint(x, y) {
    const target = document.elementFromPoint(x, y);
    let card =
      target instanceof Element ? target.closest(".character-card") : null;
    if (card) return card;
    return (
      characterCards.find((item) => {
        const r = item.querySelector(".character-art").getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      }) || null
    );
  }
  function updateCharacterPreview() {
    const track = $("characterTrack"),
      order = [
        (state.characterIndex + 2) % 3,
        state.characterIndex,
        (state.characterIndex + 1) % 3,
      ];
    order.forEach((index, slot) => {
      const card = characterCards[index];
      card.classList.toggle("is-left", slot === 0);
      card.classList.toggle("is-center", slot === 1);
      card.classList.toggle("is-right", slot === 2);
      card.setAttribute("aria-pressed", String(slot === 1));
    });
    drawWelcomeCharacter();
  }
  function moveCharacter(delta) {
    setCharacter(state.characterIndex + delta);
  }
  let swipeStart = null;
  carousel.addEventListener("pointerdown", (e) => {
    swipeStart = e.clientX;
  });
  carousel.addEventListener("pointerup", (e) => {
    if (swipeStart === null) return;
    const dx = e.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(dx) > 35) moveCharacter(dx < 0 ? 1 : -1);
  });
  carousel.addEventListener("pointercancel", () => {
    swipeStart = null;
  });
  document.addEventListener("keydown", (e) => {
    if (welcome.hidden || overlay.classList.contains("open")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      moveCharacter(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  function openHelp() {
    openProfile();
  }
  function profileButton(
    aria,
    active,
    click,
    label = "",
    kind = "character",
    imageSrc = "",
  ) {
    const b = document.createElement("button");
    b.type = "button";
    b.className =
      "profile-pick profile-pick-" + kind + (active ? " is-selected" : "");
    b.setAttribute("aria-label", aria);
    const slot = document.createElement("span");
    slot.className = "profile-pick-slot profile-pick-slot-" + kind;
    const img = document.createElement("img");
    img.className = "profile-pick-image";
    img.src = imageSrc;
    img.alt = "";
    img.draggable = false;
    img.setAttribute("aria-hidden", "true");
    slot.append(img);
    b.append(slot);
    if (label) {
      const t = document.createElement("span");
      t.className = "profile-pick-label";
      t.textContent = label;
      b.append(t);
    }
    b.onclick = click;
    return b;
  }
  function refreshProfileSelection() {
    const root = $("profileContent");
    if (!root) return;
    root
      .querySelectorAll("[data-character]")
      .forEach((b) =>
        b.classList.toggle(
          "is-selected",
          Number(b.dataset.character) === state.characterIndex,
        ),
      );
    root
      .querySelectorAll("[data-coin]")
      .forEach((b) =>
        b.classList.toggle(
          "is-selected",
          Number(b.dataset.coin) === state.coinStyle,
        ),
      );
    root
      .querySelectorAll("[data-coupon]")
      .forEach((b) =>
        b.classList.toggle(
          "is-selected",
          Number(b.dataset.coupon) === state.couponStyle,
        ),
      );
  }
  function openProfile() {
    open(
      `<div id="profileView" class="profile-page"><div class="profile-head"><div class="profile-portrait"><img id="profileHero" alt="" aria-hidden="true"></div><div class="profile-title"><h2>Profile</h2><p class="profile-level-line">Level <b id="profileLevel">1</b><button type="button" class="profile-help-toggle" id="profileRulesToggle" aria-label="Level and reward rules" aria-expanded="false">?</button></p><p class="profile-tier" id="profileTier"></p></div></div><div id="profileRulesOverlay" class="profile-rules-overlay modal-backdrop" hidden><section class="profile-rules" id="profileRules" role="dialog" aria-modal="true" aria-labelledby="profileRulesTitle"><button type="button" class="profile-rules-close" id="profileRulesClose" aria-label="Close rules">×</button><h3 id="profileRulesTitle">How it works</h3><p><b>Level:</b> every 500 run points adds one level.</p><p><b>Coins:</b> each coin gives 100 run points and adds one coin to your balance.</p><p><b>Coin tiers:</b> Basic up to 5,000; Premium 5,001–15,000; VIP above 15,000. Higher tiers add a bonus to won offers.</p><p><b>Coupons:</b> a coupon is saved only after you win its challenge.</p><p><b>Street:</b> run automatically, jump over creatures, and collect coins or tickets to open an offer.</p><p><b>Controls:</b> ←/→ choose a character, Enter starts or interacts, ↑ jumps, Space pauses. On phones, swipe to choose and tap to jump or collect.</p></section></div><div id="profileContent" class="profile-content"><section class="profile-section"><h3>Character</h3><div class="profile-note">Choose your street runner character.</div><div id="profileCharacters" class="profile-picks"></div></section><section class="profile-section"><h3>Coins</h3><div class="profile-note">Choose the coin design used in the street.</div><div id="profileCoinsPicks" class="profile-picks"></div></section><section class="profile-section"><h3>Coupons</h3><div class="profile-note">Choose the coupon design used for offers and rewards.</div><div id="profileCouponPicks" class="profile-picks"></div></section></div></div>`,
    );
    const dialog = overlay.querySelector(".dialog");
    dialog.classList.add("profile-dialog");
    const hero = $("profileHero");
    hero.src = profileCharacterSvgUrl();
    $("profileLevel").textContent = Math.floor(state.collected.length / 5) + 1;
    $("profileTier").textContent =
      coinTier().name + " reward tier · " + coinTier().bonus + "% tier bonus";
    const chars = $("profileCharacters"),
      characterNames = ["Maya", "Leo", "Baggy"];
    for (let i = 0; i < characterCount; i++) {
      const name = characterNames[i],
        b = profileButton(
          "Select " + name,
          i === state.characterIndex,
          () => {
            setCharacter(i);
            hero.src = profileCharacterSvgUrl(i);
            refreshProfileSelection();
          },
          name,
          "character",
          profileCharacterSvgUrl(i),
        );
      b.dataset.character = String(i);
      chars.append(b);
    }
    const coins = $("profileCoinsPicks");
    [
      ["Classic gold", 0],
      ["Mint clay", 1],
      ["Star coin", 2],
    ].forEach(([name, type]) => {
      const b = profileButton(
        name + " coin",
        state.coinStyle === type,
        () => {
          state.coinStyle = type;
          save();
          refreshProfileSelection();
          draw(performance.now());
        },
        name,
        "coin",
        coinPngUrl(type),
      );
      b.dataset.coin = String(type);
      coins.append(b);
    });
    const coupons = $("profileCouponPicks");
    [
      ["Ticket", 0],
      ["Hang tag", 1],
      ["Burst sticker", 2],
    ].forEach(([name, type]) => {
      const b = profileButton(
        name + " coupon",
        state.couponStyle === type,
        () => {
          state.couponStyle = type;
          save();
          refreshProfileSelection();
          draw(performance.now());
        },
        name,
        "coupon",
        couponPngUrl(type),
      );
      b.dataset.coupon = String(type);
      coupons.append(b);
    });
    const rulesOverlay = $("profileRulesOverlay"),
      rulesToggle = $("profileRulesToggle"),
      closeRules = () => {
        rulesOverlay.hidden = true;
        rulesToggle.setAttribute("aria-expanded", "false");
        rulesToggle.focus();
      };
    rulesToggle.onclick = () => {
      rulesOverlay.hidden = false;
      rulesToggle.setAttribute("aria-expanded", "true");
      $("profileRulesClose").focus();
    };
    $("profileRulesClose").onclick = closeRules;
    rulesOverlay.onclick = (e) => {
      if (e.target === rulesOverlay) closeRules();
    };
    $("avatarBtn").onclick = () => openProfile();
    refreshProfileSelection();
  }
  updateCharacterPreview();
  drawHudPortrait();
  $("avatarBtn").onclick = () => openProfile();
  window.DEALHUNTER_ASSETS.ready.then(() => {
    updateCharacterPreview();
    drawHudPortrait();
    if (!$("gameUI").hidden) draw(performance.now());
  });
  function shopDraw(s, i, now) {
    daShopArt.draw(ctx, i, s.x, FLOOR, s.w, s.h);
  }
  function drawCloud(cx, cy, variant = 0, alpha = 1, scale = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    daShopArt.paintCloud(ctx, cx, cy, scale * 1.25);
    ctx.restore();
  }
  function drawCoin(x, y, r, now, phase = 0, value = 10) {
    ctx.save();
    if (value > 10) {
      ctx.shadowColor =
        value >= 50 ? "rgba(255,194,44,.9)" : "rgba(255,224,112,.75)";
      ctx.shadowBlur = r * 0.55;
    }
    daClayArt.drawCoin(
      ctx,
      x,
      y,
      r,
      value >= 50 ? 2 : state.coinStyle,
      phase,
      now,
    );
    ctx.restore();
  }
  function coinRadius(value) {
    return value >= 50 ? 23 : 19;
  }
  function drawPlayer(now) {
    ctx.save();
    if (now < hurtUntil && Math.floor(now / 95) % 2 === 0)
      ctx.globalAlpha = 0.38;
    const px = Math.max(32, Math.min(W - 32, player.x - cam));
    ctx.translate(px, player.y - 47);
    daClayArt.drawRunner(ctx, 0, 0, 0.62, state.characterIndex, now);
    ctx.restore();
  }

  function draw(now) {
    daClayArt.paintCoinHud(
      $("coins")
        .parentElement.querySelector(".clay-coin-icon")
        .getContext("2d"),
      now,
      state.coinStyle,
    );
    daClayArt.paintTicketHud(
      $("tickets")
        .parentElement.querySelector(".clay-ticket-icon")
        .getContext("2d"),
      now,
      activeOffer.discount,
      state.couponStyle,
    );
    ctx.save();
    ctx.setTransform(viewScale * viewDpr, 0, 0, viewScale * viewDpr, 0, 0);
cam = Math.max(0, Math.min(MAP - W, player.x - W * 0.5));


    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-cam, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR);
    sky.addColorStop(0, "#a8d7d2");
    sky.addColorStop(0.64, "#d7e5cd");
    sky.addColorStop(1, "#eed3a5");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, MAP, FLOOR);
    ctx.save();
    ctx.translate(cam * 0.84, 0);
    ctx.fillStyle = "rgba(113,169,147,.42)";
    ctx.beginPath();
    ctx.moveTo(-100, FLOOR - 30);
    {
      const heights = [78, 118, 64, 136, 92, 55];
      let k = 0;
      for (let bx = -100; bx < MAP + 250; bx += 420, k++) {
        ctx.quadraticCurveTo(
          bx + 145,
          FLOOR - heights[k % heights.length],
          bx + 420,
          FLOOR - (25 + (k % 3) * 7),
        );
      }
    }
    ctx.lineTo(MAP + 250, FLOOR);
    ctx.lineTo(-100, FLOOR);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(78,139,121,.26)";
    ctx.beginPath();
    ctx.moveTo(-100, FLOOR - 12);
    {
      const heights = [52, 88, 43, 70, 99, 48];
      let k = 0;
      for (let bx = -100; bx < MAP + 250; bx += 340, k++) {
        ctx.quadraticCurveTo(
          bx + 110,
          FLOOR - heights[k % heights.length],
          bx + 340,
          FLOOR - (11 + (k % 2) * 5),
        );
      }
    }
    ctx.lineTo(MAP + 250, FLOOR);
    ctx.lineTo(-100, FLOOR);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const road = ctx.createLinearGradient(0, FLOOR, 0, H);
    road.addColorStop(0, "#d5b17d");
    road.addColorStop(1, "#ae8058");
    ctx.fillStyle = road;
    ctx.fillRect(0, FLOOR, MAP, H - FLOOR);
    ctx.fillStyle = "#f0d7aa";
    ctx.fillRect(0, FLOOR - 8, MAP, 10);
    ctx.fillStyle = "#997455";
    ctx.fillRect(0, FLOOR + 7, MAP, 3);
    const laneOffset = player.x % 230,
      laneY = FLOOR + (H - FLOOR) * 0.58;
    ctx.fillStyle = "#fff4dc";
    for (let lane = cam - laneOffset; lane < cam + W + 230; lane += 230)
      ctx.fillRect(lane + 28, laneY, 96, Math.max(5, H * 0.011));
    for (let i = 0; i < 180; i++) {
      const px = (i * 137) % MAP,
        py = (i * 73) % FLOOR;
      ctx.fillStyle = i % 3 ? "#6a523015" : "#fff8e433";
      ctx.fillRect(px, py, 2 + (i % 3), 1);
    }
    ctx.save();
    ctx.translate(cam * 0.76, 0);
    [
      [45, 135, 0.014, 0, 0, 0.68],
      [180, 154, -0.011, 1.5, 1, 0.54],
      [330, 124, 0.018, 2.4, 2, 0.75],
      [490, 164, -0.012, 3.8, 0, 0.6],
      [640, 138, 0.015, 4.7, 1, 0.72],
      [790, 156, -0.016, 5.6, 2, 0.56],
    ].forEach(([offset, y, speed, phase, shape, scale]) => {
      const span = W + 340,
        x =
          cam * 0.24 + ((((offset + now * speed) % span) + span) % span) - 120,
        alpha =
          0.08 + 0.16 * Math.pow((Math.sin(now / 1800 + phase) + 1) / 2, 2);
      drawCloud(x, y + Math.sin(now / 1300 + phase) * 4, shape, alpha, scale);
    });
    ctx.restore();
    ctx.save();
    ctx.translate(cam * 0.82, 0);
    const birdX = cam * 0.18 + ((now * 0.075) % (W + 260)) - 130,
      birdY = 105 + Math.sin(now / 520) * 5;
    ctx.strokeStyle = "rgba(55,99,87,.66)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(birdX - 8, birdY);
    ctx.quadraticCurveTo(birdX - 4, birdY - 8, birdX, birdY);
    ctx.quadraticCurveTo(birdX + 5, birdY - 8, birdX + 9, birdY);
    ctx.stroke();
    ctx.restore();
    shops.forEach((shop, index) => shopDraw(shop, index, now));
    // The route begins directly in the street; no ornamental gate or EXIT sign.
    coinArcs.forEach((a) => {
      ctx.save();
      ctx.globalAlpha = 0.54;
      ctx.strokeStyle = "#fff0ad";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.setLineDash([2, 10]);
      ctx.beginPath();
      ctx.moveTo(a.start, ROAD_Y - 42);
      ctx.quadraticCurveTo(
        (a.start + a.end) / 2,
        ROAD_Y - (a.peak * 2 - 42),
        a.end,
        ROAD_Y - 42,
      );
      ctx.stroke();
      ctx.restore();
    });
    coins.forEach((c, i) => {
      if (state.collected.includes(i)) return;
      const radius = coinRadius(c.value);
      drawCoin(c.x, c.y, radius, now, i * 0.7, c.value);
    });
    tickets.forEach((t, i) => {
      if (state.collectedTickets.includes(i)) return;
      const bob = Math.sin(now / 280 + i * 1.7) * 3;
      daClayArt.drawCouponStyle(
        ctx,
        t.x,
        t.y + bob,
        0.43,
        state.couponStyle,
        activeOffer.discount,
        activeOffer.merchant,
        "OFF ANY COFFEE",
        now,
      );
    });
    coinFX = coinFX.filter((fx) => now - fx.start < 620);
    coinFX.forEach((fx) => {
      const p = Math.min(1, (now - fx.start) / 620),
        ease = 1 - Math.pow(1 - p, 3),
        chip = $("coins").getBoundingClientRect(),
        canvas = world.getBoundingClientRect(),
        tx =
          ((chip.left + chip.width / 2 - canvas.left) * W) / canvas.width + cam,
        ty = Math.max(
          24,
          Math.min(
            H - 24,
            ((chip.top + chip.height / 2 - canvas.top) * H) / canvas.height,
          ),
        ),
        x = fx.x + (tx - fx.x) * ease,
        y = fx.y + (ty - fx.y) * ease - Math.sin(p * Math.PI) * 62;
      drawCoin(x, y, 15 * (1 - p * 0.45), now, fx.index, fx.value);
      if (p < 0.42) {
        ctx.save();
        ctx.globalAlpha = 1 - p / 0.42;
        ctx.fillStyle =
          fx.value >= 50 ? "#ffe071" : fx.value > 10 ? "#d8fff0" : "#fff5c3";
        ctx.font = "900 .9375rem system-ui";
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(59,43,34,.78)";
        ctx.lineWidth = 2;
        ctx.strokeText("+" + fx.value, fx.x, fx.y - 30 - p * 25);
        ctx.fillText("+" + fx.value, fx.x, fx.y - 30 - p * 25);
        ctx.restore();
      }
    });
    // Tiny sidewalk critters give the player something visible to hop over.
    hazards.forEach((h) => {
      if (!purpleEnemyImage.complete || !purpleEnemyImage.naturalWidth) return;
      const hx = h.x + Math.sin(now / 310 + h.phase) * 5,
        cycle = (now / 750) * Math.PI * 2 + h.phase,
        mix = (Math.sin(cycle) + 1) / 2,
        scaleX = 1.12 + (0.92 - 1.12) * mix,
        scaleY = 0.86 + (1.12 - 0.86) * mix,
        size = 48;
      ctx.save();
      ctx.translate(hx, ROAD_Y);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(
        purpleEnemyImage,
        -size / 2,
        (-size * 107) / 120,
        size,
        size,
      );
      ctx.restore();
    });
    // Player is redrawn in screen space so the hero stays visible as the street scrolls.

    ctx.restore();
    if (!ended && $("gameUI") && !$("gameUI").hidden && startAt > now) {
      const n = Math.max(1, Math.ceil((startAt - now) / 1000));
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff4d9";
      ctx.strokeStyle = "#3b2b22";
      ctx.lineWidth = 4;
      ctx.font = "900 78px system-ui";
      ctx.strokeText(String(n), W / 2, H * 0.34);
      ctx.fillText(String(n), W / 2, H * 0.34);
      ctx.restore();
    }
    drawPlayer(now);
    ctx.restore();
  }
  let gamepadNavLatch = 0,
    activeChallengeControl = null;
  function readGamepad() {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const p = Array.from(pads || []).find((g) => g && g.connected);
    if (!p) return;
    const pressed = (i) => !!(p.buttons[i] && p.buttons[i].pressed),
      xNow = pressed(0),
      offerNow = pressed(2),
      circleNow = pressed(1),
      optionsNow = pressed(9) || pressed(16),
      backNow = circleNow || optionsNow;
    const dx = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0),
      dy = (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0),
      ax = Math.abs(p.axes[0] || 0) > 0.65 ? Math.sign(p.axes[0]) : 0,
      ay = Math.abs(p.axes[1] || 0) > 0.65 ? Math.sign(p.axes[1]) : 0,
      navX = dx || ax,
      navY = dy || ay,
      now = performance.now();
    if (activeChallengeControl) {
      activeChallengeControl.step(navX, navY, xNow || offerNow, 1 / 60);
      if (backNow && !gamepadPrev.back) cancelChallenge();
    } else if (overlay.classList.contains("open")) {
      if (now > gamepadNavLatch && (navX || navY)) {
        const buttons = [...overlay.querySelectorAll("button:not(:disabled)")];
        if (buttons.length) {
          let i = buttons.indexOf(overlay.querySelector("button:focus"));
          const forward = (navX || navY) > 0;
          if (i < 0) i = forward ? -1 : 0;
          i = (i + (forward ? 1 : buttons.length - 1)) % buttons.length;
          buttons[i].focus();
          gamepadNavLatch = now + 180;
        }
      }
      if (xNow && !gamepadPrev.jump) {
        const focused = overlay.querySelector("button:focus");
        (focused || overlay.querySelector("button:not(:disabled)"))?.click();
      }
      if (backNow && !gamepadPrev.back) {
        if (!closeTicketDetails()) {
          if (cancelChallenge) cancelChallenge();
          else close();
        }
      }
    } else if ($("gameUI").hidden) {
      if (xNow && !gamepadPrev.jump) $("startGame").click();
    } else {
      if (xNow && !gamepadPrev.jump) jump();
      if (offerNow && !gamepadPrev.offer) {
        const i = nearShop();
        if (i >= 0) interact(i);
      }
      if (backNow && !gamepadPrev.back) pauseGame();
    }
    gamepadPrev = {
      jump: xNow,
      offer: offerNow,
      back: backNow,
      options: optionsNow,
    };
  }
  function loop(now) {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    readGamepad();
    if (
      !$("gameUI").hidden &&
      !paused &&
      !overlay.classList.contains("open") &&
      !ended &&
      now >= startAt
    ) {
      if (player.y >= ROAD_Y - 1) {
        stepClock += dt;
        if (stepClock >= 0.34) {
          stepClock = 0;
          sfx("step");
        }
      } else stepClock = 0;
      player.x = Math.min(END_X, player.x + runSpeed * dt);
      const wasAir = player.y < ROAD_Y - 1;
      player.vy += 1250 * dt;
      player.y = Math.max(
        Math.max(66, H * 0.15),
        Math.min(ROAD_Y, player.y + player.vy * dt),
      );
      if (player.y <= Math.max(66, H * 0.15) && player.vy < 0) player.vy = 0;
      if (player.y >= ROAD_Y) {
        player.vy = 0;
        player.jumpStage = 0;
        player.jumpChainUntil = 0;
        if (wasAir) sfx("land");
      }
      coins.forEach((c, i) => {
        const radius = coinRadius(c.value);
        if (
          !state.collected.includes(i) &&
          Math.abs(c.x - player.x) < radius + 8 &&
          Math.abs(c.y - (player.y - 42)) < radius + 22
        ) {
          state.collected.push(i);
          state.coinBank += c.value;
          coinFX.push({
            x: c.x,
            y: c.y,
            start: performance.now(),
            index: i,
            value: c.value,
          });
          save();
          hud();
          announce("+100 points · +" + c.value + " coins");
          sfx("coin");
        }
      });
      tickets.forEach((t, i) => {
        if (
          !state.collectedTickets.includes(i) &&
          Math.abs(t.x - player.x) < 28 &&
          Math.abs(t.y - (player.y - 42)) < 40
        ) {
          state.collectedTickets.push(i);
          save();
          hud();
          sfx("coin");
          showOffer();
        }
      });
      if (
        now > hurtUntil &&
        player.y >= ROAD_Y - 2 &&
        hazards.some(
          (h) =>
            Math.abs(player.x - (h.x + Math.sin(now / 310 + h.phase) * 5)) < 24,
        )
      ) {
        player.lives = Math.max(0, player.lives - 1);
        hurtUntil = now + 1600;
        hud();
        announce("Hit! One heart lost.");
        sfx("bad");
        if (player.lives === 0) {
          showEnd("lives");
          draw(now);
          requestAnimationFrame(loop);
          return;
        }
      }
      if (player.x >= END_X) showEnd("street");
    }
    draw(paused ? pausedAt - visualOffset : now - visualOffset);
    requestAnimationFrame(loop);
  }
  hud();
  requestAnimationFrame(loop);
})();
