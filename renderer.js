// High-DPI Canvas 2D Renderer for Canopy Swing

// Pre-allocated dash patterns & font strings (zero per-frame array/string GC churn!)
const DASH_EMPTY = [];
const DASH_5_4 = [5, 4];
const DASH_6_8 = [6, 8];
const DASH_10_8 = [10, 8];
const DASH_7_6 = [7, 6];
const DASH_14_10 = [14, 10];
const DASH_8_6 = [8, 6];
const DASH_6_4 = [6, 4];
const FONT_POP_SM = '900 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_POP_LG = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const BIOMES = [
  {
    name: "Emerald Morning",
    skyTop: [28, 122, 134],
    skyMid: [110, 198, 174],
    skyBot: [242, 234, 175],
    sunColor: [255, 245, 196],
    rayAlpha: 0.14,
    farHill: [26, 98, 86],
    midTree: [18, 76, 60],
    nearTree: [13, 56, 43],
    mist: [210, 242, 214],
    firefly: [255, 244, 168],
    starAlpha: 0,
  },
  {
    name: "Golden Canopy",
    skyTop: [54, 96, 136],
    skyMid: [222, 152, 92],
    skyBot: [255, 218, 138],
    sunColor: [255, 224, 148],
    rayAlpha: 0.18,
    farHill: [68, 84, 72],
    midTree: [41, 68, 48],
    nearTree: [25, 48, 34],
    mist: [255, 215, 156],
    firefly: [255, 222, 118],
    starAlpha: 0,
  },
  {
    name: "Tropical Sunset",
    skyTop: [56, 38, 92],
    skyMid: [186, 78, 98],
    skyBot: [248, 166, 108],
    sunColor: [255, 186, 128],
    rayAlpha: 0.12,
    farHill: [64, 42, 74],
    midTree: [38, 30, 56],
    nearTree: [22, 22, 39],
    mist: [232, 138, 136],
    firefly: [255, 206, 115],
    starAlpha: 0.38,
  },
  {
    name: "Bioluminescent Night",
    skyTop: [10, 18, 42],
    skyMid: [16, 46, 68],
    skyBot: [26, 94, 96],
    sunColor: [186, 255, 236],
    rayAlpha: 0.08,
    farHill: [14, 42, 56],
    midTree: [10, 32, 42],
    nearTree: [7, 22, 30],
    mist: [98, 245, 212],
    firefly: [120, 255, 214],
    starAlpha: 0.92,
  },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRGB(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function rgbStr(c, alpha = 1) {
  return alpha < 1 ? `rgba(${c[0]},${c[1]},${c[2]},${alpha})` : `rgb(${c[0]},${c[1]},${c[2]})`;
}

class JungleRenderer {
  constructor(canvas, worldHeight, groundY) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false }) || canvas.getContext("2d");
    this.worldHeight = worldHeight;
    this.groundY = groundY;
    this.viewWidth = 960;
    this.scale = 1;
    this.dpr = 1;
    this._gradCacheKey = "";
    this._skyGrad = null;
    this._sunGrad = null;
    this._mistGrad = null;
    this._biomeCacheKey = -1;
    this._cachedJungleBiome = null;

    // Deterministic ambient stars & drifting fireflies (lean count for high FPS)
    this.stars = Array.from({ length: 36 }, (_, i) => ({
      x: ((i * 197.3) % 1000) / 1000,
      y: ((i * 83.7) % 520) / 1000,
      r: 0.9 + (i % 3) * 0.65,
      phase: i * 1.1,
    }));

    this.motes = Array.from({ length: 16 }, (_, i) => ({
      x: (i * 137) % 1400,
      y: 60 + ((i * 89) % (groundY - 120)),
      r: 1.5 + (i % 3) * 1.1,
      speed: 14 + (i % 5) * 6,
      phase: i * 0.9,
    }));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.scale = h / this.worldHeight;
    this.viewWidth = w / this.scale;
  }

  getBlendedBiome(biomeProgress) {
    const count = BIOMES.length;
    const wrapped = ((biomeProgress % count) + count) % count;
    const idx = Math.floor(wrapped);
    const nextIdx = (idx + 1) % count;
    const t = wrapped - idx;
    const a = BIOMES[idx];
    const b = BIOMES[nextIdx];
    return {
      skyTop: lerpRGB(a.skyTop, b.skyTop, t),
      skyMid: lerpRGB(a.skyMid, b.skyMid, t),
      skyBot: lerpRGB(a.skyBot, b.skyBot, t),
      sunColor: lerpRGB(a.sunColor, b.sunColor, t),
      rayAlpha: lerp(a.rayAlpha, b.rayAlpha, t),
      farHill: lerpRGB(a.farHill, b.farHill, t),
      midTree: lerpRGB(a.midTree, b.midTree, t),
      nearTree: lerpRGB(a.nearTree, b.nearTree, t),
      mist: lerpRGB(a.mist, b.mist, t),
      firefly: lerpRGB(a.firefly, b.firefly, t),
      starAlpha: lerp(a.starAlpha, b.starAlpha, t),
    };
  }

  getActiveBiome(state) {
    const map = state.loadout && state.loadout.map;
    if (map && map.id !== "jungle" && map.theme) {
      return map.theme;
    }
    const q = Math.round(state.biomeProgress * 20);
    if (q === this._biomeCacheKey && this._cachedJungleBiome) {
      return this._cachedJungleBiome;
    }
    this._biomeCacheKey = q;
    const b = this.getBlendedBiome(q / 20);
    const jt = window.MAP_CATALOG[0].theme;
    this._cachedJungleBiome = {
      ...b,
      canopyDark: jt.canopyDark,
      canopyA: jt.canopyA,
      canopyB: jt.canopyB,
      groundTop: jt.groundTop,
      groundMid: jt.groundMid,
      groundSoilA: jt.groundSoilA,
      groundSoilB: jt.groundSoilB,
      grassA: jt.grassA,
      grassB: jt.grassB,
    };
    return this._cachedJungleBiome;
  }

  render(state) {
    const ctx = this.ctx;
    const W = this.viewWidth;
    const H = this.worldHeight;
    const mapId = (state.loadout && state.loadout.map && state.loadout.map.id) || "jungle";
    const biome = this.getActiveBiome(state);

    ctx.save();
    ctx.scale(this.dpr * this.scale, this.dpr * this.scale);

    // Apply subtle screen shake on bonk
    if (state.shakeTime > 0) {
      const mag = (state.shakeTime / 0.28) * 9;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this._drawSkyAndSun(ctx, W, H, biome, state.time);
    this._drawParallaxJungle(ctx, W, H, biome, state.cameraX, state.time);
    this._drawAmbientMotes(ctx, W, biome, state.cameraX, state.time);

    // World space layer
    ctx.save();
    ctx.translate(-state.cameraX, 0);

    // Biome Obstacles (Trees / Sharp Icicles / Desert Cacti / Swamp Cypress)
    for (const tree of state.trees) {
      if (tree.x + tree.width + 90 < state.cameraX || tree.x - 90 > state.cameraX + W) continue;
      this._drawTreePair(ctx, tree, biome, mapId, state.time);
    }

    // Swamp Monster Floor Vines (living Avatar-style Swamp Monster!)
    if (state.swampVines && state.swampVines.length > 0) {
      for (const sv of state.swampVines) {
        if (sv.x + 110 < state.cameraX || sv.x - 110 > state.cameraX + W) continue;
        this._drawSwampVine(ctx, sv, state.monkey, state.time);
      }
    }

    // Biome Currency Pickups (Bananas / Snowflakes / Water Drops / Gold Coins)
    for (const b of state.bananas) {
      if (b.collected) continue;
      if (b.x + 50 < state.cameraX || b.x - 50 > state.cameraX + W) continue;
      this._drawCurrencyPickup(ctx, b, mapId, state.time);
    }

    // Canopy Speed Rings
    for (const ring of state.speedRings) {
      if (ring.x + 70 < state.cameraX || ring.x - 70 > state.cameraX + W) continue;
      this._drawSpeedRing(ctx, ring, state.time);
    }

    // Biome Enemies (Evil Frogs / Snow Golems / Scarab Beetles / Swamp Bugs)
    for (const frog of state.frogs) {
      if (!frog.alive) continue;
      if (frog.x + 70 < state.cameraX || frog.x - 70 > state.cameraX + W) continue;
      this._drawBiomeEnemy(ctx, frog, state.monkey, mapId, state.time);
    }

    // Legendary Biome Power-Up Totems (Golden Totem / Blue Ice Gem / Egyptian Amulet / Diamond)
    if (state.totems) {
      for (const totem of state.totems) {
        if (totem.collected) continue;
        if (totem.x + 60 < state.cameraX || totem.x - 60 > state.cameraX + W) continue;
        this._drawTotem(ctx, totem, mapId, state.time);
      }
    }

    // Articulated Ragdoll Enemies tumbling & bouncing!
    for (const rag of state.ragdolls) {
      this._drawFrogRagdoll(ctx, rag);
    }

    // Enemy Projectiles (Venom Orbs / Snowballs / Sand Bolts)
    for (const orb of state.venomOrbs) {
      this._drawVenomOrb(ctx, orb, mapId, state.time);
    }

    // Monkey Blaster Bolts
    for (const bullet of state.bullets) {
      this._drawBullet(ctx, bullet);
    }

    // Upper Canopy / Cavern Strip
    this._drawUpperCanopy(ctx, state.cameraX, W, biome, mapId);

    // Vine Anchor Hooks & Target Preview
    this._drawAnchors(ctx, state, biome);

    // Active Vine & Trajectory Preview
    this._drawVineAndHint(ctx, state);

    // Auto-Aim 100% Lock-On Laser Reticle
    if (state.powerups && state.powerups.autoAim > 0 && state.autoAimTarget) {
      this._drawAutoAimLock(ctx, state.monkey, state.autoAimTarget, state.time);
    }

    // Companion Sidekick Monkey (helps blast enemies!)
    if (state.companion && state.companion.active) {
      this._drawCompanionMonkey(ctx, state.companion, state.time);
    }

    // Monkey Trail (speed/glide ribbons)
    this._drawMonkeyTrail(ctx, state.monkey, state.boost.active || state.boost.ringTimer > 0, state.flightMode);

    // Flying Monkey with equipped Skin, Gun, Armor & optional Jetpack Ship Rig!
    this._drawMonkey(
      ctx,
      state.monkey,
      state.vine,
      state.boost,
      state.flightMode,
      state.flightTransition,
      state.inputHeld,
      state.loadout,
      state.powerups,
      state.time,
      state.mode
    );

    // Machete / Sword Crescent Slash Arc!
    if (state.monkey.slashTimer > 0) {
      this._drawMacheteSlash(ctx, state.monkey, state.loadout);
    }

    // Particles
    this._drawParticles(ctx, state.particles);

    // Floating popups
    this._drawPopups(ctx, state.popups);

    // Lush scrolling biome floor
    this._drawGround(ctx, state.cameraX, W, H, biome, mapId);

    ctx.restore();

    // Screen-space 2-Second Flight Transformation Cinematic Overlay!
    if (state.flightTransition && state.flightTransition.active) {
      this._drawFlightTransition(ctx, W, H, state);
    }

    // Screen-space Biome Totem Pop-Up Fanfare!
    if (state.totemBanner && state.totemBanner.timer > 0) {
      this._drawTotemPopAnimation(ctx, W, H, state.totemBanner, mapId, state.time);
    }

    // Screen-space Speed Boost wind lines & edge glow
    if (state.boost.active || state.boost.ringTimer > 0) {
      this._drawSpeedLines(ctx, W, H, state.time);
    }

    // Subtle aim reticle when mouse is used during gameplay
    if (state.mode === "PLAYING" && state.aim.hasPointer) {
      this._drawCrosshair(ctx, state.aim.screenX, state.aim.screenY, state.time);
    }

    // Subtle flash overlay on crash
    if (state.flashAlpha > 0.005) {
      ctx.fillStyle = `rgba(255, 245, 220, ${state.flashAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  _ensureBiomeGradients(ctx, W, biome) {
    const key = `${Math.round(W)}:${biome.skyTop.join(",")}:${biome.skyMid.join(",")}:${biome.skyBot.join(",")}`;
    if (key === this._gradCacheKey && this._skyGrad) return;
    this._gradCacheKey = key;

    const sky = ctx.createLinearGradient(0, 0, 0, this.groundY);
    sky.addColorStop(0, rgbStr(biome.skyTop));
    sky.addColorStop(0.55, rgbStr(biome.skyMid));
    sky.addColorStop(1, rgbStr(biome.skyBot));
    this._skyGrad = sky;

    const sunX = W * 0.74;
    const sunY = 124;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 185);
    glow.addColorStop(0, rgbStr(biome.sunColor, 0.92));
    glow.addColorStop(0.28, rgbStr(biome.sunColor, 0.35));
    glow.addColorStop(1, rgbStr(biome.sunColor, 0));
    this._sunGrad = glow;

    const mist = ctx.createLinearGradient(0, this.groundY - 220, 0, this.groundY);
    mist.addColorStop(0, rgbStr(biome.mist, 0));
    mist.addColorStop(1, rgbStr(biome.mist, 0.2));
    this._mistGrad = mist;
  }

  _drawSkyAndSun(ctx, W, H, biome, time) {
    this._ensureBiomeGradients(ctx, W, biome);
    ctx.fillStyle = this._skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Stars at dusk / night
    if (biome.starAlpha > 0.02) {
      for (const s of this.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(time * 2.4 + s.phase);
        ctx.fillStyle = `rgba(235, 255, 250, ${biome.starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * this.groundY, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Glowing Sun / Moon orb
    const sunX = W * 0.74;
    const sunY = 124;
    ctx.fillStyle = this._sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 185, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal canopy sunbeams / god rays
    if (biome.rayAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = rgbStr(biome.sunColor, biome.rayAlpha);
      for (let i = 0; i < 4; i++) {
        const rx = W * (0.15 + i * 0.24) + Math.sin(time * 0.3 + i) * 18;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 85, 0);
        ctx.lineTo(rx - 140, this.groundY);
        ctx.lineTo(rx - 225, this.groundY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawParallaxJungle(ctx, W, H, biome, cameraX, time) {
    // 1. Far misty mountain/canopy ridges
    ctx.fillStyle = rgbStr(biome.farHill);
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    const farOffset = cameraX * 0.08;
    for (let x = -40; x <= W + 80; x += 40) {
      const wx = x + farOffset;
      const y =
        this.groundY -
        155 -
        Math.sin(wx * 0.0042) * 44 -
        Math.cos(wx * 0.0095) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 80, this.groundY);
    ctx.closePath();
    ctx.fill();

    // Soft mist band (cached gradient!)
    ctx.fillStyle = this._mistGrad;
    ctx.fillRect(0, this.groundY - 220, W, 220);

    // 2. Midground giant rainforest tree silhouettes
    this._drawSilhouetteTrunks(ctx, W, cameraX * 0.2, 195, 34, biome.midTree, 0.78);

    // 3. Nearer parallax jungle trunks + hanging vines
    this._drawSilhouetteTrunks(ctx, W, cameraX * 0.42, 260, 48, biome.nearTree, 0.55, time);
  }

  _drawSilhouetteTrunks(ctx, W, scrollX, spacing, width, color, alpha, time = 0) {
    ctx.save();
    ctx.fillStyle = rgbStr(color, alpha);
    const startIdx = Math.floor(scrollX / spacing) - 1;
    const endIdx = startIdx + Math.ceil(W / spacing) + 3;

    // Batch all parallax trunks + foliage puffs into ONE GPU fill call!
    ctx.beginPath();
    for (let i = startIdx; i <= endIdx; i++) {
      const seed = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const x = i * spacing - scrollX + (seed - 0.5) * spacing * 0.45;
      const w = width * (0.72 + seed * 0.55);
      const lean = (seed - 0.5) * 28;

      ctx.moveTo(x - w * 0.65, this.groundY);
      ctx.lineTo(x - w * 0.42 + lean, 0);
      ctx.lineTo(x + w * 0.42 + lean, 0);
      ctx.lineTo(x + w * 0.65, this.groundY);
      ctx.closePath();

      const crownY = 75 + seed * 120;
      const cx = x + lean * 0.6;
      ctx.moveTo(cx + w * 1.35, crownY);
      ctx.arc(cx, crownY, w * 1.35, 0, Math.PI * 2);
    }
    ctx.fill();

    // Batch swaying background vines into ONE stroke call
    if (time > 0) {
      ctx.strokeStyle = rgbStr(color, alpha * 0.85);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = startIdx; i <= endIdx; i += 2) {
        const seed = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
        const x = i * spacing - scrollX + (seed - 0.5) * spacing * 0.45;
        const w = width * (0.72 + seed * 0.55);
        const lean = (seed - 0.5) * 28;
        const vx = x + lean + w * 0.8;
        const sway = Math.sin(time * 1.4 + i) * 14;
        ctx.moveTo(vx, 0);
        ctx.quadraticCurveTo(vx + sway, 150, vx + sway * 1.4, 240 + seed * 110);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawAmbientMotes(ctx, W, biome, cameraX, time) {
    ctx.save();
    ctx.fillStyle = rgbStr(biome.firefly);
    const wrapW = W + 120;

    // Batch all mote halos into 1 draw call, then all mote cores into 1 draw call!
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      const sx = (((m.x - cameraX * 0.55) % wrapW) + wrapW) % wrapW - 60;
      const sy = m.y + Math.sin(time * 1.6 + m.phase) * 16;
      const r = m.r * 3.1;
      ctx.moveTo(sx + r, sy);
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      const sx = (((m.x - cameraX * 0.55) % wrapW) + wrapW) % wrapW - 60;
      const sy = m.y + Math.sin(time * 1.6 + m.phase) * 16;
      const r = m.r * 1.1;
      ctx.moveTo(sx + r, sy);
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  _drawUpperCanopy(ctx, cameraX, W, biome, mapId) {
    const step = 96;
    const startIdx = Math.floor((cameraX - 120) / step);
    const endIdx = Math.ceil((cameraX + W + 120) / step);

    ctx.fillStyle = biome.canopyDark || "#123b26";
    ctx.fillRect(cameraX - 100, -40, W + 200, 62);

    // Batch even & odd canopy shapes into just 2 GPU fill calls!
    for (let parity = 0; parity < 2; parity++) {
      ctx.fillStyle = parity === 0 ? (biome.canopyA || "#1b5936") : (biome.canopyB || "#226b3f");
      ctx.beginPath();
      for (let i = startIdx; i <= endIdx; i++) {
        if ((i & 1) !== parity) continue;
        const seed = Math.abs(Math.sin(i * 45.123) * 19384.2) % 1;
        const cx = i * step + (seed - 0.5) * 26;
        const r = 34 + seed * 18;
        const cy = 14 + (seed - 0.5) * 10;
        if (mapId === "ice") {
          ctx.moveTo(cx - r, -10);
          ctx.lineTo(cx, cy + r * 0.7);
          ctx.lineTo(cx + r, -10);
          ctx.closePath();
        } else {
          ctx.moveTo(cx + r, cy);
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
  }

  _drawTreePair(ctx, tree, biome, mapId, time) {
    if (mapId === "ice") {
      this._drawIceObstaclePair(ctx, tree);
      return;
    }
    if (mapId === "desert") {
      this._drawCactusObstaclePair(ctx, tree);
      return;
    }

    const isSwamp = mapId === "swamp";
    const x = tree.x;
    const w = tree.width;
    const topH = tree.gapY - tree.gapH / 2;
    const botY = tree.gapY + tree.gapH / 2;
    const botH = this.groundY - botY;

    // --- TOP TREE (Jungle or overgrown Swampier Cypress!) ---
    if (topH > 6) {
      this._drawBarkColumn(ctx, x, 0, w, topH - 12, true, tree.seed, isSwamp);

      ctx.fillStyle = isSwamp ? "#2b3822" : "#52321c";
      this._roundRect(ctx, x - 6, topH - 22, w + 12, 22, 10);
      ctx.fill();

      const puffs = 5;
      for (let i = 0; i < puffs; i++) {
        const px = x - 3 + ((w + 6) * i) / (puffs - 1);
        const py = topH - 16 + Math.sin(i * 1.7 + tree.seed) * 3;
        const pr = 13 + (i % 2) * 3.5;
        ctx.fillStyle = isSwamp
          ? (i % 2 === 0 ? "#1f4722" : "#2f632b")
          : (i % 2 === 0 ? "#1e6339" : "#2b7e46");
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isSwamp ? "#6ea644" : "#52b665";
        ctx.beginPath();
        ctx.arc(px + 2, py + 2.5, pr * 0.56, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.fill();
      }

      // Dripping Spanish moss curtains on Swamp trees (decorative vines on Jungle)
      ctx.strokeStyle = isSwamp ? "#4f7a34" : "#3c9a4d";
      ctx.lineWidth = isSwamp ? 3.2 : 2.5;
      const sway = Math.sin(time * 2.1 + tree.seed) * 5;
      const mossCount = isSwamp ? 5 : 2;
      for (let m = 0; m < mossCount; m++) {
        const mx = isSwamp ? x + 4 + (m * (w - 8)) / (mossCount - 1) : (m === 0 ? x - 4 : x + w + 4);
        const len = isSwamp ? 24 + (m % 2) * 14 : 20;
        ctx.beginPath();
        ctx.moveTo(mx, topH - 6);
        ctx.quadraticCurveTo(mx + sway, topH + len * 0.5, mx + sway * 1.2, topH + len);
        ctx.stroke();
      }

      this._drawBlossom(ctx, x + w * 0.72, topH - 14, isSwamp || biome.starAlpha > 0.4);
    }

    // --- BOTTOM TREE ---
    if (botH > 6) {
      this._drawBarkColumn(ctx, x, botY + 12, w, botH - 12, false, tree.seed + 3.1, isSwamp);

      // Flared cypress/jungle roots
      ctx.fillStyle = isSwamp ? "#26331e" : "#4d2f1a";
      ctx.beginPath();
      ctx.moveTo(x - (isSwamp ? 22 : 16), this.groundY + 4);
      ctx.quadraticCurveTo(x - 2, this.groundY - 24, x + 6, this.groundY - 50);
      ctx.lineTo(x + w - 6, this.groundY - 50);
      ctx.quadraticCurveTo(x + w + 2, this.groundY - 24, x + w + (isSwamp ? 22 : 16), this.groundY + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isSwamp ? "#304024" : "#5c3921";
      this._roundRect(ctx, x - 7, botY, w + 14, 24, 11);
      ctx.fill();

      ctx.fillStyle = isSwamp ? "#5b9138" : "#3ca152";
      this._roundRect(ctx, x - 8, botY - 2, w + 16, 11, 6);
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const lx = x + 6 + i * ((w - 12) / 3);
        ctx.fillStyle = isSwamp
          ? (i % 2 === 0 ? "#8ec44d" : "#3b6e28")
          : (i % 2 === 0 ? "#65cc6e" : "#308944");
        ctx.beginPath();
        ctx.ellipse(lx, botY + 2, 11, 6, (i - 1.5) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      if (botH > 85) {
        this._drawBlossom(ctx, x + 14, botY + 48, isSwamp || biome.starAlpha > 0.4);
      }
    }
  }

  _drawIceObstaclePair(ctx, tree) {
    const x = tree.x;
    const w = tree.width;
    const topH = tree.gapY - tree.gapH / 2;
    const botY = tree.gapY + tree.gapH / 2;
    const botH = this.groundY - botY;

    // --- TOP SHARP ICICLE CLUSTER ---
    if (topH > 6) {
      // Main faceted ice column tapering into sharp icicle teeth
      ctx.fillStyle = "#5cbbe6";
      ctx.fillRect(x, 0, w, Math.max(0, topH - 22));
      ctx.fillStyle = "#9ce6ff";
      ctx.fillRect(x + w * 0.16, 0, w * 0.34, Math.max(0, topH - 22));
      ctx.fillStyle = "#2b7fb3";
      ctx.fillRect(x + w * 0.76, 0, w * 0.24, Math.max(0, topH - 22));

      // Sharp jagged icicle tips along bottom cap
      const spikes = 3;
      const sw = (w + 12) / spikes;
      for (let i = 0; i < spikes; i++) {
        const sx = x - 6 + i * sw;
        const tipY = i === 1 ? topH + 2 : topH - 4;
        ctx.fillStyle = i === 1 ? "#8fe2ff" : "#5cbbe6";
        ctx.beginPath();
        ctx.moveTo(sx, topH - 24);
        ctx.lineTo(sx + sw * 0.5, tipY);
        ctx.lineTo(sx + sw, topH - 24);
        ctx.closePath();
        ctx.fill();

        // Bright crystal edge highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.18, topH - 24);
        ctx.lineTo(sx + sw * 0.5, tipY);
        ctx.lineTo(sx + sw * 0.52, topH - 24);
        ctx.closePath();
        ctx.fill();
      }
    }

    // --- BOTTOM SHARP GLACIAL SPIRE ---
    if (botH > 6) {
      ctx.fillStyle = "#4aa9d9";
      ctx.fillRect(x, botY + 22, w, Math.max(0, botH - 22));
      ctx.fillStyle = "#96e4ff";
      ctx.fillRect(x + w * 0.18, botY + 22, w * 0.32, Math.max(0, botH - 22));
      ctx.fillStyle = "#256e9e";
      ctx.fillRect(x + w * 0.75, botY + 22, w * 0.25, Math.max(0, botH - 22));

      // Sharp upward ice crystal peaks
      const spikes = 3;
      const sw = (w + 14) / spikes;
      for (let i = 0; i < spikes; i++) {
        const sx = x - 7 + i * sw;
        const tipY = i === 1 ? botY - 2 : botY + 4;
        ctx.fillStyle = i === 1 ? "#aeeaff" : "#67c5ed";
        ctx.beginPath();
        ctx.moveTo(sx, botY + 24);
        ctx.lineTo(sx + sw * 0.5, tipY);
        ctx.lineTo(sx + sw, botY + 24);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.2, botY + 24);
        ctx.lineTo(sx + sw * 0.5, tipY);
        ctx.lineTo(sx + sw * 0.52, botY + 24);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _drawCactusObstaclePair(ctx, tree) {
    const x = tree.x;
    const w = tree.width;
    const topH = tree.gapY - tree.gapH / 2;
    const botY = tree.gapY + tree.gapH / 2;
    const botH = this.groundY - botY;

    const drawCactusColumn = (cx, cy, cw, ch, isTop) => {
      if (ch <= 4) return;
      // Rich ribbed saguaro cactus body
      ctx.fillStyle = "#2e8a47";
      this._roundRect(ctx, cx, cy, cw, ch, 14);
      ctx.fill();

      // Sunlit & shaded cactus vertical ribs
      ctx.fillStyle = "#48b05b";
      ctx.fillRect(cx + cw * 0.18, cy + 8, cw * 0.24, Math.max(0, ch - 16));
      ctx.fillStyle = "#1d6331";
      ctx.fillRect(cx + cw * 0.72, cy + 8, cw * 0.2, Math.max(0, ch - 16));

      // Little cactus spines along edges
      ctx.strokeStyle = "#fff1b8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sy = cy + 18; sy < cy + ch - 12; sy += 22) {
        ctx.moveTo(cx, sy);
        ctx.lineTo(cx - 5, sy - 3);
        ctx.moveTo(cx + cw, sy + 6);
        ctx.lineTo(cx + cw + 5, sy + 3);
      }
      ctx.stroke();

      // Classic saguaro side arm if tall enough!
      if (ch > 110) {
        const armY = isTop ? cy + ch - 68 : cy + 48;
        const side = Math.sin(tree.seed) > 0 ? 1 : -1;
        const ax = side > 0 ? cx + cw - 2 : cx - 18;
        ctx.fillStyle = "#2e8a47";
        this._roundRect(ctx, ax, armY, 20, 14, 6);
        ctx.fill();
        this._roundRect(ctx, side > 0 ? cx + cw + 8 : cx - 22, isTop ? armY : armY - 26, 14, 38, 7);
        ctx.fill();
      }

      // Bright desert cactus blossom on tip!
      const flowerY = isTop ? cy + ch - 6 : cy + 6;
      this._drawBlossom(ctx, cx + cw * 0.5, flowerY, false);
    };

    if (topH > 6) drawCactusColumn(x - 2, -14, w + 4, topH + 15, true);
    if (botH > 6) drawCactusColumn(x - 2, botY - 1, w + 4, botH + 14, false);
  }

  _drawSwampVine(ctx, sv, monkey, time) {
    const gy = this.groundY;
    const rise = sv.rise || 0;
    const sway = Math.sin(time * 4.5 + sv.phase) * 8;
    const bodyH = 95 * rise;
    const shoulderY = gy - bodyH + 14;
    const headY = gy - bodyH - 12;

    ctx.save();

    // 1. Bubbling murky swamp water eruption collar at the floor!
    ctx.fillStyle = "#4f8c30";
    ctx.beginPath();
    ctx.ellipse(sv.x, gy + 2, 34 + rise * 14, 10 + rise * 5, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#a8ff4d";
    const bub = Math.sin(time * 9 + sv.phase) * 4;
    ctx.beginPath();
    ctx.arc(sv.x - 24, gy - 2 + bub * 0.4, 4, 0, Math.PI * 2);
    ctx.arc(sv.x + 22, gy - 3 - bub * 0.4, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 2. Massive Avatar-style Living Woven-Vine Swamp Monster Body!
    if (rise > 0.05) {
      ctx.fillStyle = "#163d18";
      ctx.strokeStyle = "#081c09";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sv.x - 36, gy + 4);
      ctx.quadraticCurveTo(sv.x - 42 + sway * 0.3, shoulderY + 12, sv.x - 28 + sway * 0.4, shoulderY - 8);
      ctx.quadraticCurveTo(sv.x, headY - 22, sv.x + 28 + sway * 0.4, shoulderY - 8);
      ctx.quadraticCurveTo(sv.x + 42 + sway * 0.3, shoulderY + 12, sv.x + 36, gy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Criss-crossing dark-green living vine bands woven across chest (Avatar vine-bender look!)
      ctx.strokeStyle = "#2b6b29";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sv.x - 28, gy - 8);
      ctx.quadraticCurveTo(sv.x, shoulderY + 26, sv.x + 26, shoulderY + 4);
      ctx.moveTo(sv.x + 28, gy - 10);
      ctx.quadraticCurveTo(sv.x, shoulderY + 20, sv.x - 24, shoulderY + 2);
      ctx.moveTo(sv.x - 16, gy - 4);
      ctx.lineTo(sv.x - 10 + sway * 0.3, shoulderY + 4);
      ctx.moveTo(sv.x + 16, gy - 4);
      ctx.lineTo(sv.x + 10 + sway * 0.3, shoulderY + 4);
      ctx.stroke();

      // Looming vine-hooded hollow head
      const hx = sv.x + sway * 0.35;
      ctx.fillStyle = "#0a1c0b";
      ctx.beginPath();
      ctx.ellipse(hx, headY + 4, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing eerie Swamp Monster eyes tracking the monkey!
      const lookAng = monkey ? Math.atan2(monkey.y - headY, monkey.x - hx) : -Math.PI;
      const ex = Math.cos(lookAng) * 2.2;
      const ey = Math.sin(lookAng) * 2.2;
      ctx.fillStyle = sv.sliced ? "#7fa86a" : "#e8ff47";
      ctx.beginPath();
      ctx.ellipse(hx - 6 + ex, headY + 2 + ey, 4.5, 3, -0.25, 0, Math.PI * 2);
      ctx.ellipse(hx + 6 + ex, headY + 2 + ey, 4.5, 3, 0.25, 0, Math.PI * 2);
      ctx.fill();

      if (!sv.sliced) {
        ctx.strokeStyle = "#b5ff4d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx - 8, headY + 11);
        ctx.lineTo(hx - 3, headY + 9);
        ctx.lineTo(hx + 2, headY + 12);
        ctx.lineTo(hx + 8, headY + 10);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#e8ff47";
      ctx.beginPath();
      ctx.arc(sv.x - 7, gy - 4, 3.2, 0, Math.PI * 2);
      ctx.arc(sv.x + 7, gy - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Actively Reaching / Lunging Dark-Green Monster Vine Arm!
    const armOriginX = sv.x - 16 + sway * 0.35;
    const armOriginY = Math.min(gy - 6, shoulderY + 6);
    const tipX = sv.armTipX !== undefined ? sv.armTipX : sv.x - sway * 0.5;
    const tipY = sv.sliced ? Math.min(gy - 16, armOriginY - 12) : (sv.armTipY !== undefined ? sv.armTipY : sv.topY);

    if (rise > 0.08 && !sv.sliced) {
      const ctrlX = (armOriginX + tipX) * 0.5 + sway * 1.4;
      const ctrlY = (armOriginY + tipY) * 0.5;

      ctx.strokeStyle = "#081c09";
      ctx.lineWidth = 15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(armOriginX, armOriginY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = "#1f5e21";
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(armOriginX, armOriginY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();

      ctx.fillStyle = "#79c43b";
      ctx.beginPath();
      for (let t = 0.25; t <= 0.85; t += 0.2) {
        const omt = 1 - t;
        const vx = omt * omt * armOriginX + 2 * omt * t * ctrlX + t * t * tipX;
        const vy = omt * omt * armOriginY + 2 * omt * t * ctrlY + t * t * tipY;
        const side = Math.round(t * 10) % 2 === 0 ? 1 : -1;
        ctx.moveTo(vx, vy - 5);
        ctx.lineTo(vx + side * 12, vy);
        ctx.lineTo(vx, vy + 5);
        ctx.closePath();
      }
      ctx.fill();

      // Grasping 3-fingered Swamp Monster vine hand reaching at the player!
      ctx.strokeStyle = "#2b7329";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - 13, tipY - 12);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - 2, tipY - 16);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + 12, tipY - 11);
      ctx.stroke();
    } else if (sv.sliced && sv.cutAlpha > 0) {
      ctx.globalAlpha = sv.cutAlpha;
      ctx.translate(sv.cutX, sv.cutY);
      ctx.rotate(sv.cutRot);
      ctx.strokeStyle = "#1f5e21";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -sv.cutLen * 0.5);
      ctx.lineTo(0, sv.cutLen * 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawMacheteSlash(ctx, m, loadout) {
    const prog = 1 - m.slashTimer / 0.22; // 0 -> 1
    const reach = 74 * ((loadout && loadout.stats && loadout.stats.slashReach) || 1.0);
    const alpha = Math.max(0, 1 - prog);

    ctx.save();
    ctx.translate(m.x + 12, m.y);
    ctx.globalAlpha = alpha;

    // Wide gleaming steel-emerald crescent machete arc!
    const startAng = -1.25 + prog * 0.55;
    const endAng = 1.15 + prog * 0.35;

    ctx.strokeStyle = "#b8ffd4";
    ctx.lineWidth = 12 * (1 - prog * 0.5);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.72, startAng, endAng);
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5 * (1 - prog * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.78, startAng + 0.12, endAng - 0.08);
    ctx.stroke();

    // Sweeping steel machete blade silhouette
    const bladeAng = lerp(-1.15, 1.15, Math.min(1, prog * 1.4));
    ctx.rotate(bladeAng);
    ctx.fillStyle = "#dce8ee";
    ctx.strokeStyle = "#2b3b42";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(reach * 0.85, -7);
    ctx.lineTo(reach * 0.92, 0);
    ctx.lineTo(reach * 0.78, 5);
    ctx.lineTo(10, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawBarkColumn(ctx, x, y, w, h, isTop, seed, isSwamp = false) {
    if (h <= 0) return;

    // Fast cylindrical shaded bark strips (darker mossy tone in Swamp!)
    ctx.fillStyle = isSwamp ? "#323d28" : "#5a361e";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = isSwamp ? "#1d2616" : "#3b2313";
    ctx.fillRect(x, y, w * 0.16, h);
    ctx.fillStyle = isSwamp ? "#445435" : "#7b4d2d";
    ctx.fillRect(x + w * 0.24, y, w * 0.36, h);
    ctx.fillStyle = isSwamp ? "#192113" : "#331d0f";
    ctx.fillRect(x + w * 0.84, y, w * 0.16, h);

    // Subtle organic bark ridges
    ctx.save();
    ctx.strokeStyle = "rgba(32, 16, 7, 0.36)";
    ctx.lineWidth = 2.2;
    const ridgeCount = 4;
    for (let i = 1; i <= ridgeCount; i++) {
      const rx = x + (w * i) / (ridgeCount + 1) + Math.sin(seed + i) * 3;
      ctx.beginPath();
      ctx.moveTo(rx, y);
      for (let ry = y + 32; ry < y + h; ry += 36) {
        ctx.lineTo(rx + Math.sin(ry * 0.05 + seed + i) * 3.5, ry);
      }
      ctx.lineTo(rx, y + h);
      ctx.stroke();
    }

    // Highlight groove
    ctx.strokeStyle = "rgba(255, 210, 155, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.34, y);
    ctx.lineTo(x + w * 0.34, y + h);
    ctx.stroke();

    // Winding climbing vine hugging the trunk
    if (h > 70) {
      ctx.strokeStyle = "#2f8543";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const startY = isTop ? y + 10 : y + h - 10;
      const dir = isTop ? 1 : -1;
      ctx.moveTo(x + 6, startY);
      const steps = Math.min(5, Math.floor(h / 45));
      for (let s = 1; s <= steps; s++) {
        const ny = startY + dir * s * 42;
        const nx = s % 2 === 0 ? x + 8 : x + w - 8;
        ctx.quadraticCurveTo(x + w * 0.5, ny - dir * 18, nx, ny);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBlossom(ctx, x, y, glowing) {
    ctx.save();
    if (glowing) {
      ctx.fillStyle = "rgba(116, 255, 224, 0.24)";
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    const petalColor = glowing ? "#76ffde" : "#ff7e8a";
    ctx.fillStyle = petalColor;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffe566";
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawCurrencyPickup(ctx, b, mapId, time) {
    const bob = Math.sin(time * 4.2 + b.phase) * 6;
    const x = b.x;
    const y = b.y + bob;

    ctx.save();
    ctx.translate(x, y);

    if (mapId === "ice") {
      // Glowing 6-pointed Snowflake currency!
      ctx.rotate(time * 1.1 + b.phase);
      ctx.fillStyle = "rgba(130, 232, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.moveTo(7, -4);
        ctx.lineTo(10, 0);
        ctx.lineTo(7, 4);
        ctx.moveTo(-7, -4);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-7, 4);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#8cf0ff";
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (mapId === "desert") {
      // Sparkling Oasis Water Drop currency!
      ctx.fillStyle = "rgba(62, 215, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 2, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#36c9ff";
      ctx.strokeStyle = "#0b5c8c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(13, 0, 12, 13, 0, 13);
      ctx.bezierCurveTo(-12, 13, -13, 0, 0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#d4f7ff";
      ctx.beginPath();
      ctx.ellipse(-3.5, 2, 2.6, 5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (mapId === "swamp") {
      // Gleaming Gold Coin currency!
      const spinX = 0.65 + 0.35 * Math.abs(Math.cos(time * 3 + b.phase));
      ctx.fillStyle = "rgba(255, 224, 88, 0.2)";
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(spinX, 1);
      ctx.fillStyle = "#ffd642";
      ctx.strokeStyle = "#8c5704";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#fff6b8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Jungle default: Golden Banana!
    ctx.rotate(Math.sin(time * 2.5 + b.phase) * 0.16);
    ctx.fillStyle = "rgba(255, 224, 88, 0.18)";
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 236, 120, 0.26)";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffd93b";
    ctx.strokeStyle = "#9c6306";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -9);
    ctx.quadraticCurveTo(10, -4, 12, 11);
    ctx.quadraticCurveTo(-4, 10, -11, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#fff8bd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(4, -1, 7, 7);
    ctx.stroke();

    ctx.fillStyle = "#6e4710";
    ctx.fillRect(-13, -11, 4, 4);

    ctx.restore();
  }

  _drawAnchors(ctx, state, biome) {
    const W = this.viewWidth;
    const nextAnchor = state.previewAnchor;
    const activeAnchor = state.vine.active ? state.vine.anchor : null;

    for (const a of state.anchors) {
      if (a.x + 60 < state.cameraX || a.x - 60 > state.cameraX + W) continue;

      const isActive = activeAnchor && activeAnchor.id === a.id;
      const isNext = !state.vine.active && nextAnchor && nextAnchor.id === a.id;

      // Woody hanging branch stem from upper canopy
      ctx.strokeStyle = "#4d2f1a";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, 0);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();

      // Leafy collar at anchor
      ctx.fillStyle = "#2b8244";
      ctx.beginPath();
      ctx.ellipse(a.x - 9, a.y - 3, 9, 4.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(a.x + 9, a.y - 3, 9, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing golden target reticle on the anchor that SPACE will grab next
      if (isNext || isActive) {
        const pulse = 1 + Math.sin(state.time * 7.5) * 0.14;
        ctx.save();
        ctx.strokeStyle = isActive ? "#ffe066" : "rgba(255, 224, 102, 0.85)";
        ctx.lineWidth = isActive ? 3 : 2.2;
        if (!isActive) ctx.setLineDash(DASH_5_4);
        ctx.beginPath();
        ctx.arc(a.x, a.y, (isActive ? 17 : 19) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Glowing branch knot ring
      ctx.fillStyle = isActive
        ? "#ffe675"
        : isNext
        ? "#b4f584"
        : biome.starAlpha > 0.4
        ? "#74ffdb"
        : "#78d96e";
      ctx.strokeStyle = "#184726";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(a.x, a.y, isActive ? 9 : 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bright center dot
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(a.x - 2, a.y - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawVineAndHint(ctx, state) {
    const m = state.monkey;
    const v = state.vine;

    // Subtle dotted anticipation line toward the next grab anchor when airborne in swinging mode
    if (!state.flightMode && !v.active && state.previewAnchor && (state.mode === "PLAYING" || state.mode === "READY")) {
      const a = state.previewAnchor;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 236, 150, 0.28)";
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_6_8);
      ctx.beginPath();
      ctx.moveTo(m.x, m.y - 6);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();
      ctx.restore();
    }

    // Active living vine!
    if (v.active && v.anchor) {
      const ax = v.anchor.x;
      const ay = v.anchor.y;
      // Hand attachment point on monkey
      const handX = m.x + Math.cos(m.angle - Math.PI / 2) * 14;
      const handY = m.y + Math.sin(m.angle - Math.PI / 2) * 14;

      // Shoot-out progress animation (snappy 75ms whip extend)
      const extend = Math.min(1, v.attachAnim / 0.075);
      const tipX = lerp(handX, ax, extend);
      const tipY = lerp(handY, ay, extend);

      // Slight elastic whip wobble right on grab
      const wobbleAmp = Math.max(0, 1 - v.attachAnim / 0.26) * 16;
      const dx = tipX - handX;
      const dy = tipY - handY;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;
      const wobble = Math.sin(v.attachAnim * 48) * wobbleAmp;

      const midX = (handX + tipX) * 0.5 + nx * wobble;
      const midY = (handY + tipY) * 0.5 + ny * wobble;

      ctx.save();
      // Vine dark outline
      ctx.strokeStyle = "#164d24";
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Inner bright jungle vine green
      ctx.strokeStyle = "#5ad45f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Small sprouting leaves along the vine
      const leafCount = Math.max(2, Math.floor(dist / 42));
      for (let i = 1; i < leafCount; i++) {
        const t = i / leafCount;
        const omt = 1 - t;
        const lx = omt * omt * handX + 2 * omt * t * midX + t * t * tipX;
        const ly = omt * omt * handY + 2 * omt * t * midY + t * t * tipY;
        const side = i % 2 === 0 ? 1 : -1;
        const leafAng = Math.atan2(dy, dx) + side * 0.85;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(leafAng);
        ctx.fillStyle = i % 2 === 0 ? "#7ee66e" : "#3ea849";
        ctx.beginPath();
        ctx.ellipse(5, 0, 6.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  _drawSpeedRing(ctx, ring, time) {
    const pulse = 1 + Math.sin(time * 7 + ring.phase) * 0.06;
    const alpha = ring.triggered ? 0.25 : 1;

    ctx.save();
    ctx.translate(ring.x, ring.y);
    ctx.globalAlpha = alpha;

    // Outer luminous cyan/gold aura (fast concentric circles, zero gradient allocations)
    ctx.fillStyle = "rgba(110, 250, 255, 0.14)";
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius * 1.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 214, 72, 0.14)";
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Perspective vertical ellipse Flight Portal ring (GD Ship / Jetpack portal!)
    ctx.strokeStyle = "#6ef8ff";
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radius * 0.46 * pulse, ring.radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#ffe675";
    ctx.lineWidth = 2.8;
    ctx.setLineDash(DASH_10_8);
    ctx.lineDashOffset = -time * 58;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radius * 0.46 * pulse, ring.radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    // Mini glowing Jet/Plane silhouette emblem inside the portal
    const bob = Math.sin(time * 6 + ring.phase) * 3;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(11, bob);
    ctx.lineTo(-4, bob - 8);
    ctx.lineTo(-1, bob - 2);
    ctx.lineTo(-11, bob - 5);
    ctx.lineTo(-8, bob);
    ctx.lineTo(-11, bob + 5);
    ctx.lineTo(-1, bob + 2);
    ctx.lineTo(-4, bob + 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawTotemGlyph(ctx, scale = 1, mapId = "jungle") {
    ctx.save();
    ctx.scale(scale, scale);

    if (mapId === "ice") {
      // Faceted glowing Blue Ice Gem!
      ctx.fillStyle = "#2bb8ff";
      ctx.strokeStyle = "#0b4978";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(15, -6);
      ctx.lineTo(11, 14);
      ctx.lineTo(0, 22);
      ctx.lineTo(-11, 14);
      ctx.lineTo(-15, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#b5f3ff";
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(8, -5);
      ctx.lineTo(0, 4);
      ctx.lineTo(-11, -5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -13, 4, 6);
      ctx.restore();
      return;
    }

    if (mapId === "desert") {
      // Winged Golden Egyptian Amulet with glowing turquoise Eye/Jewel!
      ctx.fillStyle = "#f2b824";
      ctx.strokeStyle = "#6e4204";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.lineTo(-7, -10);
      ctx.lineTo(-7, 4);
      ctx.lineTo(-18, 6);
      ctx.closePath();
      ctx.moveTo(22, -4);
      ctx.lineTo(7, -10);
      ctx.lineTo(7, 4);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -11, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-4, -4, 8, 22);
      ctx.strokeRect(-4, -4, 8, 22);
      ctx.fillRect(-10, 2, 20, 5);
      ctx.strokeRect(-10, 2, 20, 5);

      ctx.fillStyle = "#29f2e4";
      ctx.beginPath();
      ctx.arc(0, -11, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d6fffa";
      ctx.fillRect(-2, -13, 2, 2);
      ctx.restore();
      return;
    }

    if (mapId === "swamp") {
      // Radiant Sparkling Swamp Diamond!
      ctx.fillStyle = "#4ff5ff";
      ctx.strokeStyle = "#0b5c78";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(12, -14);
      ctx.lineTo(20, -2);
      ctx.lineTo(0, 20);
      ctx.lineTo(-20, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#d4fcff";
      ctx.beginPath();
      ctx.moveTo(-10, -13);
      ctx.lineTo(10, -13);
      ctx.lineTo(7, -2);
      ctx.lineTo(-7, -2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.lineTo(18, -2);
      ctx.moveTo(-7, -2);
      ctx.lineTo(0, 18);
      ctx.moveTo(7, -2);
      ctx.lineTo(0, 18);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Jungle default: Outstretched golden Minecraft-style Totem!
    ctx.fillStyle = "#e8a81c";
    ctx.strokeStyle = "#6e4204";
    ctx.lineWidth = 2;
    ctx.fillRect(-19, -5, 38, 9);
    ctx.strokeRect(-19, -5, 38, 9);

    ctx.fillStyle = "#fff199";
    ctx.fillRect(-17, -3, 6, 4);
    ctx.fillRect(11, -3, 6, 4);

    ctx.fillStyle = "#f2bc2e";
    ctx.fillRect(-9, -6, 18, 17);
    ctx.strokeRect(-9, -6, 18, 17);

    ctx.fillStyle = "#d99616";
    ctx.fillRect(-6, 11, 12, 8);
    ctx.strokeRect(-6, 11, 12, 8);

    ctx.fillStyle = "#2ee87c";
    ctx.fillRect(-3, 2, 6, 5);
    ctx.fillStyle = "#b8ffd4";
    ctx.fillRect(-2, 3, 2, 2);

    ctx.fillStyle = "#ffd647";
    ctx.fillRect(-10, -20, 20, 15);
    ctx.strokeRect(-10, -20, 20, 15);

    ctx.fillStyle = "#fff5b8";
    ctx.fillRect(-8, -18, 16, 3);

    ctx.fillStyle = "#18c964";
    ctx.fillRect(-7, -13, 5, 4);
    ctx.fillRect(2, -13, 5, 4);
    ctx.fillStyle = "#9effc7";
    ctx.fillRect(-6, -12, 2, 2);
    ctx.fillRect(3, -12, 2, 2);

    ctx.fillStyle = "#c98510";
    ctx.fillRect(-2, -11, 4, 5);

    ctx.restore();
  }

  _drawTotem(ctx, totem, mapId, time) {
    const bob = Math.sin(time * 3.8 + totem.phase) * 7;
    const tilt = Math.sin(time * 2.4 + totem.phase) * 0.1;

    ctx.save();
    ctx.translate(totem.x, totem.y + bob);

    const pulse = 1 + Math.sin(time * 6 + totem.phase) * 0.08;
    const haloA = mapId === "ice" || mapId === "swamp" ? "rgba(92, 238, 255, 0.2)" : "rgba(255, 224, 92, 0.18)";
    const haloB = mapId === "desert" ? "rgba(41, 242, 228, 0.22)" : "rgba(62, 245, 138, 0.2)";
    ctx.fillStyle = haloA;
    ctx.beginPath();
    ctx.arc(0, 0, 36 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = haloB;
    ctx.beginPath();
    ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const a = time * 2.6 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 28;
      const sy = Math.sin(a) * 24;
      ctx.fillStyle = i % 2 === 0 ? "#8cf5ff" : "#fff08a";
      ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
    }

    ctx.rotate(tilt);
    this._drawTotemGlyph(ctx, 1.05, mapId);
    ctx.restore();
  }

  _drawTotemPopAnimation(ctx, W, H, banner, mapId, time) {
    const progress = 1 - Math.max(0, banner.timer) / banner.duration;
    const popScale = progress < 0.18
      ? lerp(0.3, 1.7, progress / 0.18)
      : progress < 0.32
      ? lerp(1.7, 1.35, (progress - 0.18) / 0.14)
      : 1.35;
    const alpha = progress > 0.78 ? Math.max(0, (1 - progress) / 0.22) : 1;
    const spin = progress < 0.22 ? (1 - progress / 0.22) * -0.55 : Math.sin(time * 9) * 0.06;

    const cx = W * 0.5;
    const cy = H * 0.32;

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = "rgba(110, 255, 168, 0.7)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy - 26, 26 + progress * 65, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy - 26);
    ctx.rotate(spin);
    this._drawTotemGlyph(ctx, popScale, mapId);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = "rgba(8, 22, 14, 0.86)";
    ctx.fillText(banner.title, cx + 2, cy + 28);
    ctx.fillStyle = "#ffe666";
    ctx.fillText(banner.title, cx, cy + 26);

    ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = "#baffcf";
    ctx.fillText(banner.subtitle, cx, cy + 50);

    ctx.restore();
  }

  _drawAutoAimLock(ctx, monkey, target, time) {
    ctx.save();
    // Dotted emerald targeting beam from monkey blaster to locked enemy
    ctx.strokeStyle = "rgba(74, 255, 158, 0.55)";
    ctx.lineWidth = 2;
    ctx.setLineDash(DASH_7_6);
    ctx.lineDashOffset = -time * 70;
    ctx.beginPath();
    ctx.moveTo(monkey.x + 14, monkey.y + 2);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    // Spinning emerald lock-on diamond reticle around the enemy!
    ctx.translate(target.x, target.y);
    ctx.rotate(time * 3.5);
    ctx.strokeStyle = "#5cff9d";
    ctx.lineWidth = 2.6;
    const s = 22 + Math.sin(time * 12) * 2.5;
    ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
    ctx.restore();
  }

  _drawCompanionMonkey(ctx, comp, time) {
    ctx.save();
    ctx.translate(comp.x, comp.y);
    ctx.rotate(comp.angle || 0);
    ctx.scale(0.68, 0.68);

    // Emerald totem aura
    ctx.fillStyle = "rgba(74, 255, 158, 0.18)";
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering wings
    const flap = Math.sin(time * 20) * 0.35;
    ctx.save();
    ctx.translate(-5, -2);
    ctx.rotate(-0.6 + flap);
    ctx.fillStyle = "#b8ffd4";
    ctx.strokeStyle = "#19944c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-22, -20, -24, 4);
    ctx.quadraticCurveTo(-10, 6, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Mini scarf
    ctx.fillStyle = "#2ee87c";
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-24, -4 + Math.sin(time * 16) * 4);
    ctx.lineTo(-21, 4 + Math.sin(time * 16) * 4);
    ctx.closePath();
    ctx.fill();

    // Body + Belly
    ctx.fillStyle = "#9c5c30";
    ctx.strokeStyle = "#47250e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 5, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f5d7aa";
    ctx.beginPath();
    ctx.ellipse(1, 6, 7, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head + Face
    ctx.fillStyle = "#9c5c30";
    ctx.beginPath();
    ctx.arc(4, -9, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f5d7aa";
    ctx.beginPath();
    ctx.ellipse(8.5, -6.5, 7, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright eyes
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(7, -11, 3, 0, Math.PI * 2);
    ctx.arc(12, -10.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#122419";
    ctx.beginPath();
    ctx.arc(7.8, -11, 1.5, 0, Math.PI * 2);
    ctx.arc(12.7, -10.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Mini Emerald Sidekick Blaster
    ctx.save();
    ctx.translate(6, 3);
    ctx.rotate((comp.aimAngle || 0) - (comp.angle || 0));
    ctx.fillStyle = "#1e7a46";
    ctx.strokeStyle = "#0b301b";
    ctx.lineWidth = 1.8;
    this._roundRect(ctx, 2, -4.5, 18, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#74ffad";
    ctx.fillRect(6, -2.5, 9, 2.8);
    if (comp.muzzleFlash > 0) {
      ctx.fillStyle = "#b8ffd4";
      ctx.beginPath();
      ctx.arc(24, -1, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  _drawFrogRagdoll(ctx, rag) {
    const alpha = rag.life < 0.65 ? Math.max(0, rag.life / 0.65) : 1;
    const t = rag.nodes.torso;
    const h = rag.nodes.head;
    const lArm = rag.nodes.armL;
    const rArm = rag.nodes.armR;
    const lLeg = rag.nodes.legL;
    const rLeg = rag.nodes.legR;
    const tongue = rag.nodes.tongue;

    const bodyAng = Math.atan2(h.y - t.y, h.x - t.x);
    const isSpitter = rag.kind === "spitter";
    const mainColor = isSpitter ? "#a62cd6" : "#d92754";
    const darkColor = isSpitter ? "#4d106b" : "#6b0d2c";

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Flailing hind legs & webbed feet
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(lLeg.x, lLeg.y);
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(rLeg.x, rLeg.y);
    ctx.stroke();

    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(lLeg.x, lLeg.y);
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(rLeg.x, rLeg.y);
    ctx.stroke();

    // Little webbed frog feet at leg tips
    ctx.fillStyle = "#9be842";
    ctx.beginPath();
    ctx.arc(lLeg.x, lLeg.y, 4.2, 0, Math.PI * 2);
    ctx.arc(rLeg.x, rLeg.y, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Flailing front arms
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(lArm.x, lArm.y);
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(rArm.x, rArm.y);
    ctx.stroke();

    // Floppy pink ragdoll frog tongue whipping behind the head!
    ctx.strokeStyle = "#ff78a9";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.quadraticCurveTo((h.x + tongue.x) * 0.5, (h.y + tongue.y) * 0.5 + 4, tongue.x, tongue.y);
    ctx.stroke();
    ctx.fillStyle = "#ff78a9";
    ctx.beginPath();
    ctx.arc(tongue.x, tongue.y, 3, 0, Math.PI * 2);
    ctx.fill();

    // Tumbling plump torso
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(bodyAng);
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = "#2b0618";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lime belly spot
    ctx.fillStyle = "#9be842";
    ctx.beginPath();
    ctx.ellipse(2, 4, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dizzy ragdoll head with X_X eyes!
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(bodyAng);
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = "#2b0618";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bulging yellow dizzy eyes
    ctx.fillStyle = "#fff04d";
    ctx.beginPath();
    ctx.arc(3, -7, 4.3, 0, Math.PI * 2);
    ctx.arc(3, 7, 4.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1c040d";
    ctx.lineWidth = 1.6;
    this._drawXEye(ctx, 3, -7, 2.2);
    this._drawXEye(ctx, 3, 7, 2.2);
    ctx.restore();

    ctx.restore();
  }

  _drawBiomeEnemy(ctx, enemy, monkey, mapId, time) {
    if (mapId === "ice") {
      this._drawSnowGolem(ctx, enemy, time);
      return;
    }
    if (mapId === "desert") {
      this._drawScarabBeetle(ctx, enemy, time);
      return;
    }
    if (mapId === "swamp") {
      this._drawSwampBug(ctx, enemy, time);
      return;
    }
    this._drawEvilFrog(ctx, enemy, monkey, time);
  }

  _drawSnowGolem(ctx, g, time) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(Math.sin(time * 5 + g.phase) * 0.08);

    ctx.fillStyle = g.charging > 0.3 ? "rgba(110, 245, 255, 0.28)" : "rgba(160, 232, 255, 0.16)";
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#5c3b1e";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-22, -6);
    ctx.moveTo(12, 0);
    ctx.lineTo(22, -5);
    ctx.stroke();

    ctx.fillStyle = "#e8f8ff";
    ctx.strokeStyle = "#4d89b3";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 8, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1b2833";
    ctx.beginPath();
    ctx.arc(-4, 5, 1.8, 0, Math.PI * 2);
    ctx.arc(-4, 11, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f5fcff";
    ctx.beginPath();
    ctx.arc(0, -10, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#172530";
    ctx.beginPath();
    ctx.arc(-5, -11, 2.2, 0, Math.PI * 2);
    ctx.arc(2, -11, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#172530";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, -15);
    ctx.lineTo(-2, -13);
    ctx.moveTo(5, -15);
    ctx.lineTo(0, -13);
    ctx.stroke();

    ctx.fillStyle = "#ff7c24";
    ctx.beginPath();
    ctx.moveTo(-3, -8);
    ctx.lineTo(-14, -6);
    ctx.lineTo(-3, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#22a8e6";
    ctx.fillRect(-10, -2, 20, 4);

    ctx.restore();
  }

  _drawScarabBeetle(ctx, s, time) {
    ctx.save();
    ctx.translate(s.x, s.y);

    const wingFlap = Math.sin(time * 32 + s.phase) * 0.55;
    ctx.save();
    ctx.translate(2, -10);
    ctx.rotate(-0.5 + wingFlap);
    ctx.fillStyle = "rgba(255, 224, 118, 0.72)";
    ctx.strokeStyle = "#8a5608";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(8, -6, 13, 5.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = s.kind === "spitter" ? "#45206b" : "#262336";
    ctx.strokeStyle = "#f2b824";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(2, 2, 17, 12.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#ffd65c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(16, 4);
    ctx.stroke();

    ctx.strokeStyle = "#ffd65c";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.quadraticCurveTo(-24, -8, -21, 0);
    ctx.moveTo(-14, 5);
    ctx.quadraticCurveTo(-24, 11, -21, 4);
    ctx.stroke();

    ctx.fillStyle = "#ff2e44";
    ctx.beginPath();
    ctx.arc(-11, -3, 3.2, 0, Math.PI * 2);
    ctx.arc(-8, 3, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe088";
    ctx.beginPath();
    ctx.arc(-12, -4, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawSwampBug(ctx, b, time) {
    ctx.save();
    ctx.translate(b.x, b.y);

    const buzz = Math.sin(time * 38 + b.phase) * 0.6;
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(-0.4 + buzz);
    ctx.fillStyle = "rgba(176, 255, 110, 0.58)";
    ctx.strokeStyle = "#2d5918";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(6, -7, 15, 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = b.kind === "spitter" ? "#4e7a1e" : "#2e4d1c";
    ctx.strokeStyle = "#111f0a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(8, 3, 12, 8.5, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#c2ff42";
    ctx.fillRect(4, -2, 4, 10);
    ctx.fillRect(11, -1, 3.5, 9);

    ctx.fillStyle = "#243d16";
    ctx.beginPath();
    ctx.arc(-8, 1, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ff5c2b";
    ctx.beginPath();
    ctx.arc(-12, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(-8, -4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff2a8";
    ctx.beginPath();
    ctx.arc(-13, -3.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#94d946";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, -7);
    ctx.quadraticCurveTo(-18, -16, -23, -12);
    ctx.stroke();

    ctx.restore();
  }

  _drawEvilFrog(ctx, frog, monkey, time) {
    ctx.save();

    // If dangling on a toxic vine from the canopy between trees, draw the vine tether!
    if (frog.kind === "clinger") {
      ctx.strokeStyle = "#4c2259";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(frog.x, 0);
      ctx.quadraticCurveTo(frog.x + Math.sin(time * 3 + frog.phase) * 7, frog.y * 0.5, frog.x, frog.y - 14);
      ctx.stroke();
    } else if (frog.kind === "spitter") {
      // Floating mossy twig perch between the trees
      ctx.fillStyle = "#4a2c17";
      ctx.strokeStyle = "#261409";
      ctx.lineWidth = 2;
      this._roundRect(ctx, frog.x - 24, frog.y + 12, 48, 9, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#3ca84f";
      ctx.fillRect(frog.x - 20, frog.y + 10, 40, 4);
    }

    ctx.translate(frog.x, frog.y);
    const squash = frog.kind === "hopper" ? 1 + Math.sin(time * 8 + frog.phase) * 0.08 : 1;
    ctx.scale(1 / squash, squash);

    // Menacing dark toxic aura (fast concentric halo)
    ctx.fillStyle = frog.charging > 0.3 ? "rgba(218, 70, 255, 0.24)" : "rgba(180, 30, 95, 0.16)";
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    // Back frog haunches / webbed legs (facing left toward the monkey!)
    ctx.fillStyle = "#7a1444";
    ctx.strokeStyle = "#2d071b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(10, 10, 10, 7, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spiky evil dorsal crest
    ctx.fillStyle = "#ffde42";
    ctx.beginPath();
    ctx.moveTo(4, -13);
    ctx.lineTo(10, -21);
    ctx.lineTo(12, -11);
    ctx.lineTo(19, -15);
    ctx.lineTo(16, -5);
    ctx.closePath();
    ctx.fill();

    // Main plump toxic crimson-purple body
    ctx.fillStyle = frog.kind === "spitter" ? "#9824c7" : "#c9204d";
    ctx.strokeStyle = "#2b0618";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 14, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Toxic dark spots
    ctx.fillStyle = "rgba(32, 6, 22, 0.45)";
    ctx.beginPath();
    ctx.arc(8, -3, 3.4, 0, Math.PI * 2);
    ctx.arc(12, 4, 2.5, 0, Math.PI * 2);
    ctx.arc(3, 5, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Puffing venomous throat sac (expands brightly when about to spit!)
    const throatScale = 1 + (frog.charging || 0) * 0.55 + Math.sin(time * 6 + frog.phase) * 0.1;
    ctx.fillStyle = frog.charging > 0.25 ? "#b5ff4d" : "#9be842";
    ctx.beginPath();
    ctx.ellipse(-9, 8, 8 * throatScale, 5.5 * throatScale, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Bulging evil frog eye stalks
    ctx.fillStyle = frog.kind === "spitter" ? "#9824c7" : "#c7224d";
    ctx.strokeStyle = "#2b0618";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-10, -10, 6.2, 0, Math.PI * 2);
    ctx.arc(-1, -11, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing evil yellow eyes
    ctx.fillStyle = "#fff04d";
    ctx.beginPath();
    ctx.arc(-10.5, -10, 4.1, 0, Math.PI * 2);
    ctx.arc(-1.5, -11, 4.1, 0, Math.PI * 2);
    ctx.fill();

    // Slit pupils tracking the monkey
    const lookAng = Math.atan2(monkey.y - frog.y, monkey.x - frog.x);
    const px = Math.cos(lookAng) * 1.4;
    const py = Math.sin(lookAng) * 1.4;
    ctx.fillStyle = "#1c040d";
    ctx.beginPath();
    ctx.ellipse(-10.5 + px, -10 + py, 1.4, 2.9, 0, 0, Math.PI * 2);
    ctx.ellipse(-1.5 + px, -11 + py, 1.4, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Angry slanted eyebrows!
    ctx.strokeStyle = "#210411";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-16, -15);
    ctx.lineTo(-7, -11.5);
    ctx.moveTo(4, -16);
    ctx.lineTo(-4.5, -12);
    ctx.stroke();

    // Grumpy toothed mouth
    ctx.strokeStyle = "#210411";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-17, 1);
    ctx.quadraticCurveTo(-9, -2, -2, 2);
    ctx.stroke();

    // Tiny sharp fang
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-13, 0.5);
    ctx.lineTo(-11.5, 4.5);
    ctx.lineTo(-9.5, 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawVenomOrb(ctx, orb, mapId, time) {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    const pulse = 1 + Math.sin(time * 18) * 0.14;

    if (mapId === "ice") {
      ctx.fillStyle = "rgba(130, 232, 255, 0.28)";
      ctx.beginPath();
      ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f2fbff";
      ctx.strokeStyle = "#48a2d6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (mapId === "desert") {
      ctx.fillStyle = "rgba(255, 168, 48, 0.3)";
      ctx.beginPath();
      ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd65c";
      ctx.strokeStyle = "#b84512";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = "rgba(180, 48, 255, 0.28)";
    ctx.beginPath();
    ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#c8ff59";
    ctx.strokeStyle = "#6a10a8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawBullet(ctx, b) {
    ctx.save();
    const ang = Math.atan2(b.vy, b.vx);
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);

    const style = b.style || "bamboo";
    if (style === "companion" || b.homing) {
      // Glowing emerald-gold sidekick / 100% auto-aim bolt!
      ctx.strokeStyle = "#5cff9d";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.fillStyle = "#e8fff0";
      ctx.beginPath();
      ctx.ellipse(6, 0, 7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "cryo") {
      ctx.strokeStyle = "#74ebff";
      ctx.lineWidth = 6.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(2, -4.5);
      ctx.lineTo(2, 4.5);
      ctx.closePath();
      ctx.fill();
    } else if (style === "sunstaff") {
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.strokeStyle = "#fffbe0";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
    } else if (style === "bogspitter") {
      ctx.fillStyle = "rgba(155, 255, 64, 0.34)";
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a8ff3b";
      ctx.strokeStyle = "#295912";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(2, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style === "railgun") {
      // Piercing hyper-velocity cyan-white laser lance!
      ctx.strokeStyle = "rgba(110, 248, 255, 0.85)";
      ctx.lineWidth = 8.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-52, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
    } else if (style === "dragon") {
      // Roaring explosive Sunfire Dragon fireball rocket!
      ctx.fillStyle = "rgba(255, 115, 24, 0.32)";
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ff4d1a";
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.quadraticCurveTo(-8, -9, 10, 0);
      ctx.quadraticCurveTo(-8, 9, -22, 0);
      ctx.fill();

      ctx.fillStyle = "#fff6b0";
      ctx.beginPath();
      ctx.arc(4, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "shotgun") {
      // Chunky bright emerald-gold shotgun pellet
      ctx.strokeStyle = "#ffae33";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();

      ctx.fillStyle = "#fffbe0";
      ctx.beginPath();
      ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Standard / SMG glowing plasma dart
      ctx.strokeStyle = style === "smg" ? "#ffbe3b" : "#ffa834";
      ctx.lineWidth = style === "smg" ? 4.4 : 5.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();

      ctx.fillStyle = "#fff8c4";
      ctx.beginPath();
      ctx.ellipse(4, 0, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawFlightTransition(ctx, W, H, state) {
    const tr = state.flightTransition;
    const progress = 1 - Math.max(0, tr.timer) / tr.duration; // 0 -> 1
    const isExit = tr.kind === "exit";
    const mx = state.monkey.x - state.cameraX;
    const my = state.monkey.y;

    // Smooth slow-mo cinematic vignette (zero per-frame gradient allocations!)
    const env = Math.sin(progress * Math.PI);
    ctx.save();
    ctx.fillStyle = isExit ? `rgba(38, 14, 6, ${(0.36 * env).toFixed(2)})` : `rgba(4, 18, 28, ${(0.4 * env).toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);

    // Converging rings on enter, expanding shatter rings on exit!
    ctx.lineWidth = 3.5;
    ctx.setLineDash(DASH_14_10);
    for (let i = 0; i < 3; i++) {
      const p = (progress * 2.2 + i * 0.33) % 1;
      const r = isExit ? lerp(24, 130, p) : lerp(125, 26, p);
      ctx.strokeStyle = isExit
        ? (i % 2 === 0 ? `rgba(255, 140, 56, ${((1 - p) * 0.85).toFixed(2)})` : `rgba(120, 238, 138, ${((1 - p) * 0.85).toFixed(2)})`)
        : (i % 2 === 0 ? `rgba(110, 248, 255, ${((1 - p) * 0.85).toFixed(2)})` : `rgba(255, 224, 92, ${((1 - p) * 0.85).toFixed(2)})`);
      ctx.lineDashOffset = -state.time * 120 * (i % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash(DASH_EMPTY);

    // Transformation flash burst (concentric flat fills — zero gradient allocations!)
    if (!isExit && progress > 0.78) {
      const flash = Math.sin(((progress - 0.78) / 0.22) * Math.PI);
      const outerR = 110 * flash + 25;
      ctx.fillStyle = `rgba(109, 248, 255, ${(0.32 * flash).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.65 * flash).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, outerR * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center cinematic status banner + live buffer bar
    const label = isExit
      ? (progress < 0.55 ? "💥 JETPACK EJECTING!" : "🌿 BACK TO VINES — READY!")
      : (progress < 0.42
        ? "✈️ FLIGHT PORTAL ENGAGED"
        : progress < 0.8
        ? "⚡ ASSEMBLING JETPACK..."
        : "🔥 IGNITION! HOLD SPACE TO FLY");
    const bx = W * 0.5;
    const by = H * 0.29;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = FONT_POP_LG;
    ctx.fillStyle = "rgba(6, 20, 26, 0.82)";
    ctx.fillText(label, bx + 2, by + 2);
    ctx.fillStyle = isExit
      ? (progress >= 0.55 ? "#96f79c" : "#ffba66")
      : (progress >= 0.8 ? "#ffe675" : "#8bfaff");
    ctx.fillText(label, bx, by);

    // Progress bar underneath banner
    const barW = 220;
    const barH = 8;
    ctx.fillStyle = "rgba(8, 26, 32, 0.78)";
    this._roundRect(ctx, bx - barW / 2, by + 18, barW, barH, 4);
    ctx.fill();

    ctx.fillStyle = isExit ? "#6be081" : "#6ef8ff";
    this._roundRect(ctx, bx - barW / 2, by + 18, barW * Math.min(1, progress), barH, 4);
    ctx.fill();

    ctx.restore();
  }

  _drawSpeedLines(ctx, W, H, time) {
    ctx.save();
    // Subtle cyan top/bottom speed glow bands (zero per-frame radial gradients!)
    ctx.fillStyle = "rgba(62, 232, 255, 0.1)";
    ctx.fillRect(0, 0, W, 38);
    ctx.fillRect(0, H - 38, W, 38);

    // Batch supersonic horizontal wind streaks into just 2 GPU stroke calls!
    ctx.lineCap = "round";
    ctx.lineWidth = 2.2;
    for (let parity = 0; parity < 2; parity++) {
      ctx.strokeStyle = parity === 0 ? "rgba(130, 252, 255, 0.42)" : "rgba(255, 235, 130, 0.35)";
      ctx.beginPath();
      for (let i = parity; i < 14; i += 2) {
        const y = ((i * 43 + 17) % (H - 40)) + 20;
        const len = 70 + (i % 4) * 45;
        const speed = 1650 + (i % 3) * 350;
        const x = W + len - ((time * speed + i * 190) % (W + len * 2));
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCrosshair(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "rgba(255, 234, 128, 0.85)";
    ctx.lineWidth = 1.8;
    const r = 10 + Math.sin(time * 8) * 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r - 4, 0);
    ctx.lineTo(-r + 3, 0);
    ctx.moveTo(r - 3, 0);
    ctx.lineTo(r + 4, 0);
    ctx.moveTo(0, -r - 4);
    ctx.lineTo(0, -r + 3);
    ctx.moveTo(0, r - 3);
    ctx.lineTo(0, r + 4);
    ctx.stroke();

    ctx.fillStyle = "#ff5e3a";
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawMonkeyTrail(ctx, monkey, isBoosting, isFlightMode) {
    if (!monkey.trail || monkey.trail.length < 2) return;
    ctx.save();
    for (let i = 1; i < monkey.trail.length; i++) {
      const p0 = monkey.trail[i - 1];
      const p1 = monkey.trail[i];
      const frac = i / monkey.trail.length;
      if (isBoosting) {
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(105, 248, 255, ${frac * 0.72})`
          : `rgba(255, 224, 92, ${frac * 0.65})`;
        ctx.lineWidth = frac * 15;
      } else if (isFlightMode) {
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(255, 178, 56, ${frac * 0.62})`
          : `rgba(120, 245, 255, ${frac * 0.55})`;
        ctx.lineWidth = frac * 11;
      } else {
        ctx.strokeStyle = `rgba(255, 245, 196, ${frac * 0.32})`;
        ctx.lineWidth = frac * 7;
      }
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawMonkey(ctx, m, vine, boost, isFlightMode, flightTransition, isThrusting, loadout, powerups, time, mode) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);

    // Blink briefly during post-eject / armor-break invulnerability (not during Totem 20s invincibility)
    const isTotemInvincible = powerups && powerups.invincible > 0;
    if (!isTotemInvincible && m.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    const pal = (loadout && loadout.skin && loadout.skin.palette) || window.SHOP_CATALOG.skins[0].palette;
    const gunStyle = (loadout && loadout.gun && loadout.gun.stats.style) || "bamboo";
    const armorStyle = (loadout && loadout.armor && loadout.armor.stats.style) || "none";

    const isSwinging = vine.active;
    const isDead = mode === "DYING" || mode === "GAMEOVER";
    const isBoosting = !isDead && (boost.active || boost.ringTimer > 0);
    const transitionProg = flightTransition && flightTransition.active
      ? 1 - Math.max(0, flightTransition.timer) / flightTransition.duration
      : 0;
    const isExitTrans = flightTransition && flightTransition.active && flightTransition.kind === "exit";
    const isEnterTrans = flightTransition && flightTransition.active && flightTransition.kind !== "exit";
    const showJetpack = !isDead && (
      isFlightMode ||
      (isEnterTrans && transitionProg > 0.28) ||
      (isExitTrans && transitionProg < 0.65)
    );
    const jetpackScale = isFlightMode
      ? 1
      : isExitTrans
      ? Math.max(0, 1 - transitionProg / 0.65)
      : Math.min(1, Math.max(0, (transitionProg - 0.28) / 0.45));

    // 20-Second Totem Invincibility Radiant Aura!
    if (isTotemInvincible && !isDead) {
      const warnBlink = powerups.invincible < 3.0 && Math.floor(time * 16) % 2 === 0;
      ctx.save();
      ctx.fillStyle = warnBlink ? "rgba(255, 130, 70, 0.22)" : "rgba(255, 224, 72, 0.24)";
      ctx.beginPath();
      ctx.arc(0, 0, 38 + Math.sin(time * 12) * 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = warnBlink ? "#ff884d" : "#6effa8";
      ctx.lineWidth = 3;
      ctx.setLineDash(DASH_8_6);
      ctx.lineDashOffset = -time * 65;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);
      ctx.restore();
    }

    const wingSpread = isDead
      ? 0.3
      : showJetpack
      ? 1.08
      : isBoosting
      ? 0.92
      : isSwinging
      ? 0.35
      : Math.min(1, 0.72 + Math.max(0, m.vy) / 500);
    const wingFlap = isDead
      ? 0
      : showJetpack
      ? Math.sin(time * (isThrusting ? 30 : 12)) * 0.05
      : Math.sin(time * (isBoosting ? 24 : isSwinging ? 14 : 9)) * (isSwinging ? 0.08 : 0.16);

    // Optional Skin Energy Glow (fast flat alpha circle)
    if (pal.glow && !isDead) {
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Armor Energy Halo (when armor shields > 0)
    if (!isDead && m.armorShields > 0 && !isFlightMode) {
      ctx.save();
      ctx.strokeStyle = armorStyle === "titan"
        ? "rgba(255, 224, 92, 0.75)"
        : armorStyle === "cyberaegis"
        ? "rgba(102, 248, 255, 0.78)"
        : "rgba(182, 232, 174, 0.52)";
      ctx.lineWidth = 2;
      ctx.setLineDash(armorStyle === "cyberaegis" ? DASH_6_4 : DASH_EMPTY);
      ctx.beginPath();
      ctx.arc(2, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 0. Flight Mode Shield Bubble + Jetpack / GD Ship Hull!
    if (showJetpack) {
      ctx.save();
      ctx.scale(jetpackScale, jetpackScale);

      // Protective Cyan-Gold Flight Shield Bubble (fast flat translucent halo)
      ctx.fillStyle = "rgba(110, 248, 255, 0.16)";
      ctx.beginPath();
      ctx.arc(2, 0, 33, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(140, 252, 255, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(2, 0, 33, 0, Math.PI * 2);
      ctx.stroke();

      // Sleek Geometry-Dash-Ship / Jetpack Thruster Pack on back
      ctx.fillStyle = "#e6eef2";
      ctx.strokeStyle = "#1d3540";
      ctx.lineWidth = 2;
      this._roundRect(ctx, -20, -4, 15, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Gold jetpack trim stripe
      ctx.fillStyle = "#ffb92e";
      ctx.fillRect(-19, 1, 13, 4);

      // Rear jet nozzle
      ctx.fillStyle = "#324b57";
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(-27, -3);
      ctx.lineTo(-27, 11);
      ctx.lineTo(-20, 8);
      ctx.closePath();
      ctx.fill();

      // Roaring jetpack flames
      const flameOn = isThrusting || (flightTransition && flightTransition.active && transitionProg > 0.72);
      const flameLen = flameOn ? 26 + Math.sin(time * 60) * 8 : 11 + Math.sin(time * 40) * 3;
      const flameW = flameOn ? 9 : 4.5;
      ctx.fillStyle = flameOn ? "#ff7722" : "#ffaa33";
      ctx.beginPath();
      ctx.moveTo(-27, 4 - flameW);
      ctx.lineTo(-27 - flameLen, 4 + (flameOn ? 4 : 0));
      ctx.lineTo(-27, 4 + flameW);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flameOn ? "#9efcff" : "#fff4a8";
      ctx.beginPath();
      ctx.moveTo(-27, 4 - flameW * 0.5);
      ctx.lineTo(-27 - flameLen * 0.62, 4 + (flameOn ? 2 : 0));
      ctx.lineTo(-27, 4 + flameW * 0.5);
      ctx.closePath();
      ctx.fill();

      // Under-belly GD Plane mini-glider skids/wing fin
      ctx.fillStyle = "#ffb92e";
      ctx.strokeStyle = "#5c3605";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, 15);
      ctx.lineTo(18, 12);
      ctx.lineTo(24, 16);
      ctx.lineTo(-10, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // 0b. Supersonic Speed Boost Flame Aura & Nose Cone!
    if (isBoosting) {
      ctx.save();
      ctx.fillStyle = "rgba(110, 248, 255, 0.24)";
      ctx.beginPath();
      ctx.ellipse(-6, 0, 38, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(180, 255, 255, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(8, -2, 24, -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Prehensile Curling Tail
    ctx.save();
    const tailWag = Math.sin(time * 8) * 5;
    ctx.strokeStyle = pal.tail;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.bezierCurveTo(-24, 12 + tailWag, -30, -2 + tailWag, -22, -10 + tailWag * 0.6);
    ctx.stroke();
    ctx.restore();

    // 2. Back Glider Wing (Styled by equipped Skin!)
    ctx.save();
    ctx.translate(-5, -2);
    ctx.rotate(-0.45 - wingSpread * 0.45 + wingFlap);
    ctx.fillStyle = pal.wingFill;
    ctx.strokeStyle = pal.wingStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18 * wingSpread - 8, -18 * wingSpread - 4, -22 * wingSpread - 6, 2);
    ctx.quadraticCurveTo(-11, 5, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Fluttering Explorer Bandana / Cape Tails
    ctx.save();
    const scarfWave = Math.sin(time * 16) * 4;
    ctx.fillStyle = pal.scarf;
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.quadraticCurveTo(-19, -5 + scarfWave, -28, -1 + scarfWave * 1.2);
    ctx.lineTo(-24, 5 + scarfWave);
    ctx.quadraticCurveTo(-15, 2, -6, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Body
    ctx.fillStyle = pal.fur;
    ctx.strokeStyle = pal.furDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 5, 12.5, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly patch
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(1, 6, 7.5, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Equipped Armor Chestplate!
    this._drawArmorChest(ctx, armorStyle);

    // 5. Legs
    ctx.strokeStyle = pal.tail;
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (isSwinging) {
      ctx.moveTo(-5, 13);
      ctx.lineTo(3, 18);
      ctx.moveTo(2, 13);
      ctx.lineTo(10, 17);
    } else {
      ctx.moveTo(-6, 13);
      ctx.lineTo(-12, 19);
      ctx.moveTo(1, 13);
      ctx.lineTo(-4, 20);
    }
    ctx.stroke();

    // 6. Front Glider Wing
    ctx.save();
    ctx.translate(-3, 2);
    ctx.rotate(-0.18 - wingSpread * 0.35 - wingFlap);
    ctx.fillStyle = pal.wingFront;
    ctx.strokeStyle = pal.wingStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-16 * wingSpread - 8, -14 * wingSpread - 3, -19 * wingSpread - 6, 5);
    ctx.quadraticCurveTo(-8, 7, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 7. Bandana collar
    ctx.fillStyle = pal.scarf;
    ctx.beginPath();
    ctx.ellipse(2, -1, 10, 4, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // 8. Ears
    ctx.fillStyle = pal.fur;
    ctx.strokeStyle = pal.furDark;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-5, -9, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.arc(-5, -9, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // 9. Head
    ctx.fillStyle = pal.fur;
    ctx.strokeStyle = pal.furDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, -9, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face mask + snout
    ctx.fillStyle = pal.face;
    ctx.beginPath();
    ctx.ellipse(8.5, -6.5, 7.5, 6.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6.5, -11.5, 4.6, 0, Math.PI * 2);
    ctx.arc(11, -11, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair tuft (unless wearing full helm)
    if (armorStyle === "none" || armorStyle === "barkwood") {
      ctx.fillStyle = pal.tail;
      ctx.beginPath();
      ctx.moveTo(2, -20);
      ctx.quadraticCurveTo(6, -25, 9, -19);
      ctx.quadraticCurveTo(12, -23, 12, -18);
      ctx.closePath();
      ctx.fill();
    }

    // 10. Eyes & Expression
    if (isDead) {
      ctx.strokeStyle = "#2b1608";
      ctx.lineWidth = 2;
      this._drawXEye(ctx, 6.5, -11.5, 2.5);
      this._drawXEye(ctx, 11.8, -11.2, 2.5);
      ctx.fillStyle = "#521818";
      ctx.beginPath();
      ctx.arc(10.5, -4.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (pal.visor && !isFlightMode) {
      // Glowing Cyber / Ninja / Inferno Visor!
      ctx.fillStyle = pal.visor;
      ctx.strokeStyle = "#08141c";
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, 3.5, -14.2, 12.2, 5.2, 2.4);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = pal.furDark;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(10, -6.6, 3, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(6.5, -11.5, 3.1, 0, Math.PI * 2);
      ctx.arc(11.8, -11.2, 2.8, 0, Math.PI * 2);
      ctx.fill();

      const lookY = isSwinging ? -0.9 : Math.max(-0.6, Math.min(0.8, m.vy / 400));
      ctx.fillStyle = "#1b1008";
      ctx.beginPath();
      ctx.arc(7.3, -11.5 + lookY, 1.65, 0, Math.PI * 2);
      ctx.arc(12.5, -11.2 + lookY, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(6.7, -12.3 + lookY, 0.7, 0, Math.PI * 2);
      ctx.arc(12, -12 + lookY, 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pal.furDark;
      ctx.lineWidth = 1.7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(10, -6.6, 3.1, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      // Cool Aviator Goggles when in Jetpack / Plane Flight Mode!
      if (showJetpack) {
        ctx.strokeStyle = "#3a2312";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, -12);
        ctx.lineTo(4, -11.5);
        ctx.stroke();

        ctx.fillStyle = "rgba(102, 248, 255, 0.45)";
        ctx.strokeStyle = "#f5c242";
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(6.5, -11.5, 3.9, 0, Math.PI * 2);
        ctx.arc(12.2, -11.2, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Equipped Armor Helmet / Crown!
    this._drawArmorHead(ctx, armorStyle);

    // 11. Vine-Gripping Upper Arm (when swinging)
    if (isSwinging) {
      ctx.strokeStyle = pal.tail;
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(3, 0);
      ctx.lineTo(1, -15);
      ctx.stroke();

      ctx.fillStyle = pal.belly;
      ctx.beginPath();
      ctx.arc(1, -16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 12. Gun Arm & Equipped Weapon!
    ctx.save();
    const gunRelAng = (m.aimAngle || 0) - m.angle;
    const clampedGunAng = Math.max(-0.95, Math.min(0.95, gunRelAng));
    const recoil = m.gunRecoil || 0;
    ctx.translate(5, 3);
    ctx.rotate(clampedGunAng);
    ctx.translate(-recoil * 5.5, 0);

    // Arm holding grip
    ctx.strokeStyle = pal.tail;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(8, 1);
    ctx.stroke();

    // Draw custom gun art per equipped weapon!
    const muzzleX = this._drawEquippedGun(ctx, gunStyle, isBoosting);

    // Monkey hand gripping handle
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.arc(8.5, 2.5, 2.9, 0, Math.PI * 2);
    ctx.fill();

    // Muzzle flash burst on shot!
    if (m.muzzleFlash > 0) {
      const f = m.muzzleFlash / 0.08;
      ctx.fillStyle = gunStyle === "railgun"
        ? `rgba(120, 252, 255, ${f})`
        : gunStyle === "dragon"
        ? `rgba(255, 130, 30, ${f})`
        : `rgba(255, 244, 150, ${f})`;
      ctx.beginPath();
      ctx.moveTo(muzzleX, -2);
      ctx.lineTo(muzzleX + 10 + f * 9, -9 * f);
      ctx.lineTo(muzzleX + 6, -2);
      ctx.lineTo(muzzleX + 15 + f * 10, -2);
      ctx.lineTo(muzzleX + 6, 0);
      ctx.lineTo(muzzleX + 10 + f * 9, 6 * f);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();

    ctx.restore();
  }

  _drawArmorChest(ctx, style) {
    if (style === "none") return;
    ctx.save();
    if (style === "barkwood") {
      // Carved hardwood chest guard + mossy pauldron
      ctx.fillStyle = "#6e4323";
      ctx.strokeStyle = "#331b0b";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, -9, -1, 17, 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#48b856";
      ctx.beginPath();
      ctx.arc(-6, 0, 4.5, Math.PI, 0);
      ctx.fill();
    } else if (style === "knight") {
      // Gleaming steel breastplate + emerald gem
      ctx.fillStyle = "#b8c7d4";
      ctx.strokeStyle = "#334452";
      ctx.lineWidth = 1.8;
      this._roundRect(ctx, -10, -1, 18, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#3de07b";
      ctx.beginPath();
      ctx.arc(1, 5.5, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "cyberaegis") {
      // Dark exo-plate + glowing cyan reactor core
      ctx.fillStyle = "#192d3b";
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, -10, -1, 18, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#74f7ff";
      ctx.beginPath();
      ctx.arc(1, 5.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "glacier") {
      ctx.fillStyle = "#9ef0ff";
      ctx.strokeStyle = "#1b6a99";
      ctx.lineWidth = 1.7;
      this._roundRect(ctx, -10, -1, 18, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-3, 2, 6, 6);
    } else if (style === "scarabaegis") {
      ctx.fillStyle = "#e6a819";
      ctx.strokeStyle = "#6e4204";
      ctx.lineWidth = 1.7;
      this._roundRect(ctx, -10, -1, 18, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#29f2e4";
      ctx.beginPath();
      ctx.arc(1, 5.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "swampscale") {
      ctx.fillStyle = "#2b6928";
      ctx.strokeStyle = "#0c260b";
      ctx.lineWidth = 1.7;
      this._roundRect(ctx, -10, -1, 19, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9eff4d";
      ctx.fillRect(-5, 3, 10, 4);
    } else if (style === "titan") {
      // Radiant golden warplate + diamond core
      ctx.fillStyle = "#f2b824";
      ctx.strokeStyle = "#734804";
      ctx.lineWidth = 1.8;
      this._roundRect(ctx, -10, -2, 19, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9efcff";
      ctx.beginPath();
      ctx.moveTo(1, 1.5);
      ctx.lineTo(5, 5.5);
      ctx.lineTo(1, 9.5);
      ctx.lineTo(-3, 5.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawArmorHead(ctx, style) {
    if (style === "none" || style === "barkwood") return;
    ctx.save();
    if (style === "knight") {
      // Steel knight helmet dome + emerald plume
      ctx.fillStyle = "#c8d6e0";
      ctx.strokeStyle = "#384a59";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(4, -12, 11.5, Math.PI * 1.05, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#3de07b";
      ctx.beginPath();
      ctx.moveTo(-2, -23);
      ctx.quadraticCurveTo(-11, -28, -14, -19);
      ctx.quadraticCurveTo(-6, -19, 1, -21);
      ctx.closePath();
      ctx.fill();
    } else if (style === "cyberaegis") {
      // Sleek cyber helmet fin with glowing stripe
      ctx.fillStyle = "#192d3b";
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(4, -12, 11.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#74f7ff";
      ctx.fillRect(0, -24, 9, 3);
    } else if (style === "glacier") {
      ctx.fillStyle = "#9ef0ff";
      ctx.strokeStyle = "#1b6a99";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(0, -27);
      ctx.lineTo(5, -20);
      ctx.lineTo(9, -27);
      ctx.lineTo(13, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === "scarabaegis") {
      ctx.fillStyle = "#ffd647";
      ctx.strokeStyle = "#784903";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(5, -23, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#29f2e4";
      ctx.fillRect(-2, -19, 14, 3);
    } else if (style === "swampscale") {
      ctx.fillStyle = "#2b6928";
      ctx.strokeStyle = "#0c260b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(4, -12, 11.5, Math.PI * 1.05, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#b8ff59";
      ctx.beginPath();
      ctx.moveTo(2, -23);
      ctx.lineTo(6, -29);
      ctx.lineTo(9, -22);
      ctx.closePath();
      ctx.fill();
    } else if (style === "titan") {
      // Legendary horned golden battle crown!
      ctx.fillStyle = "#ffd647";
      ctx.strokeStyle = "#784903";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, -18);
      ctx.lineTo(-4, -27);
      ctx.lineTo(1, -21);
      ctx.lineTo(5, -28);
      ctx.lineTo(9, -21);
      ctx.lineTo(14, -26);
      ctx.lineTo(13, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#74f7ff";
      ctx.beginPath();
      ctx.arc(5, -21, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawEquippedGun(ctx, style, isBoosting) {
    // Handle
    ctx.fillStyle = "#4d2b14";
    ctx.fillRect(6, 0, 5, 8);

    if (style === "cryo") {
      ctx.fillStyle = "#5cc4eb";
      ctx.strokeStyle = "#144f75";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 3, -6, 23, 7.5, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#dff9ff";
      ctx.fillRect(8, -4, 15, 3);
      return 26;
    }

    if (style === "sunstaff") {
      ctx.fillStyle = "#f2b824";
      ctx.strokeStyle = "#6e4204";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 2, -5, 24, 6, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#29f2e4";
      ctx.beginPath();
      ctx.arc(26, -2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      return 30;
    }

    if (style === "bogspitter") {
      ctx.fillStyle = "#316927";
      ctx.strokeStyle = "#10290c";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 2, -7, 22, 9.5, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#b5ff4d";
      ctx.beginPath();
      ctx.arc(16, -2.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
      return 25;
    }

    if (style === "smg") {
      // Twin Coconut SMG (dual rapid barrels!)
      ctx.fillStyle = "#c98b24";
      ctx.strokeStyle = "#472c05";
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, 3, -6.5, 17, 9, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2b383d";
      ctx.fillRect(19, -5.5, 7, 2.8);
      ctx.fillRect(19, -1.5, 7, 2.8);
      ctx.fillStyle = "#ffe666";
      ctx.fillRect(7, -4.5, 7, 3);
      return 26;
    }

    if (style === "shotgun") {
      // Scatter Vine Shotgun (wide emerald blunderbuss!)
      ctx.fillStyle = "#287d44";
      ctx.strokeStyle = "#0e361b";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 2, -6.5, 20, 8.5, 3);
      ctx.fill();
      ctx.stroke();
      // Flared brass blunderbuss bell
      ctx.fillStyle = "#f2b830";
      ctx.beginPath();
      ctx.moveTo(21, -5.5);
      ctx.lineTo(28, -8);
      ctx.lineTo(28, 3.5);
      ctx.lineTo(21, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return 28;
    }

    if (style === "railgun") {
      // Plasma Rail-Cannon (long glowing cyan sci-fi barrel!)
      ctx.fillStyle = "#203342";
      ctx.strokeStyle = "#09141c";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 3, -6.5, 27, 8, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#6ef8ff";
      ctx.fillRect(7, -3.8, 21, 2.8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(12, -3.2, 14, 1.4);
      return 30;
    }

    if (style === "dragon") {
      // Sunfire Dragon Launcher (ornate crimson-gold cannon!)
      ctx.fillStyle = "#b8241c";
      ctx.strokeStyle = "#400a07";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 1, -8, 24, 10.5, 3.5);
      ctx.fill();
      ctx.stroke();
      // Gold dragon jaw fins
      ctx.fillStyle = "#ffcb3b";
      ctx.beginPath();
      ctx.moveTo(23, -8.5);
      ctx.lineTo(30, -5);
      ctx.lineTo(24, -2);
      ctx.lineTo(30, 1.5);
      ctx.lineTo(23, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffea75";
      ctx.beginPath();
      ctx.arc(19, -4.8, 2, 0, Math.PI * 2);
      ctx.fill();
      return 30;
    }

    // Default: Bamboo Blaster
    ctx.fillStyle = "#3a4b52";
    ctx.strokeStyle = "#172126";
    ctx.lineWidth = 1.6;
    this._roundRect(ctx, 4, -5.5, 19, 7.5, 2.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f2b830";
    ctx.fillRect(15, -6, 4, 8.5);
    ctx.fillStyle = "#263338";
    ctx.fillRect(21, -4.5, 4.5, 5.5);

    ctx.fillStyle = isBoosting ? "#6df8ff" : "#ff9b2e";
    ctx.fillRect(7.5, -4, 6, 3.2);
    return 25;
  }

  _drawXEye(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r);
    ctx.lineTo(x - r, y + r);
    ctx.stroke();
  }

  _drawParticles(ctx, particles) {
    if (particles.length === 0) return;
    ctx.save();
    ctx.lineWidth = 2.5;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;

      if (p.kind === "leaf") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.48, p.rot, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "sparkle") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "ring") {
        ctx.strokeStyle = p.color;
        const radius = p.size * (1 + (1 - alpha) * 2.2);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawPopups(ctx, popups) {
    if (popups.length === 0) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let lastFont = "";
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      const alpha = Math.max(0, pop.life / pop.maxLife);
      ctx.globalAlpha = alpha;
      const font = pop.size >= 21 ? FONT_POP_LG : FONT_POP_SM;
      if (font !== lastFont) {
        ctx.font = font;
        lastFont = font;
      }
      ctx.fillStyle = "rgba(10, 28, 18, 0.78)";
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  _drawGround(ctx, cameraX, W, H, biome, mapId) {
    const gy = this.groundY;
    const gh = H - gy;

    ctx.fillStyle = biome.groundSoilA || "#352012";
    ctx.fillRect(cameraX - 40, gy, W + 80, gh + 20);
    ctx.fillStyle = biome.groundSoilB || "#21130a";
    ctx.fillRect(cameraX - 40, gy + 24, W + 80, gh);

    ctx.fillStyle = biome.groundMid || "#2b7e40";
    ctx.fillRect(cameraX - 40, gy, W + 80, 14);
    ctx.fillStyle = biome.groundTop || "#52c25d";
    ctx.fillRect(cameraX - 40, gy, W + 80, 5);

    const step = 34;
    const startIdx = Math.floor((cameraX - 60) / step);
    const endIdx = Math.ceil((cameraX + W + 60) / step);

    // Batch all grass blades into just 2 GPU fill calls (down from ~45 calls/frame!)
    for (let parity = 0; parity < 2; parity++) {
      ctx.fillStyle = parity === 0 ? (biome.grassA || "#48b856") : (biome.grassB || "#2f8f44");
      ctx.beginPath();
      for (let i = startIdx; i <= endIdx; i++) {
        if ((i & 1) !== parity) continue;
        const gx = i * step;
        const seed = Math.abs(Math.sin(i * 19.3) * 1234.5) % 1;
        const h = 7 + seed * 9;
        if (mapId === "desert") {
          ctx.moveTo(gx + 26, gy + 4);
          ctx.arc(gx + 14, gy + 4, 12, Math.PI, 0);
        } else {
          ctx.moveTo(gx, gy + 3);
          ctx.lineTo(gx + 5, gy - h);
          ctx.lineTo(gx + 11, gy + 3);
          ctx.closePath();
        }
      }
      ctx.fill();
    }

    // Batch decorative floor pebbles/mushrooms into 1 fill call
    ctx.fillStyle = mapId === "ice" ? "#ffffff" : mapId === "swamp" ? "#b8ff4d" : "#ffd261";
    ctx.beginPath();
    for (let i = startIdx; i <= endIdx; i++) {
      if (i % 5 !== 0) continue;
      const gx = i * step;
      ctx.moveTo(gx + 21.2, gy + 2);
      ctx.arc(gx + 18, gy + 2, 3.2, Math.PI, 0);
    }
    ctx.fill();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
}

window.JungleRenderer = JungleRenderer;
window.BIOMES = BIOMES;
