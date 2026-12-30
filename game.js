// Core game loop, tap-and-hold Spacebar vine swinging physics, and state management

(() => {
  const WORLD_H = 640;
  const GROUND_Y = 588;
  const CEILING_Y = 28;
  const MONKEY_RADIUS = 16;
  const SUBSTEP_DT = 1 / 120;
  const MAX_PARTICLES = 56;
  const MAX_RAGDOLLS = 3;
  const MAX_POPUPS = 6;

  const GRAVITY = 880;
  const BASE_SPEED_START = 172;
  const BASE_SPEED_MAX = 345;
  const TREE_WIDTH = 82;

  const STORAGE_BEST_KEY = "canopy_swing_best_v2";
  const STORAGE_HINTS_KEY = "canopy_swing_hints_v2";

  // DOM Elements
  const canvas = document.getElementById("game-canvas");
  const scoreDisplay = document.getElementById("score-display");
  const bestScoreHud = document.getElementById("best-score-hud");
  const currencyIconHud = document.getElementById("currency-icon-hud");
  const coinCountHud = document.getElementById("coin-count");
  const xpCountHud = document.getElementById("xp-count");
  const enemyIconHud = document.getElementById("enemy-icon-hud");
  const frogCountHud = document.getElementById("frog-count");
  const armorHud = document.getElementById("armor-hud");
  const armorPipsEl = document.getElementById("armor-pips");
  const prestigeHud = document.getElementById("prestige-hud");
  const prestigeHudText = document.getElementById("prestige-hud-text");
  const boostMeterWrap = document.getElementById("boost-meter-wrap");
  const boostBarFill = document.getElementById("boost-bar-fill");
  const flightBadge = document.getElementById("flight-badge");
  const powerupHud = document.getElementById("powerup-hud");
  const controlPill = document.getElementById("control-pill");
  const controlStateText = document.getElementById("control-state-text");
  const biomeToast = document.getElementById("biome-toast");
  const tutorialHintEl = document.getElementById("tutorial-hint");
  const tutorialHintIcon = document.getElementById("tutorial-hint-icon");
  const tutorialHintTitle = document.getElementById("tutorial-hint-title");
  const tutorialHintText = document.getElementById("tutorial-hint-text");
  const startBiomeTag = document.getElementById("start-biome-tag");
  const startModeTag = document.getElementById("start-mode-tag");
  const startPrestigeTag = document.getElementById("start-prestige-tag");
  const btnStartLabel = document.getElementById("btn-start-label");

  // Prestige Modal DOM Elements
  const prestigeOverlay = document.getElementById("prestige-overlay");
  const btnPrestigeStart = document.getElementById("btn-prestige-start");
  const btnHardReset = document.getElementById("btn-hard-reset");
  const btnPrestigeClose = document.getElementById("btn-prestige-close");
  const prestigeLevelVal = document.getElementById("prestige-level-val");
  const prestigeMultVal = document.getElementById("prestige-mult-val");
  const prestigeNextVal = document.getElementById("prestige-next-val");
  const prestigeReqStatus = document.getElementById("prestige-req-status");
  const btnPrestigeAction = document.getElementById("btn-prestige-action");
  const shopPrestigePill = document.getElementById("shop-prestige-pill");
  const statPrestigeMultEl = document.getElementById("stat-prestige-mult");

  // Game Modes Modal DOM Elements
  const modesOverlay = document.getElementById("modes-overlay");
  const btnModesStart = document.getElementById("btn-modes-start");
  const btnModesClose = document.getElementById("btn-modes-close");
  const btnHomePause = document.getElementById("btn-home-pause");
  const btnHomeGameover = document.getElementById("btn-home-gameover");
  const endlessModeReqEl = document.getElementById("endless-mode-req");
  const modeOptionBtns = typeof document.querySelectorAll === "function"
    ? Array.from(document.querySelectorAll(".mode-option"))
    : [];

  // Shop & Map Discovery DOM Elements
  const shopOverlay = document.getElementById("shop-overlay");
  const shopBiomeBadge = document.getElementById("shop-biome-badge");
  const shopTitleEl = document.getElementById("shop-title");
  const shopXpBalance = document.getElementById("shop-xp-balance");
  const shopCurrencyIcon = document.getElementById("shop-currency-icon");
  const shopCoinBalance = document.getElementById("shop-coin-balance");
  const shopItemsList = document.getElementById("shop-items-list");
  const statSpeedEl = document.getElementById("stat-speed");
  const statPowerEl = document.getElementById("stat-power");
  const statShieldsEl = document.getElementById("stat-shields");
  const btnShopHud = document.getElementById("btn-shop-hud");
  const btnShopStart = document.getElementById("btn-shop-start");
  const btnMapsStart = document.getElementById("btn-maps-start");
  const btnShopGameover = document.getElementById("btn-shop-gameover");
  const btnMapsGameover = document.getElementById("btn-maps-gameover");
  const btnShopClose = document.getElementById("btn-shop-close");
  const shopTabBtns = typeof document.querySelectorAll === "function"
    ? Array.from(document.querySelectorAll(".shop-tab"))
    : [];

  // Mobile Multi-Touch Controls
  const mobileControls = document.getElementById("mobile-controls");
  const touchSwingBtn = document.getElementById("touch-swing");
  const touchSwingIcon = document.getElementById("touch-swing-icon");
  const touchSwingLabel = document.getElementById("touch-swing-label");
  const touchSliceBtn = document.getElementById("touch-slice");
  const touchShootBtn = document.getElementById("touch-shoot");
  const touchBoostBtn = document.getElementById("touch-boost");
  const isTouchDevice =
    (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) ||
    "ontouchstart" in window ||
    (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);

  const startOverlay = document.getElementById("start-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");

  const btnStart = document.getElementById("btn-start");
  const btnRetry = document.getElementById("btn-retry");
  const btnPause = document.getElementById("btn-pause");
  const btnResume = document.getElementById("btn-resume");
  const btnRestartPause = document.getElementById("btn-restart-pause");
  const btnMute = document.getElementById("btn-mute");
  const muteIcon = document.getElementById("mute-icon");
  const pauseIcon = document.getElementById("pause-icon");

  const finalScoreEl = document.getElementById("final-score");
  const finalBestEl = document.getElementById("final-best");
  const finalXpEl = document.getElementById("final-xp");
  const finalCurrencyLabel = document.getElementById("final-currency-label");
  const finalCoinsEl = document.getElementById("final-coins");
  const newBestBanner = document.getElementById("new-best-banner");
  const medalBadge = document.getElementById("medal-badge");
  const medalEmoji = document.getElementById("medal-emoji");
  const medalName = document.getElementById("medal-name");

  const audio = new window.JungleAudio();
  const shop = new window.CanopyShop();
  const renderer = new window.JungleRenderer(canvas, WORLD_H, GROUND_Y);

  let nextId = 1;
  let bestScore = loadBestScore();
  bestScoreHud.textContent = String(bestScore);

  const state = {
    mode: "READY", // READY | PLAYING | PAUSED | DYING | GAMEOVER
    gameMode: "classic", // classic | swing | jetpack | endless
    shopOpen: false,
    modesOpen: false,
    prestigeOpen: false,
    prestigeConfirm: false,
    modeBeforeShop: null,
    time: 0,
    score: 0,
    treesPassed: 0,
    endlessBiomeIdx: 0,
    frogsBlasted: 0,
    bananasCollected: 0,
    coinsEarnedRun: 0,
    xpEarnedRun: 0,
    pointsSinceRegen: 0,
    treesSpawned: 0,
    isNewBest: false,
    biomeIndex: 0,
    biomeProgress: 0,
    targetBiomeProgress: 0,
    biomeTransition: {
      active: false,
      timer: 0,
      duration: 1.0,
      swapped: false,
      nextIdx: 0,
      nextMap: null,
    },

    cameraX: 0,
    shakeTime: 0,
    flashAlpha: 0,
    deathTimer: 0,
    trailTimer: 0,

    inputHeld: false,
    waitingForRelease: false,
    shootHeld: false,
    boostHeld: false,
    shootCooldown: 0,
    shootHudFlash: 0,
    slashCooldown: 0,
    slashHudFlash: 0,
    flightMode: false,

    flightTransition: {
      active: false,
      kind: "enter", // "enter" (2s into flight) | "exit" (1s back to swing)
      timer: 0,
      duration: 2.0,
    },

    loadout: {
      map: shop.getEquippedMap(),
      skin: shop.getEquippedSkin(),
      gun: shop.getEquippedGun(),
      armor: shop.getEquippedArmor(),
      stats: shop.getCombinedStats(),
    },

    aim: {
      hasPointer: false,
      screenX: 480,
      screenY: 300,
    },

    boost: {
      charge: 50, // 0..100 (Slow-Mo Bullet-Time meter!)
      active: false,
      minBurstTimer: 0,
      ringTimer: 0,
      timeScale: 1.0,
    },

    monkey: {
      x: 180,
      y: 295,
      vx: BASE_SPEED_START,
      vy: 0,
      angle: 0,
      aimAngle: 0,
      gunRecoil: 0,
      muzzleFlash: 0,
      slashTimer: 0,
      invulnTimer: 0,
      armorShields: 0,
      trail: [],
    },

    vine: {
      active: false,
      anchor: null,
      length: 180,
      targetLength: 180,
      attachAnim: 0,
      holdDuration: 0,
    },

    previewAnchor: null,
    autoAimTarget: null,
    trees: [],
    anchors: [],
    bananas: [],
    totems: [],
    swampVines: [],
    frogs: [],
    ragdolls: [],
    bullets: [],
    venomOrbs: [],
    speedRings: [],
    particles: [],
    popups: [],

    powerups: {
      fullAuto: 0,
      autoAim: 0,
      invincible: 0,
      companion: 0,
    },

    companion: {
      active: false,
      x: 150,
      y: 250,
      angle: 0,
      aimAngle: 0,
      shootCooldown: 0,
      muzzleFlash: 0,
    },

    totemBanner: {
      timer: 0,
      duration: 1.5,
      title: "",
      subtitle: "",
    },
    hint: {
      timer: 0,
      key: null,
    },

    nextTreeX: 560,
    nextTotemTree: 65,
    lastGapY: 310,
  };

  function loadBestScore() {
    try {
      const val = parseInt(localStorage.getItem(STORAGE_BEST_KEY) || "0", 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(val) {
    try {
      localStorage.setItem(STORAGE_BEST_KEY, String(val));
    } catch {
      // ignore storage errors
    }
  }

  // --- Tutorial & Contextual Feature Hint System ---
  function loadHintProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_HINTS_KEY);
      if (!raw) return { runs: 0, seen: {} };
      const parsed = JSON.parse(raw);
      return {
        runs: Number.isFinite(parsed.runs) ? parsed.runs : 0,
        seen: parsed.seen && typeof parsed.seen === "object" ? parsed.seen : {},
      };
    } catch {
      return { runs: 0, seen: {} };
    }
  }

  const hintProgress = loadHintProgress();
  let hintProgressDirty = false;

  function flushHintProgress() {
    if (!hintProgressDirty) return;
    hintProgressDirty = false;
    try {
      localStorage.setItem(STORAGE_HINTS_KEY, JSON.stringify(hintProgress));
    } catch {
      // ignore storage errors
    }
  }

  function hideTutorialHint() {
    state.hint.timer = 0;
    state.hint.key = null;
    if (tutorialHintEl) tutorialHintEl.classList.add("hidden");
  }

  function showTutorialHint(key, icon, title, text, duration = 3.8, repeatInFirstRuns = false) {
    if (!tutorialHintEl) return;
    const isTutorialRun = hintProgress.runs <= 2;
    if (repeatInFirstRuns) {
      if (!isTutorialRun && hintProgress.seen[key]) return;
      if (state.hint.key === key && state.hint.timer > 0) return;
    } else if (hintProgress.seen[key]) {
      return;
    }

    if (!hintProgress.seen[key]) {
      hintProgress.seen[key] = true;
      hintProgressDirty = true;
    }
    state.hint.key = key;
    state.hint.timer = duration;
    if (tutorialHintIcon) tutorialHintIcon.textContent = icon;
    if (tutorialHintTitle) tutorialHintTitle.textContent = title;
    if (tutorialHintText) tutorialHintText.textContent = text;
    tutorialHintEl.classList.remove("hidden");
  }

  function applyBiomeTheme(map) {
    if (typeof document !== "undefined" && document.body && document.body.dataset) {
      document.body.dataset.biome = map.id;
    }
    if (currencyIconHud) currencyIconHud.textContent = map.currencyIcon;
    if (shopCurrencyIcon) shopCurrencyIcon.textContent = map.currencyIcon;
    if (finalCurrencyLabel) finalCurrencyLabel.textContent = `${map.currencyIcon} EARNED`;
    if (startBiomeTag) startBiomeTag.textContent = `${map.icon} ${map.name.toUpperCase()}`;
    if (shopBiomeBadge) shopBiomeBadge.textContent = `${map.icon} ${map.name.toUpperCase()}`;
    if (shopTitleEl) {
      const titles = {
        jungle: "Jungle Outpost",
        ice: "Frostbite Outpost",
        desert: "Sunscorch Bazaar",
        swamp: "Murkwater Post",
      };
      shopTitleEl.textContent = titles[map.id] || "Biome Store";
    }
    if (enemyIconHud) {
      const icons = { jungle: "🐸", ice: "⛄", desert: "🪲", swamp: "🪲" };
      enemyIconHud.textContent = icons[map.id] || "🐸";
    }
  }

  const GAME_MODE_META = {
    classic: { tag: "🎮 CLASSIC", playLabel: "🌴 Hold SPACE or Click to Play" },
    swing: { tag: "🌿 SWING ONLY", playLabel: "🌿 Hold SPACE or Click to Swing" },
    jetpack: { tag: "✈️ JETPACK ONLY", playLabel: "✈️ Hold SPACE or Click to Fly" },
    endless: { tag: "🌀 ENDLESS BIOMES", playLabel: "🌀 Hold SPACE or Click for Endless" },
  };

  function updateGameModeUI() {
    const endlessStatus = shop.canPlayEndless();
    if (state.gameMode === "endless" && !endlessStatus.ok) {
      state.gameMode = "classic";
    }
    const meta = GAME_MODE_META[state.gameMode] || GAME_MODE_META.classic;
    if (startModeTag) startModeTag.textContent = meta.tag;
    if (btnStartLabel) btnStartLabel.textContent = meta.playLabel;
    if (endlessModeReqEl) {
      if (endlessStatus.ok) {
        endlessModeReqEl.classList.add("hidden");
        endlessModeReqEl.textContent = "";
      } else {
        endlessModeReqEl.classList.remove("hidden");
        endlessModeReqEl.textContent = `🔒 Requires all 4 maps (${endlessStatus.unlockedCount}/${endlessStatus.totalMaps}) & ${endlessStatus.xpRequired.toLocaleString()} XP (${endlessStatus.xp.toLocaleString()}/${endlessStatus.xpRequired.toLocaleString()})`;
      }
    }
    modeOptionBtns.forEach((btn) => {
      const gm = btn.dataset.gamemode;
      const isLocked = gm === "endless" && !endlessStatus.ok;
      const isSelected = !isLocked && gm === state.gameMode;
      btn.classList.toggle("active", isSelected);
      btn.classList.toggle("locked", isLocked);
      btn.disabled = isLocked;
      const badge = btn.querySelector(".mode-opt-badge");
      if (badge) {
        badge.textContent = isLocked ? "🔒 LOCKED" : isSelected ? "SELECTED" : "SELECT";
      }
    });
  }

  function refreshLoadout() {
    const prevMapId = state.loadout.map ? state.loadout.map.id : "jungle";
    const newMap =
      state.gameMode === "endless"
        ? window.MAP_CATALOG[state.endlessBiomeIdx % window.MAP_CATALOG.length]
        : shop.getEquippedMap();
    state.loadout = {
      map: newMap,
      skin: shop.getEquippedSkin(),
      gun: shop.getEquippedGun(),
      armor: shop.getEquippedArmor(),
      stats: shop.getCombinedStats(),
    };
    applyBiomeTheme(newMap);
    if (state.mode === "READY") {
      state.monkey.armorShields = state.loadout.stats.maxShields;
      if (prevMapId !== newMap.id) {
        // Refresh visible obstacles/entities cleanly when switching maps on Start Screen
        state.swampVines = [];
      }
    } else if (state.monkey.armorShields > state.loadout.stats.maxShields) {
      state.monkey.armorShields = state.loadout.stats.maxShields;
    }
    updateCoinAndArmorHud();
  }

  shop.onChange = () => {
    refreshLoadout();
    if (state.shopOpen) renderShopItems();
  };

  function updateCoinAndArmorHud() {
    const curr = shop.getCurrency();
    const xp = shop.getXP();
    const prestige = shop.getPrestige();
    const pMult = shop.getPrestigeMult();
    coinCountHud.textContent = String(curr);
    if (xpCountHud) xpCountHud.textContent = String(xp);
    if (shopCoinBalance) shopCoinBalance.textContent = String(curr);
    if (shopXpBalance) shopXpBalance.textContent = String(xp);

    if (prestigeHud) {
      prestigeHud.classList.toggle("hidden", prestige <= 0);
      if (prestigeHudText && prestige > 0) {
        prestigeHudText.textContent = `⭐ P${prestige} · ${pMult}x`;
      }
    }
    if (startPrestigeTag) {
      startPrestigeTag.classList.toggle("hidden", prestige <= 0);
      if (prestige > 0) startPrestigeTag.textContent = `⭐ PRESTIGE ${prestige} · ${pMult}x GEAR`;
    }
    if (btnPrestigeStart) {
      btnPrestigeStart.classList.toggle("ready-glow", shop.canPrestige().ok);
    }

    const shields = state.monkey.armorShields;
    const maxShields = Math.max(state.loadout.stats.maxShields, shields);
    if (maxShields > 0 && state.mode === "PLAYING") {
      armorHud.classList.remove("hidden");
      if (maxShields > 4) {
        armorPipsEl.textContent = `🛡️ ${shields}/${maxShields}`;
      } else {
        armorPipsEl.textContent = "🛡️".repeat(shields) + "▫️".repeat(Math.max(0, maxShields - shields));
      }
    } else {
      armorHud.classList.add("hidden");
    }
  }

  function awardCurrency(baseAmount) {
    const total = Math.max(1, Math.round(baseAmount * state.loadout.stats.coinMult));
    shop.addCurrency(total, true);
    state.coinsEarnedRun += total;
    coinCountHud.textContent = String(shop.getCurrency());
    return total;
  }

  function awardXP(baseAmount) {
    const total = Math.max(1, Math.round(baseAmount * state.loadout.stats.xpMult));
    shop.addXP(total, true);
    state.xpEarnedRun += total;
    if (xpCountHud) xpCountHud.textContent = String(shop.getXP());
    return total;
  }

  function getBaseSpeed() {
    // Smooth, gradual ramp from score 0 up to max speed at score 200
    const progress = Math.min(1, state.score / 200);
    const raw = BASE_SPEED_START + (BASE_SPEED_MAX - BASE_SPEED_START) * progress;
    return raw * state.loadout.stats.speedMult;
  }

  function getGapHeight() {
    return Math.max(168, 220 - state.score * 0.26);
  }

  function getTreeSpacing() {
    return Math.max(385, 435 - state.score * 0.25);
  }

  function resetWorld(keepReady = true) {
    state.mode = keepReady ? "READY" : "PLAYING";
    state.score = 0;
    state.treesPassed = 0;
    state.endlessBiomeIdx = 0;
    state.frogsBlasted = 0;
    state.bananasCollected = 0;
    state.coinsEarnedRun = 0;
    state.xpEarnedRun = 0;
    state.pointsSinceRegen = 0;
    state.treesSpawned = 0;
    state.isNewBest = false;
    state.biomeIndex = 0;
    state.biomeProgress = 0;
    state.targetBiomeProgress = 0;
    state.biomeTransition = {
      active: false,
      timer: 0,
      duration: 1.0,
      swapped: false,
      nextIdx: 0,
      nextMap: null,
    };

    state.cameraX = 0;
    state.shakeTime = 0;
    state.flashAlpha = 0;
    state.deathTimer = 0;
    state.trailTimer = 0;
    state.waitingForRelease = false;
    state.shootHeld = false;
    state.boostHeld = false;
    state.shootCooldown = 0;
    state.shootHudFlash = 0;
    state.slashCooldown = 0;
    state.slashHudFlash = 0;
    state.flightMode = !keepReady && state.gameMode === "jetpack";
    state.flightTransition = {
      active: false,
      kind: "enter",
      timer: 0,
      duration: 2.0,
    };

    refreshLoadout();

    state.boost = {
      charge: 50,
      active: false,
      minBurstTimer: 0,
      ringTimer: 0,
      timeScale: 1.0,
    };

    state.monkey = {
      x: 180,
      y: 295,
      vx: getBaseSpeed(),
      vy: keepReady ? 0 : -195,
      angle: 0,
      aimAngle: 0,
      gunRecoil: 0,
      muzzleFlash: 0,
      slashTimer: 0,
      invulnTimer: 0,
      armorShields: state.loadout.stats.maxShields,
      trail: [],
    };

    state.vine = {
      active: false,
      anchor: null,
      length: 180,
      targetLength: 180,
      attachAnim: 0,
      holdDuration: 0,
    };

    state.trees = [];
    state.anchors = [];
    state.bananas = [];
    state.totems = [];
    state.swampVines = [];
    state.frogs = [];
    state.ragdolls = [];
    state.bullets = [];
    state.venomOrbs = [];
    state.speedRings = [];
    state.particles = [];
    state.popups = [];
    state.autoAimTarget = null;
    state.powerups = { fullAuto: 0, autoAim: 0, invincible: 0, companion: 0 };
    state.companion = {
      active: false,
      x: 145,
      y: 255,
      angle: 0,
      aimAngle: 0,
      shootCooldown: 0,
      muzzleFlash: 0,
    };
    state.totemBanner = { timer: 0, duration: 1.5, title: "", subtitle: "" };
    hideTutorialHint();
    state.nextTreeX = 580;
    state.nextTotemTree = 30 + Math.floor(Math.random() * 21); // Random every 30-50 trees!
    state.lastGapY = 305;

    // Seed initial canopy anchors so the player has great swing hooks right out of the gate
    addAnchor(310, 56);
    addAnchor(455, 62);

    // Pre-populate upcoming trees & anchors
    ensureWorldGenerated();
    state.previewAnchor = findBestAnchor();

    // Update UI
    scoreDisplay.textContent = "0";
    frogCountHud.textContent = "0";
    bestScoreHud.textContent = String(bestScore);
    updateCoinAndArmorHud();
    updateBoostHud(true);
    updatePowerupHud(true);
    updateFlightHud();
    updateGameModeUI();

    startOverlay.classList.toggle("hidden", !keepReady);
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    scoreDisplay.classList.toggle("hidden", keepReady);
    boostMeterWrap.classList.toggle("hidden", keepReady);
    btnPause.classList.toggle("hidden", keepReady);
    controlPill.classList.toggle("hidden", keepReady);
    mobileControls.classList.toggle("hidden", keepReady || !isTouchDevice);
    controlPill.classList.remove("holding", "boosting", "shooting");
    touchSwingBtn.classList.remove("active", "flight-mode");
    touchShootBtn.classList.remove("active");
    touchBoostBtn.classList.remove("active");
    controlStateText.textContent = state.flightMode ? "Hold: Fly Up" : "Hold: Swing";

    if (!keepReady) {
      hintProgress.runs += 1;
      hintProgressDirty = true;
      if (state.gameMode === "jetpack") {
        showTutorialHint(
          "jetpack_start",
          "✈️",
          isTouchDevice ? "HOLD LEFT TO FLY UP" : "HOLD SPACE TO FLY UP",
          "Hold to thrust upward, release to dive — watch out for obstacles!",
          4.0,
          true
        );
      } else if (state.gameMode !== "endless") {
        showTutorialHint(
          "swing_basics",
          "🌿",
          isTouchDevice ? "HOLD LEFT TO SWING" : "HOLD SPACE TO SWING",
          "Hold to latch onto overhead vines, release to launch forward!",
          4.0,
          true
        );
      }
    }
  }

  function updateFlightHud() {
    flightBadge.classList.toggle("hidden", !state.flightMode || state.mode !== "PLAYING");
    if (flightBadge) {
      flightBadge.textContent =
        state.gameMode === "jetpack" ? "✈️ JETPACK ONLY MODE" : "✈️ FLIGHT MODE · SHIELD ACTIVE";
    }
    touchSwingBtn.classList.toggle("flight-mode", state.flightMode);
    touchSwingIcon.textContent = state.flightMode ? "✈️" : "🌿";
    touchSwingLabel.textContent = state.flightMode ? "HOLD FLY" : "HOLD SWING";
    if (!state.inputHeld) {
      controlStateText.textContent = state.flightMode ? "Hold: Fly Up" : "Hold: Swing";
    }
  }

  let lastHudBoostPct = -1;
  let lastHudBoostActive = null;
  let lastHudBoostReady = null;

  function updateBoostHud(force = false) {
    const pct = Math.round(Math.max(0, Math.min(100, state.boost.charge)) * 2) / 2;
    const isSlowMoOn = state.boost.active;
    const isReady = !isSlowMoOn && pct >= 12;

    if (force || pct !== lastHudBoostPct) {
      lastHudBoostPct = pct;
      boostBarFill.style.width = `${pct}%`;
    }
    if (force || isSlowMoOn !== lastHudBoostActive) {
      lastHudBoostActive = isSlowMoOn;
      boostMeterWrap.classList.toggle("active", isSlowMoOn);
      controlPill.classList.toggle("boosting", isSlowMoOn);
    }
    if (force || isReady !== lastHudBoostReady) {
      lastHudBoostReady = isReady;
      boostMeterWrap.classList.toggle("ready", isReady);
    }
  }

  let lastPowerupHudKey = "";

  function updatePowerupHud(force = false) {
    if (!powerupHud) return;
    if (state.mode !== "PLAYING") {
      if (lastPowerupHudKey !== "") {
        lastPowerupHudKey = "";
        powerupHud.innerHTML = "";
        powerupHud.classList.add("hidden");
      }
      return;
    }

    const p = state.powerups;
    const pills = [];
    if (p.invincible > 0) {
      const s = Math.ceil(p.invincible);
      pills.push({ text: `⭐ INVINCIBLE ${s}s`, cls: s <= 3 ? "invincible warn" : "invincible" });
    }
    if (p.fullAuto > 0) {
      const s = Math.ceil(p.fullAuto);
      pills.push({ text: `⚡ FULL AUTO ${s}s`, cls: s <= 3 ? "warn" : "" });
    }
    if (p.autoAim > 0) {
      const s = Math.ceil(p.autoAim);
      pills.push({ text: `🎯 AUTO-AIM ${s}s`, cls: s <= 3 ? "warn" : "" });
    }
    if (p.companion > 0) {
      const s = Math.ceil(p.companion);
      pills.push({ text: `🐵 SIDEKICK ${s}s`, cls: s <= 3 ? "warn" : "" });
    }

    const key = pills.map((x) => `${x.text}:${x.cls}`).join("|");
    if (!force && key === lastPowerupHudKey) return;
    lastPowerupHudKey = key;

    if (pills.length === 0) {
      powerupHud.innerHTML = "";
      powerupHud.classList.add("hidden");
      return;
    }

    powerupHud.classList.remove("hidden");
    powerupHud.innerHTML = pills
      .map((item) => `<span class="powerup-pill ${item.cls}">${item.text}</span>`)
      .join("");
  }

  function addBoostCharge(amount) {
    state.boost.charge = Math.min(100, state.boost.charge + amount * state.loadout.stats.boostChargeMult);
    updateBoostHud();
  }

  function addScore(delta, popupX, popupY, popupText, popupColor = "#ffffff") {
    state.score += delta;
    scoreDisplay.textContent = String(state.score);

    if (popupText) {
      addPopup(popupX, popupY, popupText, popupColor, 22);
    }

    // Progress time-of-day lighting every 10 points when in Jungle
    if (state.loadout.map.id === "jungle") {
      const newBiomeIdx = Math.floor(state.score / 10);
      if (newBiomeIdx > state.biomeIndex) {
        state.biomeIndex = newBiomeIdx;
        state.targetBiomeProgress = newBiomeIdx;
        const bName = window.BIOMES[newBiomeIdx % window.BIOMES.length].name;
        showBiomeToast(bName);
      }
    }
  }

  function addAnchor(x, y) {
    state.anchors.push({
      id: nextId++,
      x,
      y,
    });
  }

  function compactInPlace(arr, keepFn) {
    let write = 0;
    for (let i = 0; i < arr.length; i++) {
      if (keepFn(arr[i])) {
        arr[write++] = arr[i];
      }
    }
    arr.length = write;
  }

  function ensureWorldGenerated() {
    const horizon = state.cameraX + renderer.viewWidth + 750;
    while (state.nextTreeX < horizon) {
      spawnTreeSegment();
    }

    // Prune far-behind entities in-place (zero array allocations / GC spikes!)
    const cullX = state.cameraX - 420;
    if (state.trees.length > 16) {
      compactInPlace(state.trees, (t) => t.x + t.width > cullX);
    }
    if (state.anchors.length > 32) {
      const activeAnchorId = state.vine.active && state.vine.anchor ? state.vine.anchor.id : -1;
      compactInPlace(state.anchors, (a) => a.x > cullX || a.id === activeAnchorId);
    }
    if (state.bananas.length > 20) {
      compactInPlace(state.bananas, (b) => b.x > cullX && !b.collected);
    }
    if (state.frogs.length > 28) {
      compactInPlace(state.frogs, (f) => f.x > cullX && f.alive);
    }
    if (state.speedRings.length > 12) {
      compactInPlace(state.speedRings, (r) => r.x > cullX);
    }
    if (state.totems.length > 6) {
      compactInPlace(state.totems, (t) => t.x > cullX && !t.collected);
    }
    if (state.swampVines.length > 14) {
      compactInPlace(state.swampVines, (v) => v.x > cullX);
    }
  }

  function spawnTreeSegment() {
    state.treesSpawned += 1;
    const spacing = getTreeSpacing();
    const gapH = getGapHeight();
    const minGapY = 128 + gapH / 2;
    const maxGapY = GROUND_Y - 110 - gapH / 2;

    // Smooth vertical delta from previous gap so swings are always fair & rhythmic
    const maxDelta = 148;
    const rawTarget = state.lastGapY + (Math.random() * 2 - 1) * maxDelta;
    const gapY = Math.max(minGapY, Math.min(maxGapY, rawTarget));
    state.lastGapY = gapY;

    const treeX = state.nextTreeX;
    state.trees.push({
      id: nextId++,
      x: treeX,
      width: TREE_WIDTH,
      gapY,
      gapH,
      passed: false,
      seed: Math.random() * 100,
    });

    // Place 2 well-spaced canopy swing anchors in the open corridor after this tree
    const corridorStart = treeX + TREE_WIDTH + 34;
    const corridorEnd = treeX + spacing - 34;
    const corridorMid = (corridorStart + corridorEnd) * 0.5;
    const corridorMid1 = corridorStart + (corridorEnd - corridorStart) * 0.28;
    const corridorMid2 = corridorStart + (corridorEnd - corridorStart) * 0.82;

    addAnchor(corridorMid1, 50 + Math.random() * 22);
    addAnchor(corridorMid2, 48 + Math.random() * 24);

    // Very gradual Evil Tree Frog ramp reaching hardest mode right around score 200!
    const n = state.treesSpawned;
    const difficulty = Math.max(state.score, Math.floor(n * 1.05));
    const progress = Math.min(1, difficulty / 200);

    let frogCount = 0;
    if (n <= 3) {
      frogCount = 0; // Calm opening trees to settle into swinging
    } else if (n === 4) {
      frogCount = 1; // First starter frog
    } else if (difficulty < 35) {
      frogCount = Math.random() < 0.38 ? 1 : 0;
    } else if (difficulty < 75) {
      frogCount = Math.random() < 0.6 ? 1 : 0;
    } else if (difficulty < 120) {
      const r = Math.random();
      frogCount = r < 0.16 ? 2 : r < 0.85 ? 1 : 0;
    } else if (difficulty < 165) {
      frogCount = Math.random() < 0.45 ? 2 : 1;
    } else if (difficulty < 200) {
      const r = Math.random();
      frogCount = r < 0.18 ? 3 : r < 0.82 ? 2 : 1;
    } else {
      // Score 200+: Hardest mode!
      frogCount = Math.random() < 0.45 ? 3 : 2;
    }

    let frogY = null;
    const usedYs = [];
    const corridorW = corridorEnd - corridorStart;
    const spitterChance = difficulty < 25 ? 0 : Math.min(0.38, 0.12 + progress * 0.28);
    const tempoScale = 1 + progress * 0.32;

    for (let fIdx = 0; fIdx < frogCount; fIdx++) {
      const roll = Math.random();
      const kind =
        roll < spitterChance
          ? "spitter"
          : roll < spitterChance + (1 - spitterChance) * 0.54
          ? "clinger"
          : "hopper";

      // Stagger frogs horizontally across the open corridor and separate vertically
      const frac = frogCount === 1 ? 0.5 : (fIdx + 0.5) / frogCount;
      const fx = corridorStart + corridorW * frac + (Math.random() * 2 - 1) * (frogCount === 1 ? 30 : 16);

      let baseY = Math.max(175, Math.min(GROUND_Y - 135, gapY + (Math.random() * 2 - 1) * 115));
      for (let attempt = 0; attempt < 5; attempt++) {
        if (usedYs.every((uy) => Math.abs(uy - baseY) > 82)) break;
        baseY = 175 + Math.random() * (GROUND_Y - 310);
      }
      usedYs.push(baseY);
      if (frogY === null) frogY = baseY;

      state.frogs.push({
        id: nextId++,
        x: fx,
        y: baseY,
        baseY,
        kind,
        phase: Math.random() * Math.PI * 2,
        amp: kind === "hopper" ? 60 + Math.random() * 24 : kind === "clinger" ? 32 + Math.random() * 16 : 10,
        speed: (kind === "hopper" ? 2.5 + Math.random() * 0.65 : 1.95) * tempoScale,
        spitCooldown: Math.max(1.05, 1.85 - progress * 0.8) + Math.random() * 0.65,
        charging: 0,
        alive: true,
      });
    }

    // Spread Flight Portal Rings further apart so Flight Mode feels special!
    // Spawns at corridor #7, then every 10 corridors (#7, #17, #27, #37...) — disabled in Swing Only mode!
    if (state.gameMode !== "swing" && (state.treesSpawned === 7 || (state.treesSpawned > 7 && (state.treesSpawned - 7) % 10 === 0))) {
      const ringY = frogY !== null
        ? (frogY > 330 ? Math.max(175, frogY - 125) : Math.min(GROUND_Y - 150, frogY + 125))
        : gapY;
      state.speedRings.push({
        id: nextId++,
        x: corridorStart + (corridorEnd - corridorStart) * 0.42,
        y: ringY,
        radius: 44,
        phase: Math.random() * Math.PI * 2,
        triggered: false,
      });
    }

    // Spawn a Legendary Minecraft-style Golden Power-Up Totem every 30-50 trees at random!
    if (state.treesSpawned === state.nextTotemTree) {
      const isRingTree = state.treesSpawned === 7 || (state.treesSpawned > 7 && (state.treesSpawned - 7) % 10 === 0);
      const totemY = Math.max(175, Math.min(GROUND_Y - 155, gapY));
      state.totems.push({
        id: nextId++,
        x: corridorStart + (corridorEnd - corridorStart) * (isRingTree ? 0.76 : 0.52),
        y: totemY,
        phase: Math.random() * Math.PI * 2,
        collected: false,
      });
      state.nextTotemTree += 30 + Math.floor(Math.random() * 21);
    }

    // In Swamp biome: spawn living Avatar-style Swamp Monster lurking in the bog (erupts up at you — slice with C!)
    if (state.loadout.map.id === "swamp" && state.treesSpawned >= 2 && Math.random() < 0.62) {
      const svX = corridorStart + (corridorEnd - corridorStart) * (0.38 + Math.random() * 0.28);
      const vineTopY = Math.max(145, Math.min(GROUND_Y - 180, gapY - 25));
      state.swampVines.push({
        id: nextId++,
        x: svX,
        topY: vineTopY,
        rise: 0,
        erupted: false,
        armTipX: svX,
        armTipY: GROUND_Y - 14,
        phase: Math.random() * Math.PI * 2,
        sliced: false,
        stubHeight: 28,
        cutX: 0,
        cutY: 0,
        cutVx: 0,
        cutVy: 0,
        cutRot: 0,
        cutLen: 95,
        cutAlpha: 0,
      });
    }

    // Spawn biome currency pickups (Bananas / Snowflakes / Water Drops / Gold Coins) generously (~82% of gates)
    if (Math.random() < 0.82) {
      state.bananas.push({
        id: nextId++,
        x: treeX + TREE_WIDTH * 0.5,
        y: gapY + (Math.random() * 2 - 1) * (gapH * 0.18),
        phase: Math.random() * Math.PI * 2,
        collected: false,
      });
    }

    state.nextTreeX += spacing;
  }

  function findBestAnchor() {
    const m = state.monkey;
    let best = null;
    let bestScore = Infinity;

    for (const a of state.anchors) {
      const dx = a.x - m.x;
      const dy = m.y - a.y; // positive when anchor is above monkey
      if (dx < 26 || dx > 315) continue;
      if (dy < 36) continue;

      // Sweet-spot anchor is ~145px ahead of the monkey
      const score = Math.abs(dx - 148) + Math.abs(dy - 190) * 0.22;
      if (score < bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best;
  }

  function startGame(grabImmediately) {
    if (state.mode === "READY") {
      state.treesPassed = 0;
      state.endlessBiomeIdx = 0;
      refreshLoadout();
      state.monkey.armorShields = state.loadout.stats.maxShields;
      state.flightMode = state.gameMode === "jetpack";
      state.mode = "PLAYING";
      startOverlay.classList.add("hidden");
      scoreDisplay.classList.remove("hidden");
      boostMeterWrap.classList.remove("hidden");
      btnPause.classList.remove("hidden");
      controlPill.classList.remove("hidden");
      mobileControls.classList.toggle("hidden", !isTouchDevice);
      updateCoinAndArmorHud();
      updateBoostHud();
      updateFlightHud();
      audio.ensureContext();

      state.monkey.vx = getBaseSpeed();
      hintProgress.runs += 1;
      hintProgressDirty = true;
      if (state.gameMode === "jetpack") {
        state.monkey.vy = grabImmediately ? -110 : -70;
        showTutorialHint(
          "jetpack_start",
          "✈️",
          isTouchDevice ? "HOLD LEFT TO FLY UP" : "HOLD SPACE TO FLY UP",
          "Hold to thrust upward, release to dive — stay clear of obstacles!",
          4.0,
          true
        );
      } else {
        if (grabImmediately) {
          state.monkey.vy = 20;
          attachVine();
        } else {
          // Gentle opening hop when started from button click
          state.monkey.vy = -210;
        }
        if (state.gameMode === "endless") {
          showTutorialHint(
            "endless_intro",
            "🌀",
            "ENDLESS BIOMES",
            "Biomes rotate every 50 poles passed with a slow-mo quake!",
            4.0,
            false
          );
        } else {
          showTutorialHint(
            "swing_basics",
            "🌿",
            isTouchDevice ? "HOLD LEFT TO SWING" : "HOLD SPACE TO SWING",
            "Hold to latch onto overhead vines, release to launch forward!",
            4.0,
            true
          );
        }
      }
    }
  }

  function enterFlightMode() {
    if (state.gameMode === "swing") return;
    // If already in Flight Mode, instant Slow-Mo refuel without slowing down
    if (state.flightMode) {
      addBoostCharge(35);
      audio.playFlightEnter();
      spawnBoostBurst(state.monkey.x, state.monkey.y, 18);
      addPopup(state.monkey.x, state.monkey.y - 34, "⏳ +35% SLOW-MO!", "#74f7ff", 22);
      return;
    }

    // Switching from Swing Mode -> Flight Mode: 2.0-second slow-motion animation buffer!
    if (state.flightTransition.active) return;
    if (state.vine.active) {
      state.vine.active = false;
      state.vine.anchor = null;
    }
    state.waitingForRelease = false;
    state.flightTransition = {
      active: true,
      kind: "enter",
      timer: 2.0,
      duration: 2.0,
    };
    state.monkey.invulnTimer = Math.max(state.monkey.invulnTimer, 2.35);
    addBoostCharge(30);
    audio.playFlightTransform();
    spawnBoostBurst(state.monkey.x, state.monkey.y, 16);
  }

  function finishFlightTransition() {
    const wasExit = state.flightTransition.kind === "exit";
    state.flightTransition.active = false;
    state.flightTransition.timer = 0;

    if (wasExit) {
      // Smoothly back into Swing Mode with short recovery grace!
      state.flightMode = false;
      state.monkey.invulnTimer = Math.max(state.monkey.invulnTimer, 0.65);
      state.monkey.vx = getBaseSpeed();
      state.monkey.vy = -120;
      updateFlightHud();
      updateBoostHud();
      addPopup(state.monkey.x, state.monkey.y - 34, "🌿 BACK TO VINES!", "#96f79c", 21);
      return;
    }

    state.flightMode = true;
    state.boost.ringTimer = Math.max(state.boost.ringTimer, 0.75);
    state.monkey.vx = getBaseSpeed() * 1.38;
    state.monkey.vy *= 0.25;
    updateFlightHud();
    updateBoostHud();
    audio.playFlightEnter();
    spawnBoostBurst(state.monkey.x, state.monkey.y, 24);
    addPopup(state.monkey.x, state.monkey.y - 36, "✈️ FLIGHT MODE!", "#74f7ff", 24);
    showTutorialHint(
      "flight_mode_tip",
      "✈️",
      "JETPACK FLIGHT MODE!",
      isTouchDevice
        ? "Hold LEFT to rise, release to drop — crashing returns you to vines!"
        : "Hold SPACE to rise, release to drop — crashing returns you to vines!",
      4.2
    );
  }

  function ejectFromFlightMode(crashContext = "tree") {
    state.flightMode = false;
    state.vine.active = false;
    state.vine.anchor = null;
    state.waitingForRelease = false;
    state.boost.active = false;
    state.boost.ringTimer = 0;

    // 1.0-second slow-motion ejection buffer back into Vine Swinging!
    state.flightTransition = {
      active: true,
      kind: "exit",
      timer: 1.0,
      duration: 1.0,
    };
    state.monkey.invulnTimer = 1.65;
    state.shakeTime = 0.24;
    state.flashAlpha = 0.36;

    // Safe vertical bounce away from ground or tree edge
    if (crashContext === "ground") {
      state.monkey.y = GROUND_Y - MONKEY_RADIUS - 18;
      state.monkey.vy = -240;
    } else if (crashContext === "top") {
      state.monkey.vy = 135;
    } else {
      state.monkey.vy = -180;
    }
    state.monkey.vx = Math.max(getBaseSpeed(), state.monkey.vx * 0.88);

    updateFlightHud();
    updateBoostHud();
    audio.playFlightEject();

    // Dramatic jetpack debris & cyan shield shatter burst!
    spawnBoostBurst(state.monkey.x, state.monkey.y, 20);
    spawnLeafBurst(state.monkey.x, state.monkey.y, 12, true);
    state.particles.push({
      kind: "ring",
      x: state.monkey.x,
      y: state.monkey.y,
      vx: 0,
      vy: 0,
      size: 22,
      rot: 0,
      vrot: 0,
      color: "#ff9b38",
      life: 0.36,
      maxLife: 0.36,
    });
  }

  function activateRandomTotemPowerup(x, y, forcedType = null) {
    const types = ["fullAuto", "extraShield", "autoAim", "invincible", "companion"];
    const pick = forcedType || types[Math.floor(Math.random() * types.length)];

    let title = "";
    let subtitle = "";

    if (pick === "fullAuto") {
      state.powerups.fullAuto = Math.max(state.powerups.fullAuto, 15);
      title = "⚡ FULL AUTO TOTEM!";
      subtitle = "Hold F or Click to rapid-fire ANY gun (15s)";
    } else if (pick === "extraShield") {
      state.monkey.armorShields = Math.min(Math.max(state.loadout.stats.maxShields, 1) + 2, state.monkey.armorShields + 1);
      updateCoinAndArmorHud();
      title = "🛡️ EXTRA SHIELD TOTEM!";
      subtitle = "+1 Golden Shield Added";
    } else if (pick === "autoAim") {
      state.powerups.autoAim = Math.max(state.powerups.autoAim, 18);
      title = "🎯 100% AUTO-AIM TOTEM!";
      subtitle = "Pinpoint homing lock-on for 18s";
    } else if (pick === "invincible") {
      state.powerups.invincible = Math.max(state.powerups.invincible, 20);
      title = "⭐ 20s INVINCIBILITY!";
      subtitle = "Unstoppable — smash trees & frogs!";
    } else {
      state.powerups.companion = Math.max(state.powerups.companion, 22);
      state.companion.active = true;
      state.companion.x = state.monkey.x - 42;
      state.companion.y = state.monkey.y - 36;
      state.companion.shootCooldown = 0.2;
      title = "🐵 COMPANION MONKEY!";
      subtitle = "Winged sidekick fights enemies for 22s";
    }

    state.totemBanner = {
      timer: 1.65,
      duration: 1.65,
      title,
      subtitle,
    };

    audio.playTotemPickup();
    updatePowerupHud(true);

    // Enchanted emerald & gold Minecraft Totem particle explosion!
    const colors = ["#ffe659", "#2ee87c", "#9effc7", "#ffb82e"];
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      state.particles.push({
        kind: i % 2 === 0 ? "sparkle" : "leaf",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 3.5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        color: colors[i % colors.length],
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      });
    }
    state.particles.push({
      kind: "ring",
      x,
      y,
      vx: 0,
      vy: 0,
      size: 24,
      rot: 0,
      vrot: 0,
      color: "#6effa8",
      life: 0.42,
      maxLife: 0.42,
    });
    return pick;
  }

  function findAutoAimTarget(originX, originY, maxRange = 760) {
    let best = null;
    let bestDist = Infinity;

    // Prioritize visible Evil Tree Frogs ahead (or slightly behind if very close)
    for (const f of state.frogs) {
      if (!f.alive) continue;
      const dx = f.x - originX;
      if (dx < -40 || dx > maxRange) continue;
      const d = Math.hypot(dx, f.y - originY);
      if (d < bestDist) {
        bestDist = d;
        best = { kind: "frog", ref: f, x: f.x, y: f.y };
      }
    }
    if (best) return best;

    // Otherwise lock onto incoming Venom Orbs!
    for (const orb of state.venomOrbs) {
      const dx = orb.x - originX;
      if (dx < -20 || dx > maxRange) continue;
      const d = Math.hypot(dx, orb.y - originY);
      if (d < bestDist) {
        bestDist = d;
        best = { kind: "orb", ref: orb, x: orb.x, y: orb.y };
      }
    }
    return best;
  }

  function computeAimAngle(preferCursor) {
    const m = state.monkey;

    // 100% Accuracy Totem Auto-Aim locks dead-on to the nearest enemy!
    if (state.powerups.autoAim > 0) {
      const target = findAutoAimTarget(m.x, m.y, 780);
      state.autoAimTarget = target;
      if (target) {
        return Math.atan2(target.y - m.y, target.x - m.x);
      }
    } else {
      state.autoAimTarget = null;
    }

    let rawAngle = 0;

    if (preferCursor && state.aim.hasPointer) {
      const worldAimX = state.aim.screenX + state.cameraX;
      const worldAimY = state.aim.screenY;
      rawAngle = Math.atan2(worldAimY - m.y, Math.max(25, worldAimX - m.x));
    }

    // Generous frog aim-assist cone so shooting while swinging feels heroic!
    let bestFrog = null;
    let bestScore = Infinity;
    for (const f of state.frogs) {
      if (!f.alive) continue;
      const dx = f.x - m.x;
      const dy = f.y - m.y;
      if (dx < 18 || dx > 560) continue;
      const ang = Math.atan2(dy, dx);
      if (Math.abs(ang) > 0.78) continue;

      if (preferCursor && state.aim.hasPointer) {
        const diff = Math.abs(ang - rawAngle);
        if (diff < 0.24 && diff * 300 + dx * 0.2 < bestScore) {
          bestScore = diff * 300 + dx * 0.2;
          bestFrog = ang;
        }
      } else {
        // Keyboard auto-aim picks nearest visible frog ahead
        const score = dx + Math.abs(dy) * 0.9;
        if (score < bestScore) {
          bestScore = score;
          bestFrog = ang;
        }
      }
    }

    const finalAng = bestFrog !== null ? bestFrog : rawAngle;
    return Math.max(-0.85, Math.min(0.85, finalAng));
  }

  function fireGun(preferCursor = false) {
    if (state.mode !== "PLAYING" || state.shootCooldown > 0) return;

    const m = state.monkey;
    const stats = state.loadout.stats;
    const gunStyle = state.loadout.gun.stats.style;
    const hasAutoAim = state.powerups.autoAim > 0;
    const hasFullAuto = state.powerups.fullAuto > 0;
    const aimAng = computeAimAngle(preferCursor);
    m.aimAngle = aimAng;
    m.gunRecoil = 1;
    m.muzzleFlash = 0.08;
    state.shootCooldown = hasFullAuto ? stats.fireCooldown * 0.78 : stats.fireCooldown;
    state.shootHudFlash = 0.12;
    controlPill.classList.add("shooting");

    const bulletSpeed = stats.bulletSpeed + Math.max(0, m.vx - BASE_SPEED_START) * 0.45;
    const muzzleX = m.x + Math.cos(aimAng) * 26;
    const muzzleY = m.y + 2 + Math.sin(aimAng) * 26;
    const lockTarget = hasAutoAim ? state.autoAimTarget : null;

    const pellets = stats.pellets || 1;
    for (let p = 0; p < pellets; p++) {
      let offset = 0;
      if (pellets > 1) {
        offset = ((p / (pellets - 1)) - 0.5) * 2 * stats.spread;
      } else if (stats.spread > 0 && !hasAutoAim) {
        offset = (Math.random() - 0.5) * stats.spread;
      }
      const ang = aimAng + offset;
      state.bullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * bulletSpeed,
        vy: Math.sin(ang) * bulletSpeed,
        speed: bulletSpeed,
        life: gunStyle === "railgun" ? 0.9 : 1.1,
        style: gunStyle,
        pierce: stats.pierce,
        explosive: stats.explosive,
        knockback: stats.knockback,
        homing: Boolean(hasAutoAim && lockTarget),
        targetRef: lockTarget ? lockTarget.ref : null,
        hitIds: [],
      });
    }

    // Muzzle sparks
    const sparkColor = gunStyle === "railgun" ? "#74f7ff" : gunStyle === "dragon" ? "#ff7722" : "#ffe675";
    for (let i = 0; i < 4; i++) {
      const spread = aimAng + (Math.random() - 0.5) * 0.6;
      const spd = 110 + Math.random() * 140;
      state.particles.push({
        kind: "sparkle",
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd,
        size: 2.2 + Math.random() * 2,
        rot: 0,
        vrot: 0,
        color: sparkColor,
        life: 0.16,
        maxLife: 0.16,
      });
    }

    audio.playShoot(gunStyle);
  }

  function triggerDragonSplash(x, y, radius, knockback) {
    audio.playExplosion();
    state.shakeTime = Math.max(state.shakeTime, 0.18);

    // Big fiery shockwave ring + embers
    state.particles.push({
      kind: "ring",
      x,
      y,
      vx: 0,
      vy: 0,
      size: radius * 0.45,
      rot: 0,
      vrot: 0,
      color: "#ff9b2e",
      life: 0.34,
      maxLife: 0.34,
    });
    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 100 + Math.random() * 260;
      state.particles.push({
        kind: "sparkle",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3.5 + Math.random() * 4,
        rot: 0,
        vrot: 0,
        color: i % 2 === 0 ? "#ff5722" : "#ffe675",
        life: 0.36 + Math.random() * 0.2,
        maxLife: 0.56,
      });
    }

    // Blast every evil frog & venom orb inside the splash radius!
    for (const frog of state.frogs) {
      if (!frog.alive) continue;
      const dist = Math.hypot(frog.x - x, frog.y - y);
      if (dist <= radius) {
        const ang = Math.atan2(frog.y - y, frog.x - x);
        blastFrog(frog, false, Math.cos(ang) * 580 * knockback, Math.sin(ang) * 480 * knockback - 160);
      }
    }
    for (let j = state.venomOrbs.length - 1; j >= 0; j--) {
      if (Math.hypot(state.venomOrbs[j].x - x, state.venomOrbs[j].y - y) <= radius) {
        state.venomOrbs.splice(j, 1);
      }
    }
  }

  function swipeMachete() {
    if (state.mode !== "PLAYING" || state.slashCooldown > 0) return;

    const m = state.monkey;
    const reach = 86 * (state.loadout.stats.slashReach || 1.0);
    m.slashTimer = 0.22;
    state.slashCooldown = 0.26;
    state.slashHudFlash = 0.18;
    controlPill.classList.add("slicing");
    audio.playMacheteSwipe();

    // 1. Slice living Avatar-style Swamp Monster & its reaching vine arm!
    let choppedVine = false;
    for (const sv of state.swampVines) {
      if (sv.sliced) continue;
      const tipX = sv.armTipX !== undefined ? sv.armTipX : sv.x;
      const tipY = sv.armTipY !== undefined ? sv.armTipY : sv.topY;
      const dxArm = tipX - m.x;
      const dxBody = sv.x - m.x;
      const inHoriz = (dxArm >= -30 && dxArm <= reach + 32) || (dxBody >= -30 && dxBody <= reach + 32);
      if (inHoriz && m.y + 46 >= tipY - 16) {
        sliceSwampVine(sv);
        choppedVine = true;
      }
    }

    // 2. Also slice close-up enemies into ragdolls!
    for (const frog of state.frogs) {
      if (!frog.alive) continue;
      const dx = frog.x - m.x;
      const dy = frog.y - m.y;
      if (dx >= -18 && dx <= reach + 18 && Math.abs(dy) <= reach * 0.78) {
        blastFrog(frog, true, 520, -180);
      }
    }

    // 3. Deflect/chop incoming enemy projectiles!
    for (let j = state.venomOrbs.length - 1; j >= 0; j--) {
      const orb = state.venomOrbs[j];
      const dx = orb.x - m.x;
      const dy = orb.y - m.y;
      if (dx >= -18 && dx <= reach + 15 && Math.abs(dy) <= reach * 0.72) {
        state.venomOrbs.splice(j, 1);
        spawnLeafBurst(orb.x, orb.y, 6, true);
        addPopup(orb.x, orb.y - 12, "PARRY!", "#b8ffd4", 18);
      }
    }

    if (choppedVine) {
      audio.playVineSlice();
    }
  }

  function sliceSwampVine(sv) {
    if (sv.sliced) return;
    sv.sliced = true;
    const tipX = sv.armTipX !== undefined ? sv.armTipX : sv.x;
    const tipY = sv.armTipY !== undefined ? sv.armTipY : sv.topY;
    const cutPointY = Math.min(GROUND_Y - 40, Math.max(tipY + 25, state.monkey.y));
    sv.stubHeight = Math.max(18, GROUND_Y - cutPointY - 12);
    sv.cutLen = Math.max(48, cutPointY - tipY + 20);
    sv.cutX = (sv.x + tipX) * 0.5;
    sv.cutY = (tipY + cutPointY) * 0.5;
    sv.cutVx = 190 + Math.random() * 90;
    sv.cutVy = -220;
    sv.cutRot = 0;
    sv.cutAlpha = 1;

    addBoostCharge(18);
    const xpGained = awardXP(10);
    addScore(1, tipX, tipY - 12, `MONSTER SLICED! +${xpGained} XP`, "#b8ff59");
    state.shakeTime = Math.max(state.shakeTime, 0.1);
    spawnLeafBurst(sv.cutX, sv.cutY, 12, false);
  }

  function activateBoost() {
    if (state.mode !== "PLAYING") return;
    if (state.boost.active || state.boost.charge < 8) return;

    state.boost.active = true;
    audio.playBoostStart();
    updateBoostHud();
  }

  function spawnFrogRagdoll(frog, hitVx, hitVy) {
    const x = frog.x;
    const y = frog.y;
    const dt = SUBSTEP_DT;

    // Create a Verlet particle node with velocity (vx, vy)
    const makeNode = (nx, ny, vx, vy) => ({
      x: nx,
      y: ny,
      oldX: nx - vx * dt,
      oldY: ny - vy * dt,
    });

    // Launch impulse + hilarious limb flailing spin!
    const baseVx = hitVx * 0.55 + 160 + (Math.random() - 0.5) * 90;
    const baseVy = hitVy * 0.45 - 240 - Math.random() * 140;
    const spin = (Math.random() < 0.5 ? 1 : -1) * (180 + Math.random() * 140);

    const nodes = {
      torso: makeNode(x, y, baseVx, baseVy),
      head: makeNode(x - 13, y - 5, baseVx - spin * 0.3, baseVy - spin * 0.8),
      armL: makeNode(x - 10, y + 10, baseVx + spin * 0.6, baseVy + 90),
      armR: makeNode(x + 8, y + 10, baseVx - spin * 0.6, baseVy - 80),
      legL: makeNode(x + 15, y + 11, baseVx + spin * 0.9, baseVy + 140),
      legR: makeNode(x + 17, y - 4, baseVx - spin * 0.9, baseVy - 130),
      tongue: makeNode(x - 28, y - 2, baseVx - 120, baseVy - 180),
    };

    const constraints = [
      [nodes.torso, nodes.head, 14, 1.0],
      [nodes.torso, nodes.armL, 16, 0.9],
      [nodes.torso, nodes.armR, 16, 0.9],
      [nodes.torso, nodes.legL, 21, 0.9],
      [nodes.torso, nodes.legR, 21, 0.9],
      [nodes.head, nodes.tongue, 18, 0.65],
      [nodes.legL, nodes.legR, 16, 0.25],
      [nodes.head, nodes.legL, 28, 0.18],
      [nodes.head, nodes.legR, 28, 0.18],
    ];

    state.ragdolls.push({
      kind: frog.kind,
      nodes,
      nodeList: Object.values(nodes),
      constraints,
      life: 3.2,
      bounceCooldown: 0,
      lastDt: dt,
    });
    if (state.ragdolls.length > MAX_RAGDOLLS) {
      state.ragdolls.shift();
    }
  }

  function updateRagdolls(dt) {
    if (state.ragdolls.length === 0) return;
    const ragGravity = 980;
    const drag = Math.pow(0.992, dt * 60);
    const cullX = state.cameraX - 420;
    const dt2 = ragGravity * dt * dt;

    for (let i = state.ragdolls.length - 1; i >= 0; i--) {
      const rag = state.ragdolls[i];
      rag.life -= dt;
      if (rag.bounceCooldown > 0) rag.bounceCooldown -= dt;

      if (rag.life <= 0 || rag.nodes.torso.x < cullX) {
        state.ragdolls.splice(i, 1);
        continue;
      }

      const dtRatio = rag.lastDt > 0 ? Math.min(1.6, Math.max(0.5, dt / rag.lastDt)) : 1;
      rag.lastDt = dt;
      const nodes = rag.nodeList;
      // 1. Time-corrected Verlet integration (identical feel at 60Hz, 90Hz, 120Hz, 144Hz!)
      for (let k = 0; k < nodes.length; k++) {
        const n = nodes[k];
        const vx = (n.x - n.oldX) * dtRatio * drag;
        const vy = (n.y - n.oldY) * dtRatio * drag;
        n.oldX = n.x;
        n.oldY = n.y;
        n.x += vx;
        n.y += vy + dt2;
      }

      // 2. Relax articulated limb constraints (2 fast iterations)
      const cons = rag.constraints;
      for (let iter = 0; iter < 2; iter++) {
        for (let c = 0; c < cons.length; c++) {
          const con = cons[c];
          const a = con[0];
          const b = con[1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const diff = ((dist - con[2]) / dist) * 0.5 * con[3];
          const ox = dx * diff;
          const oy = dy * diff;
          a.x += ox;
          a.y += oy;
          b.x -= ox;
          b.y -= oy;
        }
      }

      // 3. Collide nodes once per step against ground & only immediately adjacent tree!
      const torsoX = rag.nodes.torso.x;
      let nearTree = null;
      for (let ti = 0; ti < state.trees.length; ti++) {
        const tr = state.trees[ti];
        if (torsoX >= tr.x - 45 && torsoX <= tr.x + tr.width + 45) {
          nearTree = tr;
          break;
        }
      }

      for (let k = 0; k < nodes.length; k++) {
        const n = nodes[k];
        if (n.y > GROUND_Y - 5) {
          const vy = n.y - n.oldY;
          const vx = n.x - n.oldX;
          n.y = GROUND_Y - 5;
          if (vy > 0) {
            n.oldY = n.y + vy * 0.52;
            n.oldX = n.x - vx * 0.82;
            if (vy > 3.5 && rag.bounceCooldown <= 0) {
              rag.bounceCooldown = 0.18;
              audio.playRagdollBounce(Math.min(1, vy / 8));
            }
          }
        }

        if (nearTree && n.x >= nearTree.x - 6 && n.x <= nearTree.x + nearTree.width + 6) {
          const topH = nearTree.gapY - nearTree.gapH / 2;
          const botY = nearTree.gapY + nearTree.gapH / 2;
          const inTop = n.y < topH;
          const inBot = n.y > botY;
          if (inTop || inBot) {
            const vx = n.x - n.oldX;
            const vy = n.y - n.oldY;
            const distLeft = Math.abs(n.x - nearTree.x);
            const distRight = Math.abs(n.x - (nearTree.x + nearTree.width));
            const distCap = inTop ? Math.abs(n.y - topH) : Math.abs(n.y - botY);

            if (distCap < distLeft && distCap < distRight) {
              n.y = inTop ? topH + 2 : botY - 2;
              n.oldY = n.y + vy * 0.58;
            } else if (distLeft <= distRight) {
              n.x = nearTree.x - 2;
              n.oldX = n.x + vx * 0.58;
            } else {
              n.x = nearTree.x + nearTree.width + 2;
              n.oldX = n.x + vx * 0.58;
            }

            if (Math.hypot(vx, vy) > 3.2 && rag.bounceCooldown <= 0) {
              rag.bounceCooldown = 0.2;
              audio.playRagdollBounce(0.6);
            }
          }
        }
      }
    }
  }

  function blastFrog(frog, smashed = false, hitVx = 420, hitVy = -140) {
    if (!frog.alive) return;
    frog.alive = false;
    state.frogsBlasted += 1;
    frogCountHud.textContent = String(state.frogsBlasted);

    // Turn the blasted frog into a tumbling articulated 2D ragdoll!
    const kb = state.loadout.stats.knockback;
    spawnFrogRagdoll(frog, (smashed ? hitVx * 1.35 : hitVx) * kb, (smashed ? hitVy - 160 : hitVy) * Math.min(1.8, kb));

    addBoostCharge(smashed ? 22 : 35);
    const xpGained = awardXP(12);
    const enemyEmojis = { jungle: "🐸", ice: "⛄", desert: "🪲", swamp: "🪲" };
    const eIcon = enemyEmojis[state.loadout.map.id] || "🐸";
    addScore(
      1,
      frog.x,
      frog.y - 18,
      smashed ? `SMASH! +${xpGained} XP` : `+1 ${eIcon} +${xpGained} XP`,
      smashed ? "#74f7ff" : "#cfa8ff"
    );

    audio.playFrogPop();
    state.shakeTime = Math.max(state.shakeTime, smashed ? 0.14 : 0.08);

    // Comic purple-lime frog pop burst!
    const colors = ["#d842ff", "#9dff4d", "#ff3b6b", "#ffe666"];
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      state.particles.push({
        kind: i % 2 === 0 ? "sparkle" : "leaf",
        x: frog.x,
        y: frog.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3.5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        color: colors[i % colors.length],
        life: 0.36 + Math.random() * 0.25,
        maxLife: 0.61,
      });
    }
    state.particles.push({
      kind: "ring",
      x: frog.x,
      y: frog.y,
      vx: 0,
      vy: 0,
      size: 14,
      rot: 0,
      vrot: 0,
      color: smashed ? "#74f7ff" : "#c8ff59",
      life: 0.3,
      maxLife: 0.3,
    });
  }

  function spawnBoostBurst(x, y, count) {
    const colors = ["#74f7ff", "#ffe675", "#ffffff", "#ff9b2e"];
    for (let i = 0; i < count; i++) {
      const ang = Math.PI + (Math.random() - 0.5) * 1.4;
      const spd = 120 + Math.random() * 220;
      state.particles.push({
        kind: "sparkle",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 3,
        rot: 0,
        vrot: 0,
        color: colors[i % colors.length],
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5,
      });
    }
  }

  function attachVine() {
    if (state.mode !== "PLAYING" || state.vine.active) return;

    const m = state.monkey;
    let anchor = findBestAnchor();

    // Guaranteed responsive canopy fallback if monkey is already soaring super high
    if (!anchor) {
      anchor = {
        id: nextId++,
        x: m.x + 150,
        y: Math.min(46, m.y - 115),
      };
    }

    const dx = m.x - anchor.x;
    const dy = m.y - anchor.y;
    const dist = Math.hypot(dx, dy);

    // Always start rope at exact current distance (zero teleport/snap!),
    // then elastically reel in toward a comfortable swing arc.
    const startLen = Math.max(75, dist);
    const reelBonus = m.y > 380 || m.vy > 180 ? 55 : 22;
    const targetLen = Math.max(96, Math.min(340, startLen - reelBonus));

    state.vine.active = true;
    state.vine.anchor = anchor;
    state.vine.length = startLen;
    state.vine.targetLength = targetLen;
    state.vine.attachAnim = 0;
    state.vine.holdDuration = 0;

    // Preserve full forward momentum seamlessly into the swing tangent (zero horizontal slowdown hitch!)
    const rx = dx / (dist || 1);
    const ry = dy / (dist || 1);
    const tx = ry;
    const ty = -rx;
    const currentVx = Math.max(m.vx, getBaseSpeed());
    const desiredVt = Math.min(
      520,
      Math.max(m.vx * tx + m.vy * ty, currentVx / Math.max(0.62, tx), getBaseSpeed() * 1.18)
    );
    m.vx = tx * desiredVt;
    m.vy = ty * desiredVt;

    audio.playVineGrab();
    spawnLeafBurst(anchor.x, anchor.y, 9, true);
    state.particles.push({
      kind: "ring",
      x: anchor.x,
      y: anchor.y,
      vx: 0,
      vy: 0,
      size: 10,
      rot: 0,
      vrot: 0,
      color: "#ffe675",
      life: 0.28,
      maxLife: 0.28,
    });

    controlPill.classList.add("holding");
    controlStateText.textContent = "Swinging!";
  }

  function releaseVine(isAutoRelease = false) {
    if (!state.vine.active) return;

    const m = state.monkey;
    const holdDur = state.vine.holdDuration;
    state.vine.active = false;
    state.vine.anchor = null;

    if (isAutoRelease) {
      state.waitingForRelease = true;
    }

    // Forgiving mini-tug if player did a super quick Flappy-style tap
    if (!isAutoRelease && holdDur < 0.13 && m.vy > -120) {
      m.vy = Math.min(m.vy - 110, -210);
      m.vx = Math.max(m.vx, getBaseSpeed() * 1.04);
    }

    // Keep launch velocity energetic & controlled (prevents high-speed ceiling catapult!)
    const base = getBaseSpeed();
    const speedRatio = Math.max(1, base / BASE_SPEED_START);
    const maxUpVy = -Math.min(500, 405 * Math.pow(speedRatio, 0.28));
    const maxDownVy = 430 * Math.pow(speedRatio, 0.45);
    m.vx = Math.max(base * 0.88, Math.min(base * 1.48, m.vx));
    m.vy = Math.max(maxUpVy, Math.min(maxDownVy, m.vy));

    const speedFactor = Math.min(1, Math.hypot(m.vx, m.vy) / 480);
    audio.playRelease(speedFactor);

    // Extra sparkle burst & momentum boost charge on a juicy upward slingshot!
    if (m.vy < -175) {
      spawnLeafBurst(m.x, m.y, 6, false);
      addBoostCharge(12);
    }

    controlPill.classList.remove("holding");
    controlStateText.textContent = "Hold: Swing";
  }

  function triggerCrash(crashContext = "tree") {
    if (state.mode !== "PLAYING") return;

    // 20-Second Totem Invincibility OR Post-eject grace shield blocks all damage!
    if (state.powerups.invincible > 0 || state.monkey.invulnTimer > 0) return;

    // In Jetpack / GD-Ship Flight Mode, crashing ejects you safely back to Vine Swinging (except in Jetpack Only mode!)
    if (state.flightMode && state.gameMode !== "jetpack") {
      ejectFromFlightMode(crashContext);
      return;
    }

    // Equipped Armor Shields absorb fatal hits (no regen, tight recovery grace!)
    if (state.monkey.armorShields > 0) {
      state.monkey.armorShields -= 1;
      state.monkey.invulnTimer = 0.72 + state.loadout.stats.invulnBonus;
      state.shakeTime = 0.22;
      state.flashAlpha = 0.3;

      if (crashContext === "ground") {
        state.monkey.y = GROUND_Y - MONKEY_RADIUS - 14;
        state.monkey.vy = -275;
      } else if (crashContext === "top") {
        state.monkey.vy = 140;
      } else {
        state.monkey.vy = -205;
      }

      updateCoinAndArmorHud();
      audio.playArmorBlock();
      addPopup(state.monkey.x, state.monkey.y - 38, "🛡️ SHIELD BROKEN!", "#74f7ff", 21);
      spawnBoostBurst(state.monkey.x, state.monkey.y, 16);

      // Thorny armor shockwave blasts nearby frogs into ragdolls (Knight / Cyber / Titan)
      if (state.loadout.stats.thorns) {
        for (const f of state.frogs) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - state.monkey.x, f.y - state.monkey.y) < 135) {
            blastFrog(f, true, 420, -220);
          }
        }
      }
      return;
    }

    state.mode = "DYING";
    state.vine.active = false;
    state.vine.anchor = null;
    state.boost.active = false;
    state.boost.ringTimer = 0;
    state.shakeTime = 0.28;
    state.flashAlpha = 0.42;
    state.deathTimer = 0;

    // Dramatic comic knockback
    state.monkey.vx = -85;
    state.monkey.vy = -250;

    audio.playBonk();
    spawnLeafBurst(state.monkey.x, state.monkey.y, 18, false);
    controlPill.classList.add("hidden");
    mobileControls.classList.add("hidden");
    flightBadge.classList.add("hidden");
    armorHud.classList.add("hidden");
    boostMeterWrap.classList.add("hidden");
    btnPause.classList.add("hidden");

    shop.flushSave();
    flushHintProgress();
    hideTutorialHint();
    if (state.score > bestScore) {
      bestScore = state.score;
      state.isNewBest = true;
      saveBestScore(bestScore);
      bestScoreHud.textContent = String(bestScore);
    }
  }

  function showGameOver() {
    state.mode = "GAMEOVER";
    finalScoreEl.textContent = String(state.score);
    finalBestEl.textContent = String(bestScore);
    if (finalXpEl) finalXpEl.textContent = `+${state.xpEarnedRun}`;
    finalCoinsEl.textContent = `+${state.coinsEarnedRun}`;
    newBestBanner.classList.toggle("hidden", !state.isNewBest);

    // Assign medal
    medalBadge.className = "medal-badge";
    if (state.score >= 50) {
      medalBadge.classList.add("medal-emerald");
      medalEmoji.textContent = "💎";
      medalName.textContent = "Emerald Legend";
    } else if (state.score >= 30) {
      medalBadge.classList.add("medal-gold");
      medalEmoji.textContent = "🥇";
      medalName.textContent = "Golden Monkey";
    } else if (state.score >= 15) {
      medalBadge.classList.add("medal-silver");
      medalEmoji.textContent = "🥈";
      medalName.textContent = "Silver Canopy";
    } else if (state.score >= 5) {
      medalBadge.classList.add("medal-bronze");
      medalEmoji.textContent = "🥉";
      medalName.textContent = "Bronze Vine";
    } else {
      medalBadge.classList.add("medal-none");
      medalEmoji.textContent = "🌿";
      medalName.textContent = "Jungle Sprout";
    }

    gameoverOverlay.classList.remove("hidden");
    if (state.isNewBest && state.score > 0) {
      audio.playNewBest();
    }
  }

  function spawnLeafBurst(x, y, count, includeGold) {
    const colors = includeGold
      ? ["#6be081", "#3ca84f", "#ffe375", "#a4f07a"]
      : ["#5ed16b", "#2e8f42", "#9be86f", "#ffd766"];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 190;
      const isSparkle = includeGold && i % 3 === 0;
      state.particles.push({
        kind: isSparkle ? "sparkle" : "leaf",
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: isSparkle ? 3 + Math.random() * 2.5 : 5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function addPopup(x, y, text, color = "#ffe675", size = 22) {
    if (state.popups.length >= MAX_POPUPS) {
      const oldest = state.popups.shift();
      oldest.x = x;
      oldest.y = y;
      oldest.text = text;
      oldest.color = color;
      oldest.size = size;
      oldest.life = 0.78;
      oldest.maxLife = 0.78;
      state.popups.push(oldest);
      return;
    }
    state.popups.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  function showBiomeToast(name) {
    biomeToast.textContent = name;
    biomeToast.classList.remove("hidden");
    clearTimeout(showBiomeToast._timer);
    showBiomeToast._timer = setTimeout(() => {
      biomeToast.classList.add("hidden");
    }, 2650);
  }

  function circleIntersectsRect(cx, cy, r, rx, ry, rw, rh) {
    if (rw <= 0 || rh <= 0) return false;
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function stepPhysics(dt) {
    state.time += dt;

    // Smooth biome transition
    state.biomeProgress += (state.targetBiomeProgress - state.biomeProgress) * Math.min(1, dt * 1.4);

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.6);

    updateParticlesAndPopups(dt);
    updateRagdolls(dt);

    if (state.mode === "READY") {
      // Gentle scenic idle glide in the sunlit jungle
      const idleSpeed = 85;
      state.monkey.x += idleSpeed * dt;
      state.monkey.y = 285 + Math.sin(state.time * 2.7) * 18;
      state.monkey.angle = Math.cos(state.time * 2.7) * 0.1;
      state.cameraX = state.monkey.x - Math.min(240, renderer.viewWidth * 0.28);

      // Keep ready scene clear of trees ahead while keeping canopy anchors flowing overhead
      if (state.trees.length > 0 && state.trees[0].x - state.monkey.x < 380) {
        const shift = 420;
        for (const t of state.trees) t.x += shift;
        for (const b of state.bananas) b.x += shift;
        for (const f of state.frogs) f.x += shift;
        for (const r of state.speedRings) r.x += shift;
        for (const tot of state.totems) tot.x += shift;
        for (const sv of state.swampVines) {
          sv.x += shift;
          if (sv.armTipX !== undefined) sv.armTipX += shift;
        }
        state.nextTreeX += shift;
      }
      const lastAnchor = state.anchors[state.anchors.length - 1];
      const aheadLimit = state.monkey.x + 520;
      if (!lastAnchor || lastAnchor.x < aheadLimit) {
        const nextAx = lastAnchor ? Math.max(lastAnchor.x + 155, state.monkey.x + 140) : state.monkey.x + 150;
        addAnchor(nextAx, 50 + Math.random() * 20);
      }
      // Also ensure an anchor exists in the sweet spot before the first tree
      if (!findBestAnchor()) {
        addAnchor(state.monkey.x + 155, 56);
      }
      ensureWorldGenerated();
      state.previewAnchor = findBestAnchor();
      return;
    }

    if (state.mode === "DYING") {
      state.deathTimer += dt;
      const m = state.monkey;
      m.vy += GRAVITY * 1.15 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.angle += 7.5 * dt;

      if (m.y >= GROUND_Y - MONKEY_RADIUS) {
        m.y = GROUND_Y - MONKEY_RADIUS;
        m.vy = 0;
        m.vx *= 0.85;
      }

      if (state.deathTimer >= 0.72) {
        showGameOver();
      }
      return;
    }

    if (state.mode !== "PLAYING") return;

    const m = state.monkey;
    const v = state.vine;
    const baseSpeed = getBaseSpeed();

    // Handle 1.0-second Slow-Mo + Camera Shake Biome Rotation in Endless Mode!
    if (state.biomeTransition.active) {
      state.biomeTransition.timer -= dt;
      const progress = 1 - Math.max(0, state.biomeTransition.timer) / state.biomeTransition.duration;
      let timeScale = 0.24;
      if (progress < 0.2) {
        const k = progress / 0.2;
        timeScale = 1.0 - 0.76 * (k * k * (3 - 2 * k));
      } else if (progress > 0.72) {
        const k = (progress - 0.72) / 0.28;
        timeScale = 0.24 + 0.76 * (k * k * (3 - 2 * k));
      }
      // Keep camera shaking & monkey protected during the 1-second biome quake
      state.shakeTime = Math.max(state.shakeTime, 0.24);
      m.invulnTimer = Math.max(m.invulnTimer, 0.45);

      if (progress >= 0.45 && !state.biomeTransition.swapped) {
        state.biomeTransition.swapped = true;
        state.endlessBiomeIdx = state.biomeTransition.nextIdx;
        const nextMap = state.biomeTransition.nextMap;
        state.loadout.map = nextMap;
        applyBiomeTheme(nextMap);
        state.flashAlpha = 0.52;
        if (nextMap.id !== "swamp") {
          state.swampVines = [];
        }
        spawnBoostBurst(m.x, m.y, 18);
        state.totemBanner = {
          timer: 1.65,
          duration: 1.65,
          title: `${nextMap.icon} ${nextMap.name.toUpperCase()}!`,
          subtitle: `Pole ${state.treesPassed} · Next biome in 50 poles`,
        };
        audio.playFlightEnter();
      }

      if (state.biomeTransition.timer <= 0) {
        state.biomeTransition.active = false;
        state.biomeTransition.timer = 0;
      }
      dt = dt * timeScale;
    }

    // Handle 2.0-second Slow-Down -> Resume-Speed Flight Transformation Buffer!
    let simDt = dt;
    if (state.flightTransition.active) {
      state.flightTransition.timer -= dt;
      const progress = 1 - Math.max(0, state.flightTransition.timer) / state.flightTransition.duration;
      // Smooth slow-mo curve: 1.0 -> 0.22 slow-mo during transform -> smoothly ramps back to 1.0!
      let timeScale = 0.22;
      if (progress < 0.22) {
        const k = progress / 0.22;
        timeScale = 1.0 - 0.78 * (k * k * (3 - 2 * k));
      } else if (progress > 0.72) {
        const k = (progress - 0.72) / 0.28;
        timeScale = 0.22 + 0.78 * (k * k * (3 - 2 * k));
      }
      simDt = dt * timeScale;

      // Keep monkey hovering safely & smoothly during the 2-second animation buffer
      m.invulnTimer = Math.max(m.invulnTimer, 0.3);
      m.vy += (285 - m.y) * 2.2 * dt;
      m.vy *= Math.pow(0.08, dt);
      m.vx += (baseSpeed * 1.25 - m.vx) * 2.5 * dt;
      m.x += m.vx * simDt;
      m.y = Math.max(CEILING_Y + 24, Math.min(GROUND_Y - 50, m.y + m.vy * dt));
      m.angle += (0 - m.angle) * Math.min(1, dt * 8);

      const desiredAnchorX = Math.min(270, renderer.viewWidth * 0.27);
      state.cameraX = m.x - desiredAnchorX;
      ensureWorldGenerated();

      if (state.flightTransition.timer <= 0) {
        finishFlightTransition();
      }
      return;
    }

    // Cooldowns, invulnerability, totem power-ups, machete & gun animations
    if (state.shootCooldown > 0) state.shootCooldown = Math.max(0, state.shootCooldown - dt);
    if (state.slashCooldown > 0) state.slashCooldown = Math.max(0, state.slashCooldown - dt);
    if (m.gunRecoil > 0) m.gunRecoil = Math.max(0, m.gunRecoil - dt * 6.5);
    if (m.muzzleFlash > 0) m.muzzleFlash = Math.max(0, m.muzzleFlash - dt);
    if (m.slashTimer > 0) m.slashTimer = Math.max(0, m.slashTimer - dt);
    if (m.invulnTimer > 0) m.invulnTimer = Math.max(0, m.invulnTimer - dt);
    if (state.totemBanner.timer > 0) state.totemBanner.timer = Math.max(0, state.totemBanner.timer - dt);
    if (state.hint.timer > 0) {
      state.hint.timer = Math.max(0, state.hint.timer - dt);
      if (state.hint.timer === 0) hideTutorialHint();
    }
    // Contextual first-time / early-run hints for Hold-to-Slow-Mo & Full-Auto SMG
    if (state.boost.charge >= 55 && !state.boost.active && state.score >= 3 && !hintProgress.seen.boost_tip) {
      showTutorialHint(
        "boost_tip",
        "⏳",
        isTouchDevice ? "HOLD SLOW-MO FOR BULLET TIME!" : "HOLD SHIFT FOR SLOW-MO!",
        "Slow world time to dodge tight gaps, aim shots & counter fast OP gear!",
        4.2
      );
    } else if (
      (state.loadout.gun.stats.autoFire || state.powerups.fullAuto > 0) &&
      !hintProgress.seen.full_auto_tip
    ) {
      showTutorialHint(
        "full_auto_tip",
        "🔥",
        "FULL-AUTO UNLOCKED!",
        isTouchDevice ? "Hold SHOOT to spray rapid-fire shots!" : "Hold F or Click to fire full-auto!",
        3.8
      );
    }
    if (state.shootHudFlash > 0) {
      state.shootHudFlash = Math.max(0, state.shootHudFlash - dt);
      if (state.shootHudFlash === 0) controlPill.classList.remove("shooting");
    }
    if (state.slashHudFlash > 0) {
      state.slashHudFlash = Math.max(0, state.slashHudFlash - dt);
      if (state.slashHudFlash === 0) controlPill.classList.remove("slicing");
    }

    // Tick active Totem Power-Up timers
    if (state.powerups.fullAuto > 0) state.powerups.fullAuto = Math.max(0, state.powerups.fullAuto - dt);
    if (state.powerups.autoAim > 0) state.powerups.autoAim = Math.max(0, state.powerups.autoAim - dt);
    if (state.powerups.invincible > 0) state.powerups.invincible = Math.max(0, state.powerups.invincible - dt);
    if (state.powerups.companion > 0) {
      state.powerups.companion = Math.max(0, state.powerups.companion - dt);
      if (state.powerups.companion <= 0) state.companion.active = false;
    }

    // Update Companion Sidekick Monkey (hovers smoothly & shoots enemies automatically!)
    if (state.companion.active) {
      const comp = state.companion;
      const targetX = m.x - 42;
      const targetY = Math.max(54, Math.min(GROUND_Y - 46, m.y - 44 + Math.sin(state.time * 5.2) * 14));
      comp.x += (targetX - comp.x) * Math.min(1, dt * 10);
      comp.y += (targetY - comp.y) * Math.min(1, dt * 9);
      comp.angle = Math.max(-0.4, Math.min(0.4, (targetY - comp.y) * 0.012));
      if (comp.muzzleFlash > 0) comp.muzzleFlash = Math.max(0, comp.muzzleFlash - dt);
      if (comp.shootCooldown > 0) comp.shootCooldown = Math.max(0, comp.shootCooldown - dt);

      const cTarget = findAutoAimTarget(comp.x, comp.y, 680);
      if (cTarget) {
        comp.aimAngle = Math.atan2(cTarget.y - comp.y, cTarget.x - comp.x);
        if (comp.shootCooldown <= 0) {
          comp.shootCooldown = 0.48;
          comp.muzzleFlash = 0.07;
          const bSpeed = 960;
          state.bullets.push({
            x: comp.x + Math.cos(comp.aimAngle) * 16,
            y: comp.y + Math.sin(comp.aimAngle) * 16,
            vx: Math.cos(comp.aimAngle) * bSpeed,
            vy: Math.sin(comp.aimAngle) * bSpeed,
            speed: bSpeed,
            life: 1.0,
            style: "companion",
            pierce: false,
            explosive: 0,
            knockback: 1.25,
            homing: true,
            targetRef: cTarget.ref,
            hitIds: [],
          });
          audio.playCompanionShoot();
        }
      } else {
        comp.aimAngle += (0 - comp.aimAngle) * Math.min(1, dt * 8);
      }
    }

    // Live gun aiming orientation
    const desiredAim = computeAimAngle(state.aim.hasPointer);
    m.aimAngle += (desiredAim - m.aimAngle) * Math.min(1, dt * 16);

    // Full-auto firing when Twin Coconut SMG OR Full-Auto Totem is active!
    if (
      state.shootHeld &&
      (state.loadout.gun.stats.autoFire || state.powerups.fullAuto > 0) &&
      state.shootCooldown <= 0
    ) {
      fireGun(state.aim.hasPointer);
    }

    // Hold-to-Slow-Mo (Bullet Time): drains while SHIFT is held (~2.5s full bar), recharges when released!
    if (state.boost.ringTimer > 0) {
      state.boost.ringTimer = Math.max(0, state.boost.ringTimer - dt);
    }
    const wantSlowMo = state.boostHeld && (state.boost.active ? state.boost.charge > 0 : state.boost.charge >= 8);
    if (wantSlowMo) {
      if (!state.boost.active) {
        state.boost.active = true;
        audio.playBoostStart();
      }
      state.boost.charge = Math.max(0, state.boost.charge - 40 * state.loadout.stats.boostDrainMult * dt);
      if (state.boost.charge <= 0) {
        state.boost.active = false;
      }
    } else {
      state.boost.active = false;
      // Gentle passive trickle charge
      state.boost.charge = Math.min(100, state.boost.charge + 4.5 * state.loadout.stats.boostChargeMult * dt);
    }

    // Smoothly ease world time scale to 0.40x during Slow-Mo (weapons/machete/aiming above stay 1.0x snappy!)
    const targetSlowScale = state.boost.active ? 0.4 : 1.0;
    state.boost.timeScale += (targetSlowScale - state.boost.timeScale) * Math.min(1, dt * 16);
    dt = dt * state.boost.timeScale;

    const speedRatio = Math.max(1, baseSpeed / BASE_SPEED_START);
    const dynamicGravity = GRAVITY * Math.pow(speedRatio, 1.2);

    const effectiveSpeed = state.flightMode ? baseSpeed * 1.28 : baseSpeed;

    if (state.flightMode) {
      // === GEOMETRY DASH SHIP / JETPACK JOYRIDE FLIGHT PHYSICS ===
      // Constant, crisp Jetpack gravity & thrust regardless of speed!
      if (state.inputHeld) {
        m.vy -= 1480 * dt;
        // Jetpack exhaust flame embers streaming downward-left
        if (Math.random() < 0.65) {
          state.particles.push({
            kind: "sparkle",
            x: m.x - 20 + (Math.random() - 0.5) * 6,
            y: m.y + 6 + (Math.random() - 0.5) * 6,
            vx: -140 - Math.random() * 120,
            vy: 90 + Math.random() * 130,
            size: 2.6 + Math.random() * 2.8,
            rot: 0,
            vrot: 0,
            color: Math.random() < 0.45 ? "#9efcff" : Math.random() < 0.7 ? "#ffaa33" : "#ff5e2b",
            life: 0.22,
            maxLife: 0.22,
          });
        }
      } else {
        m.vy += 1180 * dt;
      }

      // Smooth controllable vertical speed cap (classic GD ship / Jetpack Joyride precision!)
      m.vy = Math.max(-360, Math.min(360, m.vy));
      m.vx += (effectiveSpeed - m.vx) * 5.2 * dt;

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Plane/Ship pitch tilts cleanly with climb/dive!
      const targetAngle = Math.max(-0.58, Math.min(0.58, Math.atan2(m.vy, Math.max(160, m.vx)) * 0.85));
      m.angle += (targetAngle - m.angle) * Math.min(1, dt * 15);
    } else {
      // === VINE SWINGING & GLIDING PHYSICS ===
      // If player is holding input and not waiting for release after an auto-release, stay swinging
      if (state.inputHeld && !state.waitingForRelease && !v.active) {
        attachVine();
      }

      if (v.active && v.anchor) {
        v.attachAnim += dt;
        v.holdDuration += dt;

        const ax = v.anchor.x;
        const ay = v.anchor.y;

        // Apply speed-scaled gravity
        m.vy += dynamicGravity * dt;

        // Compute current radial & forward tangent vectors
        let dx = m.x - ax;
        let dy = m.y - ay;
        let dist = Math.hypot(dx, dy) || 1;
        let rx = dx / dist;
        let ry = dy / dist;
        let tx = ry; // Forward right-and-up swing tangent in +y down coords
        let ty = -rx;

        // Rhythmic monkey swing pump scaled by current cruise speed & Swing Strength!
        const swingAngle = Math.atan2(dx, dy);
        const vt = m.vx * tx + m.vy * ty;
        const strength = state.loadout.stats.swingStrength;
        const minVt = effectiveSpeed * 1.15 * Math.min(1.22, strength);
        if (vt < minVt) {
          const pumpAccel = 780 * strength;
          m.vx += tx * pumpAccel * dt;
          m.vy += ty * pumpAccel * dt;
        } else if (Math.abs(swingAngle) < 0.58 && vt < effectiveSpeed * 1.75 * strength) {
          // Subtle extra kick through the bottom of the arc
          m.vx += tx * 155 * strength * dt;
          m.vy += ty * 155 * strength * dt;
        }

        // Cap extreme tangential speed proportionally to current speed tier
        const maxVt = Math.max(440, effectiveSpeed * 1.95);
        const newVt = m.vx * tx + m.vy * ty;
        if (newVt > maxVt) {
          const excess = newVt - maxVt;
          m.vx -= tx * excess;
          m.vy -= ty * excess;
        }

        // Smooth elastic reel-in toward comfortable swing arc (faster when catching a deep dive)
        if (v.length > v.targetLength) {
          const reelSpeed = v.length > 355 ? 290 : 175;
          v.length = Math.max(v.targetLength, v.length - reelSpeed * dt);
        }

        // Integrate position
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        // Enforce taut vine constraint on circle of radius v.length
        dx = m.x - ax;
        dy = m.y - ay;
        dist = Math.hypot(dx, dy) || 1;
        rx = dx / dist;
        ry = dy / dist;

        m.x = ax + rx * v.length;
        m.y = ay + ry * v.length;

        // Remove radial velocity component
        const vr = m.vx * rx + m.vy * ry;
        m.vx -= vr * rx;
        m.vy -= vr * ry;

        // Smooth dynamic swing tilt
        const targetAngle = Math.max(-0.72, Math.min(0.68, Math.atan2(m.vy, Math.max(80, m.vx)) * 0.72));
        m.angle += (targetAngle - m.angle) * Math.min(1, dt * 14);

        // Auto-release safely before swinging backwards or hitting upper canopy
        const updatedAngle = Math.atan2(m.x - ax, m.y - ay);
        if (updatedAngle > 1.08 || m.y < CEILING_Y + 24) {
          releaseVine(true);
        }
      } else {
        // Free-flight soaring / gliding with speed-scaled gravity so arcs stay crisp at high speed!
        m.vy += dynamicGravity * dt;

        // Wing-glider air cushion scales with speed so descending stays crisp & controllable
        const glideFloor = 240 * Math.pow(speedRatio, 0.5);
        const maxFall = 430 * Math.pow(speedRatio, 0.5);
        if (m.vy > glideFloor) {
          m.vy -= (m.vy - glideFloor) * 3.1 * dt;
        }
        if (m.vy > maxFall) m.vy = maxFall;

        // Ease horizontal slingshot burst smoothly back toward cruise speed
        m.vx += (baseSpeed - m.vx) * 2.2 * dt;

        m.x += m.vx * dt;
        m.y += m.vy * dt;

        const targetAngle = Math.max(-0.65, Math.min(0.75, Math.atan2(m.vy, Math.max(120, m.vx)) * 0.72));
        m.angle += (targetAngle - m.angle) * Math.min(1, dt * 10);
      }
    }

    // Soft ceiling slide (just like classic Flappy Bird — sky doesn't kill you)
    if (m.y < CEILING_Y) {
      m.y = CEILING_Y;
      if (m.vy < 0) m.vy = 0;
    }

    // Update speed/glide ribbon trail evenly (zero timer-beat gaps, zero allocations once full!)
    state.trailTimer += dt;
    if (state.trailTimer >= 0.016) {
      state.trailTimer -= 0.016;
      if (m.trail.length >= 14) {
        const pt = m.trail.shift();
        pt.x = m.x - 10;
        pt.y = m.y;
        m.trail.push(pt);
      } else {
        m.trail.push({ x: m.x - 10, y: m.y });
      }
    }

    // Smooth camera anchor (keeps monkey at ~27% from left edge so upcoming trees are crystal clear)
    const desiredAnchorX = Math.min(270, renderer.viewWidth * 0.27);
    state.cameraX = m.x - desiredAnchorX;

    ensureWorldGenerated();
    state.previewAnchor = findBestAnchor();

    // Check Ground Collision
    if (m.y + MONKEY_RADIUS >= GROUND_Y) {
      m.y = GROUND_Y - MONKEY_RADIUS;
      if (state.powerups.invincible > 0 || m.invulnTimer > 0) {
        m.vy = -220;
      } else {
        triggerCrash("ground");
        if (state.mode !== "PLAYING") return;
      }
    }

    // Check Tree Collisions & Scoring (crisp hitboxes matching visible bark & branch caps!)
    for (const tree of state.trees) {
      const topH = tree.gapY - tree.gapH / 2;
      const botY = tree.gapY + tree.gapH / 2;

      const hitTop =
        circleIntersectsRect(m.x, m.y, MONKEY_RADIUS, tree.x, -80, tree.width, topH + 80) ||
        circleIntersectsRect(m.x, m.y, MONKEY_RADIUS, tree.x - 6, topH - 22, tree.width + 12, 23);

      const hitBot =
        circleIntersectsRect(m.x, m.y, MONKEY_RADIUS, tree.x, botY + 20, tree.width, GROUND_Y - (botY + 20)) ||
        circleIntersectsRect(m.x, m.y, MONKEY_RADIUS, tree.x - 7, botY - 1, tree.width + 14, 24);

      if (hitTop || hitBot) {
        triggerCrash(hitTop ? "top" : "bot");
        if (state.mode !== "PLAYING") return;
      }

      // Score increment + XP earned when monkey clears tree center!
      if (!tree.passed && m.x > tree.x + tree.width * 0.5) {
        tree.passed = true;
        state.treesPassed += 1;
        audio.playScore(state.score + 1);
        const xpGained = awardXP(5);
        addScore(1, m.x + 12, m.y - 34, `+1 · +${xpGained} XP`, "#d9b8ff");

        // Endless Mode: rotate to the next biome every 50 poles passed with 1s slow-mo + camera shake!
        if (
          state.gameMode === "endless" &&
          state.treesPassed > 0 &&
          state.treesPassed % 50 === 0 &&
          !state.biomeTransition.active
        ) {
          const nextIdx = (state.endlessBiomeIdx + 1) % window.MAP_CATALOG.length;
          const nextMap = window.MAP_CATALOG[nextIdx];
          state.biomeTransition = {
            active: true,
            timer: 1.0,
            duration: 1.0,
            swapped: false,
            nextIdx,
            nextMap,
          };
          state.shakeTime = 0.28;
          audio.playFlightTransform();
          addPopup(m.x, m.y - 44, "🌀 BIOME SHIFT!", "#74f7ff", 24);
        }
      }
    }

    // Update Living Avatar-style Swamp Monsters (erupt out of the bog & lunge vine arms up at you!)
    for (const sv of state.swampVines) {
      if (sv.sliced) {
        // Recoil & sink back into the bog while severed vine arm tumbles away!
        sv.rise = Math.max(0, (sv.rise || 0) - dt * 2.1);
        if (sv.cutAlpha > 0) {
          sv.cutVy += 640 * dt;
          sv.cutX += sv.cutVx * dt;
          sv.cutY += sv.cutVy * dt;
          sv.cutRot += 6.2 * dt;
          sv.cutAlpha = Math.max(0, sv.cutAlpha - dt * 1.35);
        }
        continue;
      }

      const distAhead = sv.x - m.x;
      if (distAhead < 500 && distAhead > -120) {
        if (!sv.erupted) {
          sv.erupted = true;
          spawnLeafBurst(sv.x, GROUND_Y - 10, 8, false);
          showTutorialHint(
            "swamp_machete",
            "🔪",
            isTouchDevice ? "TAP SLICE FOR MACHETE!" : "PRESS C TO SLICE VINES!",
            "A Swamp Monster is lunging — swipe your Machete to chop its vine arm!",
            4.5
          );
        }
        // Surge upward out of the floor!
        sv.rise = Math.min(1, (sv.rise || 0) + dt * 2.8);

        // Actively reach & lunge dark-green vine tentacle arm up toward the monkey's altitude!
        const targetTipY = Math.max(115, Math.min(GROUND_Y - 115, m.y - 6));
        const leanAhead = Math.max(-18, Math.min(54, distAhead * 0.16));
        const targetTipX = sv.x - leanAhead;
        const reachRate = Math.min(1, dt * (distAhead < 240 ? 6.5 : 4.2));
        sv.armTipX += (targetTipX - sv.armTipX) * reachRate;
        sv.armTipY += (targetTipY - sv.armTipY) * reachRate;
      }

      // Check collision against active reaching vine arm + monster torso
      if (sv.rise > 0.15) {
        const hitArm =
          Math.hypot(m.x - sv.armTipX, m.y - sv.armTipY) < MONKEY_RADIUS + 14 ||
          circleIntersectsRect(
            m.x,
            m.y,
            MONKEY_RADIUS,
            Math.min(sv.x, sv.armTipX) - 9,
            sv.armTipY,
            Math.abs(sv.x - sv.armTipX) + 18,
            GROUND_Y - sv.armTipY
          );
        if (hitArm) {
          if (state.powerups.invincible > 0 || m.slashTimer > 0) {
            sliceSwampVine(sv);
            audio.playVineSlice();
          } else {
            triggerCrash("bot");
            if (state.mode !== "PLAYING") return;
          }
        }
      }
    }

    // Update Flight / Boost Portal Rings
    for (const ring of state.speedRings) {
      if (ring.triggered) continue;
      if (!hintProgress.seen.flight_ring && ring.x - m.x < 480 && ring.x - m.x > 80) {
        showTutorialHint(
          "flight_ring",
          "🌀",
          "FLIGHT PORTAL AHEAD!",
          "Swing through the glowing ring to enter Jetpack Ship Flight Mode!",
          4.0
        );
      }
      const dx = (m.x - ring.x) / (ring.radius * 0.72);
      const dy = (m.y - ring.y) / (ring.radius * 1.08);
      if (dx * dx + dy * dy <= 1) {
        ring.triggered = true;
        enterFlightMode();
        state.particles.push({
          kind: "ring",
          x: ring.x,
          y: ring.y,
          vx: 0,
          vy: 0,
          size: 30,
          rot: 0,
          vrot: 0,
          color: "#6ef8ff",
          life: 0.38,
          maxLife: 0.38,
        });
      }
    }

    // Check Legendary Golden Totem Pickups!
    for (const totem of state.totems) {
      if (totem.collected) continue;
      if (!hintProgress.seen.powerup_totem && totem.x - m.x < 480 && totem.x - m.x > 60) {
        showTutorialHint(
          "powerup_totem",
          "🗿",
          "POWER-UP TOTEM AHEAD!",
          "Grab it for a random power: Full-Auto, Auto-Aim, Shield, Invincible, or Sidekick!",
          4.4
        );
      }
      if (Math.hypot(m.x - totem.x, m.y - totem.y) < MONKEY_RADIUS + 26) {
        totem.collected = true;
        activateRandomTotemPowerup(totem.x, totem.y);
      }
    }

    // Update Evil Tree Frogs (movement, venom spitting, and monkey contact)
    for (const frog of state.frogs) {
      if (!frog.alive) continue;

      if (frog.kind === "hopper") {
        // Bouncy frog hop arc between branches
        const cycle = Math.abs(Math.sin(state.time * frog.speed + frog.phase));
        frog.y = frog.baseY - cycle * frog.amp;
      } else {
        frog.y = frog.baseY + Math.sin(state.time * frog.speed + frog.phase) * frog.amp;
      }

      // Contextual hint the first time an enemy appears ahead!
      if (!hintProgress.seen.shoot_enemy && frog.x - m.x < 460 && frog.x - m.x > 60) {
        showTutorialHint(
          "shoot_enemy",
          "🔫",
          isTouchDevice ? "TAP SHOOT AT ENEMIES!" : "CLICK OR PRESS F TO SHOOT!",
          "Blast enemies for +1 score, bonus XP & Boost energy!",
          4.0
        );
      }

      // Spitter frog telegraphs & spits a slow venom orb when monkey approaches
      if (frog.kind === "spitter") {
        const distAhead = frog.x - m.x;
        if (distAhead > 110 && distAhead < 560) {
          frog.spitCooldown -= dt;
          frog.charging = frog.spitCooldown < 0.45 ? 1 - Math.max(0, frog.spitCooldown) / 0.45 : 0;
          if (frog.spitCooldown <= 0) {
            frog.spitCooldown = 2.05;
            frog.charging = 0;
            const ang = Math.atan2(m.y - frog.y, m.x - frog.x);
            // Clamp spit angle mostly leftward so it stays readable & fair
            const clampedVy = Math.max(-135, Math.min(135, Math.sin(ang) * 240));
            state.venomOrbs.push({
              x: frog.x - 16,
              y: frog.y + 2,
              vx: -230,
              vy: clampedVy,
              life: 3.2,
            });
            audio.playFrogSpit();
          }
        } else {
          frog.charging = 0;
        }
      }

      // Monkey vs Evil Tree Frog collision
      const dFrog = Math.hypot(m.x - frog.x, m.y - frog.y);
      if (dFrog < MONKEY_RADIUS + 16) {
        if (state.powerups.invincible > 0) {
          blastFrog(frog, true, m.vx, m.vy);
        } else if (state.flightMode) {
          blastFrog(frog, true, m.vx, m.vy);
          triggerCrash("frog");
        } else {
          triggerCrash("frog");
          if (state.mode !== "PLAYING") return;
        }
      }
    }

    // Update Blaster Bullets (with 100% accuracy homing guidance during Auto-Aim / Companion!)
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.life -= dt;

      if (b.homing && b.targetRef) {
        const tgt = b.targetRef;
        const stillValid = tgt.alive !== undefined ? tgt.alive : state.venomOrbs.includes(tgt);
        if (stillValid) {
          const ang = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          const spd = b.speed || Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.life <= 0 || b.y < -30 || b.y > GROUND_Y) {
        state.bullets.splice(i, 1);
        continue;
      }

      // Check Bullet vs Evil Tree Frogs (supports piercing Railgun & explosive Dragon Launcher!)
      let bulletConsumed = false;
      for (const frog of state.frogs) {
        if (!frog.alive) continue;
        if (b.hitIds && b.hitIds.includes(frog.id)) continue;
        if (Math.hypot(b.x - frog.x, b.y - frog.y) < 26) {
          if (b.explosive > 0) {
            triggerDragonSplash(b.x, b.y, b.explosive, b.knockback || 1.8);
            bulletConsumed = true;
            break;
          }
          blastFrog(frog, false, b.vx * (b.knockback || 1), b.vy * (b.knockback || 1));
          if (b.pierce) {
            b.hitIds.push(frog.id);
          } else {
            bulletConsumed = true;
            break;
          }
        }
      }
      if (bulletConsumed) {
        state.bullets.splice(i, 1);
        continue;
      }

      // Bullets can shoot down Venom Orbs mid-air!
      for (let j = state.venomOrbs.length - 1; j >= 0; j--) {
        const orb = state.venomOrbs[j];
        if (Math.hypot(b.x - orb.x, b.y - orb.y) < 18) {
          state.venomOrbs.splice(j, 1);
          addBoostCharge(12);
          spawnLeafBurst(orb.x, orb.y, 7, true);
          addPopup(orb.x, orb.y - 10, "ZAP!", "#c8ff59", 17);
          if (b.explosive > 0) {
            triggerDragonSplash(orb.x, orb.y, b.explosive, b.knockback || 1.8);
            bulletConsumed = true;
            break;
          }
          if (!b.pierce) {
            bulletConsumed = true;
            break;
          }
        }
      }
      if (bulletConsumed) {
        state.bullets.splice(i, 1);
        continue;
      }

      // Stop regular bullets on solid tree trunks & caps (homing 100% Auto-Aim bolts weave cleanly to target!)
      if (!b.homing) {
        for (const tree of state.trees) {
          const topH = tree.gapY - tree.gapH / 2;
          const botY = tree.gapY + tree.gapH / 2;
          if (
            circleIntersectsRect(b.x, b.y, 4, tree.x, -80, tree.width, topH + 80) ||
            circleIntersectsRect(b.x, b.y, 4, tree.x - 6, topH - 22, tree.width + 12, 23) ||
            circleIntersectsRect(b.x, b.y, 4, tree.x, botY + 20, tree.width, GROUND_Y - (botY + 20)) ||
            circleIntersectsRect(b.x, b.y, 4, tree.x - 7, botY - 1, tree.width + 14, 24)
          ) {
            if (b.explosive > 0) {
              triggerDragonSplash(b.x, b.y, b.explosive, b.knockback || 1.8);
            } else {
              spawnLeafBurst(b.x, b.y, 4, false);
            }
            bulletConsumed = true;
            break;
          }
        }
      }
      if (bulletConsumed) {
        state.bullets.splice(i, 1);
      }
    }

    // Update Frog Venom Orbs
    for (let i = state.venomOrbs.length - 1; i >= 0; i--) {
      const orb = state.venomOrbs[i];
      orb.life -= dt;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;

      if (orb.life <= 0 || orb.x < state.cameraX - 60 || orb.y > GROUND_Y || orb.y < 0) {
        state.venomOrbs.splice(i, 1);
        continue;
      }

      if (Math.hypot(m.x - orb.x, m.y - orb.y) < MONKEY_RADIUS + 7) {
        if (state.powerups.invincible > 0) {
          state.venomOrbs.splice(i, 1);
          spawnBoostBurst(orb.x, orb.y, 8);
        } else {
          state.venomOrbs.splice(i, 1);
          triggerCrash("orb");
          if (state.mode !== "PLAYING") return;
        }
      }
    }

    // Check Biome Currency Pickups (Bananas / Snowflakes / Water Drops / Gold Coins!)
    const currIcon = state.loadout.map.currencyIcon;
    for (const b of state.bananas) {
      if (b.collected) continue;
      const dist = Math.hypot(m.x - b.x, m.y - b.y);
      if (dist < MONKEY_RADIUS + 20) {
        b.collected = true;
        state.bananasCollected += 1;
        addBoostCharge(22);
        const c = awardCurrency(5);
        audio.playBanana();
        spawnLeafBurst(b.x, b.y, 10, true);
        addPopup(b.x, b.y - 16, `+${c} ${currIcon}`, "#ffe675", 20);
      }
    }
  }

  function updateParticlesAndPopups(dt) {
    if (state.particles.length > MAX_PARTICLES) {
      state.particles.length = MAX_PARTICLES;
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = state.particles.pop();
        if (i < state.particles.length) state.particles[i] = last;
        continue;
      }
      if (p.kind !== "ring") {
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) {
        const last = state.popups.pop();
        if (i < state.popups.length) state.popups[i] = last;
      }
    }
  }

  // --- Input Handling (Spacebar Hold/Release + Mouse/Touch Hold/Release) ---
  function handleHoldStart(fromCanvasOrKey = true) {
    if (state.shopOpen || state.modesOpen || state.prestigeOpen) return;
    audio.ensureContext();
    state.inputHeld = true;
    state.waitingForRelease = false;
    touchSwingBtn.classList.add("active");

    if (state.mode === "READY") {
      startGame(fromCanvasOrKey);
      return;
    }

    if (state.mode === "GAMEOVER") {
      resetWorld(false);
      if (!state.flightMode) attachVine();
      return;
    }

    if (state.mode === "PLAYING") {
      if (state.flightMode) {
        controlPill.classList.add("holding");
        controlStateText.textContent = "Flying Up!";
      } else {
        attachVine();
      }
    }
  }

  function handleHoldEnd() {
    state.inputHeld = false;
    state.waitingForRelease = false;
    touchSwingBtn.classList.remove("active");
    if (state.mode === "PLAYING") {
      if (state.flightMode) {
        controlPill.classList.remove("holding");
        controlStateText.textContent = "Hold: Fly Up";
      } else {
        releaseVine(false);
      }
    }
  }

  function togglePause() {
    if (state.mode === "PLAYING") {
      state.mode = "PAUSED";
      state.inputHeld = false;
      releaseVine(false);
      pauseOverlay.classList.remove("hidden");
      pauseIcon.textContent = "▶";
    } else if (state.mode === "PAUSED") {
      state.mode = "PLAYING";
      pauseOverlay.classList.add("hidden");
      pauseIcon.textContent = "❚❚";
    }
  }

  // --- In-Game Biome Store & Map Discovery Controller ---
  function openShop(initialTab = null) {
    if (initialTab) shop.activeTab = initialTab;
    if (state.shopOpen) {
      renderShopItems();
      return;
    }
    shop.flushSave();
    state.shopOpen = true;
    state.modeBeforeShop = state.mode;
    if (state.mode === "PLAYING") {
      state.mode = "PAUSED";
      state.inputHeld = false;
      state.shootHeld = false;
      releaseVine(false);
    }
    shopOverlay.classList.remove("hidden");
    renderShopItems();
  }

  function closeShop() {
    if (!state.shopOpen) return;
    state.shopOpen = false;
    shopOverlay.classList.add("hidden");
    if (state.modeBeforeShop === "PLAYING") {
      state.mode = "PLAYING";
      pauseIcon.textContent = "❚❚";
    }
    state.modeBeforeShop = null;
  }

  function renderShopItems() {
    const curr = shop.getCurrency();
    const xp = shop.getXP();
    const activeMap = shop.getEquippedMap();
    const currIcon = activeMap.currencyIcon;

    if (shopCoinBalance) shopCoinBalance.textContent = String(curr);
    if (shopXpBalance) shopXpBalance.textContent = String(xp);
    if (shopCurrencyIcon) shopCurrencyIcon.textContent = currIcon;

    const st = shop.getCombinedStats();
    if (statSpeedEl) statSpeedEl.textContent = `${Math.round(st.speedMult * 100)}%`;
    if (statPowerEl) statPowerEl.textContent = `${st.knockback.toFixed(1)}x`;
    if (statShieldsEl) statShieldsEl.textContent = String(st.maxShields);
    if (shopPrestigePill) {
      const pMult = shop.getPrestigeMult();
      shopPrestigePill.classList.toggle("hidden", pMult <= 1);
      if (statPrestigeMultEl) statPrestigeMultEl.textContent = `${pMult}x`;
    }

    shopTabBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === shop.activeTab);
    });

    if (!shopItemsList || typeof document.createElement !== "function") return;
    shopItemsList.innerHTML = "";
    shopItemsList.classList.toggle("maps-layout", shop.activeTab === "maps");

    // Special "Map Discovery" tab (Jungle -> Ice -> Desert -> Swamp)
    if (shop.activeTab === "maps") {
      for (const map of window.MAP_CATALOG) {
        const unlocked = shop.isMapUnlocked(map.id);
        const equipped = activeMap.id === map.id;
        const check = shop.canUnlockMap(map.id);

        const row = document.createElement("div");
        row.className = `shop-item${equipped ? " equipped" : ""}`;

        const iconBox = document.createElement("div");
        iconBox.className = "shop-item-icon";
        iconBox.textContent = map.icon;

        const xpPct = map.xpRequired > 0 ? Math.min(100, Math.round((xp / map.xpRequired) * 100)) : 100;
        const xpLine = unlocked
          ? `Currency: ${map.currencyIcon} ${map.currencyName} · Totem: ${map.totemName}`
          : `Requires ${map.xpRequired} XP (${Math.min(xp, map.xpRequired)}/${map.xpRequired}) · ${currIcon} ${map.price}`;

        const info = document.createElement("div");
        info.className = "shop-item-info";
        info.innerHTML = `
          <div class="shop-item-name">${map.name}<span class="map-step-badge">MAP ${map.order + 1}</span></div>
          <div class="shop-item-desc">${map.desc}</div>
          <div class="shop-item-stats">${xpLine}</div>
          ${!unlocked ? `<div class="map-card-xp-bar"><div class="map-card-xp-fill" style="width:${xpPct}%"></div></div>` : ""}
        `;

        const btn = document.createElement("button");
        if (equipped) {
          btn.className = "shop-buy-btn equipped";
          btn.textContent = "✓ ACTIVE";
          btn.disabled = true;
        } else if (unlocked) {
          btn.className = "shop-buy-btn equip";
          btn.textContent = "PLAY MAP";
        } else if (check.reason === "locked_order") {
          btn.className = "shop-buy-btn buy";
          btn.textContent = `🔒 ${check.prevName}`;
          btn.disabled = true;
        } else if (check.reason === "need_xp") {
          btn.className = "shop-buy-btn buy";
          btn.textContent = `✨ ${map.xpRequired} XP`;
          btn.disabled = true;
        } else {
          btn.className = "shop-buy-btn buy";
          btn.textContent = `${currIcon} ${map.price}`;
          if (!check.ok) btn.disabled = true;
        }

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const res = shop.unlockOrSelectMap(map.id);
          if (res.ok) {
            if (res.action === "unlocked") {
              audio.playPurchase();
            } else {
              audio.playCoin();
            }
            if (state.mode === "PLAYING" || state.mode === "PAUSED") {
              // Start fresh on the newly selected biome map!
              closeShop();
              resetWorld(false);
            }
          }
        });

        row.appendChild(iconBox);
        row.appendChild(info);
        row.appendChild(btn);
        shopItemsList.appendChild(row);
      }
      return;
    }

    const items = window.SHOP_CATALOG[shop.activeTab] || [];
    for (const item of items) {
      const owned = shop.isOwned(shop.activeTab, item.id);
      const equipped = shop.isEquipped(shop.activeTab, item.id);

      const row = document.createElement("div");
      row.className = `shop-item${equipped ? " equipped" : ""}`;

      const iconBox = document.createElement("div");
      iconBox.className = "shop-item-icon";
      iconBox.textContent = item.icon;

      const biomeTag = item.biome ? `<span class="biome-chip">${item.biome}</span>` : "";
      const info = document.createElement("div");
      info.className = "shop-item-info";
      info.innerHTML = `
        <div class="shop-item-name">${item.name}${biomeTag}</div>
        <div class="shop-item-desc">${item.desc}</div>
        <div class="shop-item-stats">${item.statsText}</div>
      `;

      const btn = document.createElement("button");
      if (equipped) {
        btn.className = "shop-buy-btn equipped";
        btn.textContent = "✓ EQUIPPED";
        btn.disabled = true;
      } else if (owned) {
        btn.className = "shop-buy-btn equip";
        btn.textContent = "EQUIP";
      } else {
        btn.className = "shop-buy-btn buy";
        btn.textContent = `${currIcon} ${item.price}`;
        if (curr < item.price) btn.disabled = true;
      }

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const res = shop.buyOrEquip(shop.activeTab, item.id);
        if (res.ok) {
          if (res.action === "purchased") {
            audio.playPurchase();
          } else {
            audio.playCoin();
          }
        }
      });

      row.appendChild(iconBox);
      row.appendChild(info);
      row.appendChild(btn);
      shopItemsList.appendChild(row);
    }
  }

  shopTabBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      shop.activeTab = btn.dataset.tab;
      renderShopItems();
    });
  });

  function updatePrestigeModalUI() {
    const p = shop.getPrestige();
    const curMult = shop.getPrestigeMult();
    const nextMult = curMult * 2;
    const check = shop.canPrestige();

    if (prestigeLevelVal) prestigeLevelVal.textContent = `⭐ ${p}`;
    if (prestigeMultVal) prestigeMultVal.textContent = `${curMult}x`;
    if (prestigeNextVal) prestigeNextVal.textContent = `${nextMult}x`;

    if (prestigeReqStatus) {
      if (check.ok) {
        prestigeReqStatus.textContent = `✅ Ready to Prestige! All ${check.totalMaps} maps unlocked & ${check.xp.toLocaleString()} XP reached.`;
      } else {
        prestigeReqStatus.textContent = `🔒 Requires all ${check.totalMaps} maps (${check.unlockedCount}/${check.totalMaps}) & ${check.xpRequired.toLocaleString()} XP (${check.xp.toLocaleString()}/${check.xpRequired.toLocaleString()})`;
      }
    }

    if (btnPrestigeAction) {
      btnPrestigeAction.disabled = !check.ok;
      btnPrestigeAction.classList.toggle("confirming", check.ok && state.prestigeConfirm);
      if (!check.ok) {
        btnPrestigeAction.textContent = `🔒 Unlock All 4 Maps & ${check.xpRequired.toLocaleString()} XP`;
      } else if (state.prestigeConfirm) {
        btnPrestigeAction.textContent = `⚠️ CLICK AGAIN TO RESET & GET ${nextMult}x BOOST!`;
      } else {
        btnPrestigeAction.textContent = `⭐ Prestige Now (${nextMult}x Equipment Boost)`;
      }
    }
  }

  function openPrestige() {
    if (state.shopOpen) closeShop();
    if (state.modesOpen) closeModes();
    state.prestigeOpen = true;
    state.prestigeConfirm = false;
    updatePrestigeModalUI();
    if (prestigeOverlay) prestigeOverlay.classList.remove("hidden");
  }

  function closePrestige() {
    if (!state.prestigeOpen) return;
    state.prestigeOpen = false;
    state.prestigeConfirm = false;
    if (prestigeOverlay) prestigeOverlay.classList.add("hidden");
  }

  function openModes() {
    if (state.shopOpen) closeShop();
    if (state.prestigeOpen) closePrestige();
    state.modesOpen = true;
    updateGameModeUI();
    if (modesOverlay) modesOverlay.classList.remove("hidden");
  }

  function closeModes() {
    if (!state.modesOpen) return;
    state.modesOpen = false;
    if (modesOverlay) modesOverlay.classList.add("hidden");
  }

  function goHome() {
    closeShop();
    closeModes();
    closePrestige();
    shop.flushSave();
    resetWorld(true);
  }

  if (btnPrestigeStart) btnPrestigeStart.addEventListener("click", (e) => { e.stopPropagation(); openPrestige(); });

  // Home Page Top-Right Hard Reset Button (2-click safety confirmation — wipes EVERYTHING!)
  let hardResetConfirm = false;
  let hardResetTimer = null;

  function resetHardResetButton() {
    hardResetConfirm = false;
    if (hardResetTimer) {
      clearTimeout(hardResetTimer);
      hardResetTimer = null;
    }
    if (btnHardReset) {
      btnHardReset.classList.remove("confirming");
      btnHardReset.textContent = "🔄 Hard Reset";
    }
  }

  function performHardReset() {
    resetHardResetButton();
    closeShop();
    closeModes();
    closePrestige();

    // Wipe shop, maps, gear, Prestige, best score, and tutorial hints!
    shop.hardReset();
    bestScore = 0;
    try {
      localStorage.removeItem(STORAGE_BEST_KEY);
      localStorage.removeItem("canopy_swing_best_v1");
      localStorage.removeItem(STORAGE_HINTS_KEY);
    } catch {
      // ignore storage errors
    }
    saveBestScore(0);
    hintProgress.runs = 0;
    hintProgress.seen = {};
    hintProgressDirty = false;

    state.gameMode = "classic";
    resetWorld(true);
    audio.playBonk();
    showBiomeToast("🔄 GAME HARD RESET");
  }

  if (btnHardReset) {
    btnHardReset.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
    });
    btnHardReset.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!hardResetConfirm) {
        hardResetConfirm = true;
        btnHardReset.classList.add("confirming");
        btnHardReset.textContent = "⚠️ Confirm Full Wipe?";
        audio.playCoin();
        if (hardResetTimer) clearTimeout(hardResetTimer);
        hardResetTimer = setTimeout(resetHardResetButton, 4000);
        return;
      }
      performHardReset();
    });
  }
  if (btnPrestigeClose) btnPrestigeClose.addEventListener("click", (e) => { e.stopPropagation(); closePrestige(); });
  if (prestigeOverlay) {
    prestigeOverlay.addEventListener("click", (e) => {
      if (e.target === prestigeOverlay) closePrestige();
    });
  }
  if (btnPrestigeAction) {
    btnPrestigeAction.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!shop.canPrestige().ok) {
        audio.playBonk();
        return;
      }
      if (!state.prestigeConfirm) {
        state.prestigeConfirm = true;
        updatePrestigeModalUI();
        audio.playCoin();
        return;
      }
      const res = shop.performPrestige();
      if (res.ok) {
        bestScore = 0;
        saveBestScore(0);
        state.gameMode = "classic";
        closePrestige();
        resetWorld(true);
        audio.playTotemPickup();
        showTutorialHint(
          `prestige_${res.prestige}`,
          "⭐",
          `PRESTIGE ${res.prestige} ACHIEVED!`,
          `Stats reset — ALL equipment boosts are now permanently ${res.mult}x stronger!`,
          5.0
        );
      }
    });
  }

  if (btnModesStart) btnModesStart.addEventListener("click", (e) => { e.stopPropagation(); openModes(); });
  if (btnModesClose) btnModesClose.addEventListener("click", (e) => { e.stopPropagation(); closeModes(); });
  if (btnHomePause) btnHomePause.addEventListener("click", (e) => { e.stopPropagation(); goHome(); });
  if (btnHomeGameover) btnHomeGameover.addEventListener("click", (e) => { e.stopPropagation(); goHome(); });
  if (modesOverlay) {
    modesOverlay.addEventListener("click", (e) => {
      if (e.target === modesOverlay) closeModes();
    });
  }
  modeOptionBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const picked = btn.dataset.gamemode;
      if (!picked || !GAME_MODE_META[picked]) return;
      if (picked === "endless" && !shop.canPlayEndless().ok) {
        audio.playBonk();
        return;
      }
      state.gameMode = picked;
      state.endlessBiomeIdx = 0;
      refreshLoadout();
      updateGameModeUI();
      audio.playCoin();
      closeModes();
    });
  });

  if (btnShopHud) btnShopHud.addEventListener("click", (e) => { e.stopPropagation(); closeModes(); closePrestige(); state.shopOpen ? closeShop() : openShop(); });
  if (btnShopStart) btnShopStart.addEventListener("click", (e) => { e.stopPropagation(); closeModes(); closePrestige(); openShop("skins"); });
  if (btnMapsStart) btnMapsStart.addEventListener("click", (e) => { e.stopPropagation(); closeModes(); closePrestige(); openShop("maps"); });
  if (btnShopGameover) btnShopGameover.addEventListener("click", (e) => { e.stopPropagation(); closeModes(); closePrestige(); openShop("skins"); });
  if (btnMapsGameover) btnMapsGameover.addEventListener("click", (e) => { e.stopPropagation(); closeModes(); closePrestige(); openShop("maps"); });
  if (btnShopClose) btnShopClose.addEventListener("click", (e) => { e.stopPropagation(); closeShop(); });
  if (shopOverlay) {
    shopOverlay.addEventListener("click", (e) => {
      if (e.target === shopOverlay) closeShop();
    });
  }

  window.addEventListener("keydown", (e) => {
    if (state.prestigeOpen) {
      if (e.code === "Escape") {
        e.preventDefault();
        closePrestige();
      }
      return;
    }
    if (state.modesOpen) {
      if (e.code === "Escape") {
        e.preventDefault();
        closeModes();
      }
      return;
    }
    if (state.shopOpen) {
      if (e.code === "Escape" || e.code === "KeyS") {
        e.preventDefault();
        closeShop();
      }
      return;
    }

    if (e.code === "KeyS" && (state.mode === "READY" || state.mode === "GAMEOVER" || state.mode === "PAUSED")) {
      e.preventDefault();
      openShop();
      return;
    }

    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      if (state.mode === "PAUSED") {
        togglePause();
        return;
      }
      handleHoldStart(true);
    } else if (e.code === "KeyF" || e.code === "KeyJ" || e.code === "KeyZ" || e.code === "Enter") {
      if (state.mode === "PLAYING") {
        e.preventDefault();
        state.shootHeld = true;
        if (!e.repeat) fireGun(false);
      }
    } else if (e.code === "KeyC") {
      if (state.mode === "PLAYING" && !e.repeat) {
        e.preventDefault();
        swipeMachete();
      }
    } else if (
      e.code === "ShiftLeft" ||
      e.code === "ShiftRight" ||
      e.code === "KeyE" ||
      e.code === "ArrowRight"
    ) {
      if (state.mode === "PLAYING") {
        e.preventDefault();
        state.boostHeld = true;
        if (!e.repeat) activateBoost();
      }
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (state.mode === "PLAYING" || state.mode === "PAUSED") {
        togglePause();
      }
    } else if (e.code === "KeyR") {
      if (state.mode === "PLAYING" || state.mode === "GAMEOVER" || state.mode === "PAUSED") {
        resetWorld(false);
      }
    } else if (e.code === "KeyM") {
      const muted = audio.toggleMute();
      muteIcon.textContent = muted ? "🔇" : "🔊";
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      handleHoldEnd();
    } else if (e.code === "KeyF" || e.code === "KeyJ" || e.code === "KeyZ" || e.code === "Enter") {
      state.shootHeld = false;
    } else if (
      e.code === "ShiftLeft" ||
      e.code === "ShiftRight" ||
      e.code === "KeyE" ||
      e.code === "ArrowRight"
    ) {
      state.boostHeld = false;
    }
  });

  // Mouse aiming & shooting on Canvas (Left-Click shoots toward cursor; Right-Click triggers Speed Boost!)
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    state.aim.hasPointer = true;
    state.aim.screenX = (e.clientX - rect.left) / renderer.scale;
    state.aim.screenY = (e.clientY - rect.top) / renderer.scale;
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });

  // Multi-touch pointer tracking for phone play!
  let canvasSwingPointerId = null;
  let canvasShootPointerId = null;

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const isTouch = e.pointerType === "touch";

    if (!isTouch) {
      state.aim.hasPointer = true;
      state.aim.screenX = (e.clientX - rect.left) / renderer.scale;
      state.aim.screenY = (e.clientY - rect.top) / renderer.scale;
    } else {
      // On phone, reveal mobile controls automatically on first touch
      if (state.mode === "PLAYING") mobileControls.classList.remove("hidden");
    }

    if (e.button === 2) {
      state.boostHeld = true;
      activateBoost();
      return;
    }

    if (!isTouch && e.button !== undefined && e.button !== 0) return;

    if (state.mode === "PLAYING") {
      if (isTouch && relX < 0.55) {
        // Left half of phone screen = Hold Swing / Hold Fly!
        canvasSwingPointerId = e.pointerId;
        handleHoldStart(true);
      } else {
        // Desktop Left-Click or right half of phone screen = Shoot Blaster!
        canvasShootPointerId = e.pointerId;
        state.shootHeld = true;
        if (isTouch) {
          state.aim.hasPointer = false; // Use smart frog lock-on on touch!
          fireGun(false);
        } else {
          fireGun(true);
        }
      }
    } else {
      canvasSwingPointerId = e.pointerId;
      handleHoldStart(true);
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (e.button === 2) {
      state.boostHeld = false;
      return;
    }
    if (e.pointerId === canvasSwingPointerId || (canvasSwingPointerId === null && state.inputHeld && e.pointerType !== "touch")) {
      canvasSwingPointerId = null;
      handleHoldEnd();
    }
    if (e.pointerId === canvasShootPointerId || (canvasShootPointerId === null && state.shootHeld && e.pointerType !== "touch")) {
      canvasShootPointerId = null;
      state.shootHeld = false;
    }
  });

  window.addEventListener("pointercancel", (e) => {
    if (e.pointerId === canvasSwingPointerId) {
      canvasSwingPointerId = null;
      handleHoldEnd();
    }
    if (e.pointerId === canvasShootPointerId) {
      canvasShootPointerId = null;
      state.shootHeld = false;
    }
  });

  window.addEventListener("blur", () => {
    shop.flushSave();
    flushHintProgress();
    canvasSwingPointerId = null;
    canvasShootPointerId = null;
    state.shootHeld = false;
    state.boostHeld = false;
    if (state.inputHeld) handleHoldEnd();
  });

  window.addEventListener("pagehide", () => {
    shop.flushSave();
    flushHintProgress();
  });

  // Dedicated Mobile Multi-Touch Pad Listeners
  touchSwingBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    handleHoldStart(true);
  });
  touchSwingBtn.addEventListener("pointerup", (e) => {
    e.preventDefault();
    e.stopPropagation();
    handleHoldEnd();
  });
  touchSwingBtn.addEventListener("pointercancel", (e) => {
    e.stopPropagation();
    handleHoldEnd();
  });

  if (touchSliceBtn) {
    touchSliceBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      touchSliceBtn.classList.add("active");
      swipeMachete();
    });
    touchSliceBtn.addEventListener("pointerup", (e) => {
      e.preventDefault();
      e.stopPropagation();
      touchSliceBtn.classList.remove("active");
    });
    touchSliceBtn.addEventListener("pointercancel", (e) => {
      e.stopPropagation();
      touchSliceBtn.classList.remove("active");
    });
  }

  touchShootBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.aim.hasPointer = false;
    state.shootHeld = true;
    touchShootBtn.classList.add("active");
    fireGun(false);
  });
  touchShootBtn.addEventListener("pointerup", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.shootHeld = false;
    touchShootBtn.classList.remove("active");
  });
  touchShootBtn.addEventListener("pointercancel", (e) => {
    e.stopPropagation();
    state.shootHeld = false;
    touchShootBtn.classList.remove("active");
  });

  touchBoostBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.boostHeld = true;
    touchBoostBtn.classList.add("active");
    activateBoost();
  });
  touchBoostBtn.addEventListener("pointerup", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.boostHeld = false;
    touchBoostBtn.classList.remove("active");
  });
  touchBoostBtn.addEventListener("pointercancel", (e) => {
    e.stopPropagation();
    state.boostHeld = false;
    touchBoostBtn.classList.remove("active");
  });

  // UI Buttons (pointerdown on Start lets players click-and-hold straight into a swing!)
  btnStart.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    handleHoldStart(true);
  });

  btnStart.addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.mode === "READY") startGame(false);
  });

  btnRetry.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    handleHoldStart(true);
  });

  btnRetry.addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.mode === "GAMEOVER") resetWorld(false);
  });

  btnPause.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePause();
  });

  btnResume.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePause();
  });

  btnRestartPause.addEventListener("click", (e) => {
    e.stopPropagation();
    resetWorld(false);
  });

  btnMute.addEventListener("click", (e) => {
    e.stopPropagation();
    const muted = audio.toggleMute();
    muteIcon.textContent = muted ? "🔇" : "🔊";
  });

  // Resize & Main Loop
  function handleResize() {
    renderer.resize();
  }

  window.addEventListener("resize", handleResize);
  handleResize();
  resetWorld(true);

  let lastTime = performance.now();
  let smoothedFrameDt = 1 / 60;

  function smoothRefreshDt(rawDt) {
    // Snap/smooth OS rAF timestamp jitter to native refresh cadence (60Hz / 90Hz / 120Hz / 144Hz)
    // Eliminates 0-step/2-step beat-frequency judder & 1-frame interpolation lag!
    let target = rawDt;
    if (rawDt >= 0.0135 && rawDt <= 0.0195) {
      target = 1 / 60;
    } else if (rawDt >= 0.0068 && rawDt <= 0.0098) {
      target = 1 / 120;
    } else if (rawDt >= 0.0098 && rawDt <= 0.0125) {
      target = 1 / 90;
    } else if (rawDt >= 0.0056 && rawDt < 0.0068) {
      target = 1 / 144;
    }
    // Reset smoother smoothly after tab-switch spikes; otherwise gently filter jitter
    if (Math.abs(target - smoothedFrameDt) > 0.008) {
      smoothedFrameDt = target;
    } else {
      smoothedFrameDt = smoothedFrameDt * 0.8 + target * 0.2;
    }
    return smoothedFrameDt;
  }

  function loop(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (state.mode !== "PAUSED") {
      const frameDt = smoothRefreshDt(rawDt);
      // Sub-step pendulum & physics at ~120Hz (2 substeps at 60Hz, 1 substep at 120Hz)
      // so every entity (monkey, vine, trail, camera, frogs, particles) advances 1:1 with the display!
      const substeps = frameDt > 0.011 ? Math.min(4, Math.ceil(frameDt / SUBSTEP_DT)) : 1;
      const subDt = frameDt / substeps;
      for (let s = 0; s < substeps; s++) {
        stepPhysics(subDt);
      }
    }

    // Sync Boost & Power-Up HUD bars at most once per animation frame
    updateBoostHud();
    updatePowerupHud();

    renderer.render(state);

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
