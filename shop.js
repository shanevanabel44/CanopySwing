// XP & Currency economy, Unlockable Biome Maps, Skins, Guns, and Armor catalog for Canopy Swing

const MAP_CATALOG = [
  {
    id: "jungle",
    order: 0,
    name: "Emerald Jungle",
    shortName: "Jungle",
    icon: "🌴",
    currencyIcon: "🍌",
    currencyName: "Bananas",
    totemName: "Golden Totem",
    enemyName: "Evil Tree Frogs",
    xpRequired: 0,
    price: 0,
    requires: null,
    desc: "Lush sunlit rainforest canopies swarming with evil tree frogs.",
    theme: {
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
      canopyDark: "#123b26",
      canopyA: "#1b5936",
      canopyB: "#226b3f",
      groundTop: "#52c25d",
      groundMid: "#2b7e40",
      groundSoilA: "#352012",
      groundSoilB: "#21130a",
      grassA: "#48b856",
      grassB: "#2f8f44",
    },
  },
  {
    id: "ice",
    order: 1,
    name: "Frostbite Peaks",
    shortName: "Ice Biome",
    icon: "❄️",
    currencyIcon: "❄️",
    currencyName: "Snowflakes",
    totemName: "Blue Ice Gem",
    enemyName: "Snow Golems",
    xpRequired: 750,
    price: 75,
    requires: "jungle",
    desc: "Razor-sharp icicle caverns patrolled by frosty Snow Golems.",
    theme: {
      skyTop: [14, 42, 86],
      skyMid: [58, 126, 184],
      skyBot: [198, 238, 255],
      sunColor: [224, 248, 255],
      rayAlpha: 0.13,
      farHill: [62, 108, 152],
      midTree: [38, 78, 122],
      nearTree: [24, 56, 96],
      mist: [212, 244, 255],
      firefly: [230, 250, 255],
      starAlpha: 0.35,
      canopyDark: "#173c63",
      canopyA: "#2d6ea3",
      canopyB: "#5ea6d9",
      groundTop: "#eefaff",
      groundMid: "#b2e2f7",
      groundSoilA: "#3a6e96",
      groundSoilB: "#1d3d5c",
      grassA: "#d8f5ff",
      grassB: "#9bd7f2",
    },
  },
  {
    id: "desert",
    order: 2,
    name: "Sunscorch Dunes",
    shortName: "Desert",
    icon: "🏜️",
    currencyIcon: "💧",
    currencyName: "Water Drops",
    totemName: "Egyptian Amulet",
    enemyName: "Evil Scarab Beetles",
    xpRequired: 2000,
    price: 150,
    requires: "ice",
    desc: "Scorching cactus canyons ruled by armored Evil Scarab Beetles.",
    theme: {
      skyTop: [142, 58, 34],
      skyMid: [232, 134, 62],
      skyBot: [255, 224, 152],
      sunColor: [255, 236, 160],
      rayAlpha: 0.18,
      farHill: [176, 98, 52],
      midTree: [146, 76, 38],
      nearTree: [110, 52, 24],
      mist: [255, 212, 148],
      firefly: [255, 232, 150],
      starAlpha: 0,
      canopyDark: "#6e3819",
      canopyA: "#9e5524",
      canopyB: "#c47133",
      groundTop: "#f7cf79",
      groundMid: "#d99d43",
      groundSoilA: "#a36324",
      groundSoilB: "#6b3b12",
      grassA: "#e3aa4d",
      grassB: "#ba7d2c",
    },
  },
  {
    id: "swamp",
    order: 3,
    name: "Murkwater Swamp",
    shortName: "Swamp",
    icon: "🐊",
    currencyIcon: "🪙",
    currencyName: "Gold Coins",
    totemName: "Swamp Diamond",
    enemyName: "Swamp Bugs & Monster Vines",
    xpRequired: 4000,
    price: 250,
    requires: "desert",
    desc: "Overgrown bog full of giant bugs & floor-reaching Swamp Monster vines (press C to slice!).",
    theme: {
      skyTop: [16, 34, 28],
      skyMid: [36, 74, 54],
      skyBot: [108, 142, 86],
      sunColor: [204, 240, 152],
      rayAlpha: 0.09,
      farHill: [28, 54, 40],
      midTree: [20, 42, 30],
      nearTree: [12, 28, 20],
      mist: [148, 212, 134],
      firefly: [180, 255, 110],
      starAlpha: 0.45,
      canopyDark: "#0e2418",
      canopyA: "#1b3d26",
      canopyB: "#265232",
      groundTop: "#497d32",
      groundMid: "#294f20",
      groundSoilA: "#1b2e17",
      groundSoilB: "#0f1c0d",
      grassA: "#58993b",
      grassB: "#336324",
    },
  },
];

const SHOP_CATALOG = {
  skins: [
    {
      id: "scout",
      biome: "jungle",
      name: "Jungle Scout",
      icon: "🐒",
      price: 0,
      desc: "Classic flying monkey with crimson scarf and leafy wings.",
      statsText: "Balanced starter",
      stats: { speedMult: 1.0, boostChargeMult: 1.0, coinMult: 1.0, xpMult: 1.0, swingStrength: 1.0, fireRateMult: 1.0, boostDrainMult: 1.0, slashReach: 1.0 },
      palette: {
        fur: "#8a4f28", furDark: "#47250e", tail: "#6e3d1e", belly: "#f2cfa0", face: "#f5d4a6",
        scarf: "#e84545", wingFill: "#e3f5d0", wingFront: "rgba(246, 255, 224, 0.94)", wingStroke: "#2d753b",
        glow: null, visor: null,
      },
    },
    {
      id: "cyber",
      biome: "jungle",
      name: "Cyber Chimp",
      icon: "🤖",
      price: 60,
      desc: "Neon-wired canopy runner with holo wings and cyan visor.",
      statsText: "+25% Slow-Mo Charge · +6% Speed",
      stats: { speedMult: 1.06, boostChargeMult: 1.25, coinMult: 1.0, xpMult: 1.05, swingStrength: 1.05, fireRateMult: 1.05, boostDrainMult: 0.95, slashReach: 1.0 },
      palette: {
        fur: "#1f3d5e", furDark: "#0b1a2e", tail: "#162d47", belly: "#9be8ff", face: "#b8f2ff",
        scarf: "#00e5ff", wingFill: "rgba(92, 245, 255, 0.72)", wingFront: "rgba(170, 252, 255, 0.85)", wingStroke: "#00a6c7",
        glow: "rgba(0, 229, 255, 0.22)", visor: "#00f7ff",
      },
    },
    {
      id: "yeti",
      biome: "ice",
      name: "Frost Yeti Monkey",
      icon: "❄️",
      price: 95,
      desc: "Snowy glacial ape with crystal wings and icy fur.",
      statsText: "+25% Currency Gain · +10% Speed",
      stats: { speedMult: 1.1, boostChargeMult: 1.15, coinMult: 1.25, xpMult: 1.1, swingStrength: 1.12, fireRateMult: 1.06, boostDrainMult: 0.92, slashReach: 1.05 },
      palette: {
        fur: "#dff6ff", furDark: "#3c6f96", tail: "#bfe8fa", belly: "#ffffff", face: "#ccecff",
        scarf: "#28c2ff", wingFill: "#b5efff", wingFront: "rgba(224, 249, 255, 0.94)", wingStroke: "#2c8fc7",
        glow: "rgba(130, 232, 255, 0.22)", visor: "#6ef8ff",
      },
    },
    {
      id: "golden",
      biome: "jungle",
      name: "Golden Sun Kong",
      icon: "👑",
      price: 140,
      desc: "Radiant golden fur with royal emerald cape and treasure aura.",
      statsText: "+35% Currency Gain · +12% Speed",
      stats: { speedMult: 1.12, boostChargeMult: 1.15, coinMult: 1.35, xpMult: 1.1, swingStrength: 1.12, fireRateMult: 1.08, boostDrainMult: 0.95, slashReach: 1.05 },
      palette: {
        fur: "#e6aa19", furDark: "#7a4e05", tail: "#c78b0c", belly: "#fff3b8", face: "#fff4c2",
        scarf: "#18b865", wingFill: "#fff39c", wingFront: "rgba(255, 248, 185, 0.95)", wingStroke: "#b87a09",
        glow: "rgba(255, 218, 72, 0.24)", visor: null,
      },
    },
    {
      id: "pharaoh",
      biome: "desert",
      name: "Pharaoh Sand Ape",
      icon: "🏜️",
      price: 185,
      desc: "Ancient desert monarch draped in gold and turquoise.",
      statsText: "+30% XP · +20% Currency · ⚠️ +20% Speed",
      stats: { speedMult: 1.2, boostChargeMult: 1.18, coinMult: 1.2, xpMult: 1.3, swingStrength: 1.18, fireRateMult: 1.12, boostDrainMult: 0.92, slashReach: 1.1 },
      palette: {
        fur: "#c98b3e", furDark: "#5e360c", tail: "#a36824", belly: "#ffebb5", face: "#ffe6a8",
        scarf: "#1fd4c8", wingFill: "#ffd66b", wingFront: "rgba(255, 232, 148, 0.94)", wingStroke: "#a8640b",
        glow: "rgba(255, 198, 72, 0.22)", visor: "#29f2e4",
      },
    },
    {
      id: "shadow",
      biome: "jungle",
      name: "Shadow Ninja Ape",
      icon: "🥷",
      price: 220,
      desc: "Stealthy midnight shinobi with violet smoke wings.",
      statsText: "+30% Swing Strength · +20% Machete · ⚠️ +25% Speed",
      stats: { speedMult: 1.25, boostChargeMult: 1.2, coinMult: 1.15, xpMult: 1.15, swingStrength: 1.3, fireRateMult: 1.15, boostDrainMult: 0.9, slashReach: 1.2 },
      palette: {
        fur: "#231e30", furDark: "#0c0912", tail: "#181421", belly: "#73698c", face: "#d8c7ba",
        scarf: "#ff2e55", wingFill: "rgba(148, 76, 255, 0.78)", wingFront: "rgba(182, 118, 255, 0.88)", wingStroke: "#4d1799",
        glow: "rgba(162, 82, 255, 0.22)", visor: "#ff335c",
      },
    },
    {
      id: "bogstalker",
      biome: "swamp",
      name: "Bog Stalker Ape",
      icon: "🐊",
      price: 265,
      desc: "Swamp-forged machete hunter with toxic bog wings.",
      statsText: "+40% Machete Reach · +25% XP · ⚠️ +30% Speed",
      stats: { speedMult: 1.3, boostChargeMult: 1.22, coinMult: 1.25, xpMult: 1.25, swingStrength: 1.25, fireRateMult: 1.15, boostDrainMult: 0.86, slashReach: 1.4 },
      palette: {
        fur: "#2d5230", furDark: "#0f2111", tail: "#213d23", belly: "#a5db74", face: "#b8e38a",
        scarf: "#c2ff42", wingFill: "#4d8c3e", wingFront: "rgba(128, 212, 86, 0.92)", wingStroke: "#1c4015",
        glow: "rgba(146, 255, 84, 0.22)", visor: "#d4ff4d",
      },
    },
    {
      id: "inferno",
      biome: "desert",
      name: "Inferno Magma Ape",
      icon: "🔥",
      price: 320,
      desc: "Volcanic guardian with blazing flame wings and hyper-charge.",
      statsText: "+25% Slow-Mo Time · +20% Fire Rate · ⚠️ +40% Speed",
      stats: { speedMult: 1.4, boostChargeMult: 1.3, coinMult: 1.25, xpMult: 1.25, swingStrength: 1.28, fireRateMult: 1.2, boostDrainMult: 0.75, slashReach: 1.25 },
      palette: {
        fur: "#521614", furDark: "#240706", tail: "#7a1d14", belly: "#ff9b38", face: "#ffd08a",
        scarf: "#ffdd33", wingFill: "#ff6b1a", wingFront: "rgba(255, 196, 54, 0.94)", wingStroke: "#b32400",
        glow: "rgba(255, 110, 28, 0.24)", visor: "#ffea59",
      },
    },
  ],

  guns: [
    {
      id: "bamboo",
      biome: "jungle",
      name: "Bamboo Blaster",
      icon: "🔫",
      price: 0,
      desc: "Reliable jungle sidearm firing crisp golden plasma bolts.",
      statsText: "Semi-Auto · Standard Power",
      stats: { cooldown: 0.175, bulletSpeed: 880, pellets: 1, spread: 0, pierce: false, explosive: 0, knockback: 1.0, autoFire: false, style: "bamboo" },
    },
    {
      id: "smg",
      biome: "jungle",
      name: "Twin Coconut SMG",
      icon: "⚡",
      price: 70,
      desc: "Dual-barrel brass SMG—hold F or Click for full-auto spray!",
      statsText: "Full-Auto (Hold F) · 1.8x Fire Rate",
      stats: { cooldown: 0.095, bulletSpeed: 980, pellets: 1, spread: 0.04, pierce: false, explosive: 0, knockback: 1.15, autoFire: true, style: "smg" },
    },
    {
      id: "cryo",
      biome: "ice",
      name: "Cryo Frost Rifle",
      icon: "❄️",
      price: 115,
      desc: "Glacial crystal carbine launching razor-fast ice lances.",
      statsText: "High Velocity · Wide Frost Hit · 1.45x Force",
      stats: { cooldown: 0.155, bulletSpeed: 1180, pellets: 1, spread: 0, pierce: false, explosive: 0, knockback: 1.45, autoFire: false, style: "cryo" },
    },
    {
      id: "shotgun",
      biome: "jungle",
      name: "Scatter Vine Shotgun",
      icon: "💥",
      price: 150,
      desc: "Wide-bore jungle blunderbuss firing a 3-bolt fan blast.",
      statsText: "3-Way Spread · 1.65x Ragdoll Launch",
      stats: { cooldown: 0.25, bulletSpeed: 860, pellets: 3, spread: 0.17, pierce: false, explosive: 0, knockback: 1.65, autoFire: false, style: "shotgun" },
    },
    {
      id: "sunstaff",
      biome: "desert",
      name: "Pharaoh Sun Staff",
      icon: "☀️",
      price: 200,
      desc: "Solar desert relic firing twin piercing golden sunbeams.",
      statsText: "2-Bolt Piercing Sunbeam · 1.75x Force",
      stats: { cooldown: 0.22, bulletSpeed: 1220, pellets: 2, spread: 0.06, pierce: true, explosive: 0, knockback: 1.75, autoFire: false, style: "sunstaff" },
    },
    {
      id: "railgun",
      biome: "ice",
      name: "Plasma Rail-Cannon",
      icon: "🔷",
      price: 240,
      desc: "Hyper-velocity cyan energy lance that pierces everything.",
      statsText: "Piercing Laser · +50% Velocity · 1.9x Force",
      stats: { cooldown: 0.21, bulletSpeed: 1320, pellets: 1, spread: 0, pierce: true, explosive: 0, knockback: 1.9, autoFire: false, style: "railgun" },
    },
    {
      id: "bogspitter",
      biome: "swamp",
      name: "Venom Bog Cannon",
      icon: "🧪",
      price: 295,
      desc: "Swamp bio-blaster lobbing explosive toxic acid bursts.",
      statsText: "2-Way Acid Splash (70px) · 2.1x Force",
      stats: { cooldown: 0.24, bulletSpeed: 920, pellets: 2, spread: 0.09, pierce: false, explosive: 72, knockback: 2.1, autoFire: false, style: "bogspitter" },
    },
    {
      id: "dragon",
      biome: "desert",
      name: "Sunfire Dragon Launcher",
      icon: "🐉",
      price: 360,
      desc: "Fires explosive solar rockets with huge ragdoll splash.",
      statsText: "Explosive Splash Blast · 2.4x Ragdoll Power",
      stats: { cooldown: 0.28, bulletSpeed: 820, pellets: 1, spread: 0, pierce: false, explosive: 105, knockback: 2.4, autoFire: false, style: "dragon" },
    },
  ],

  armors: [
    {
      id: "none",
      biome: "jungle",
      name: "No Armor",
      icon: "🌿",
      price: 0,
      desc: "Light and unencumbered—pure vine-swinging reflexes.",
      statsText: "0 Armor Shields",
      stats: { maxShields: 0, thorns: false, boostChargeBonus: 0, xpBonus: 0, slashBonus: 0, strengthMult: 1.0, speedBonus: 0, invulnBonus: 0, style: "none" },
    },
    {
      id: "barkwood",
      biome: "jungle",
      name: "Barkwood Buckler",
      icon: "🪵",
      price: 65,
      desc: "Carved ancient hardwood chestplate that absorbs one crash.",
      statsText: "1 Shield (No Regen) · +12% Strength · +4% Speed",
      stats: { maxShields: 1, thorns: false, boostChargeBonus: 0, xpBonus: 0, slashBonus: 0, strengthMult: 1.12, speedBonus: 0.04, invulnBonus: 0, style: "barkwood" },
    },
    {
      id: "glacier",
      biome: "ice",
      name: "Glacier Crystal Mail",
      icon: "❄️",
      price: 120,
      desc: "Crystalline frost armor with shattering ice-nova thorns.",
      statsText: "1 Shield · Frost Thorns · +10% Speed",
      stats: { maxShields: 1, thorns: true, boostChargeBonus: 0.1, xpBonus: 0.08, slashBonus: 0.05, strengthMult: 1.16, speedBonus: 0.1, invulnBonus: 0.1, style: "glacier" },
    },
    {
      id: "knight",
      biome: "jungle",
      name: "Iron Vine Knight",
      icon: "🛡️",
      price: 160,
      desc: "Forged steel knight helm & plate with thorny blast on break.",
      statsText: "1 Shield · Thorns Blast · +20% Strength · +8% Speed",
      stats: { maxShields: 1, thorns: true, boostChargeBonus: 0, xpBonus: 0.05, slashBonus: 0.1, strengthMult: 1.2, speedBonus: 0.08, invulnBonus: 0.1, style: "knight" },
    },
    {
      id: "scarabaegis",
      biome: "desert",
      name: "Scarab Gold Aegis",
      icon: "🪲",
      price: 220,
      desc: "Gilded desert war-plate blessed for rapid XP mastery.",
      statsText: "2 Shields · +25% XP Gain · ⚠️ +20% Speed",
      stats: { maxShields: 2, thorns: true, boostChargeBonus: 0.1, xpBonus: 0.25, slashBonus: 0.1, strengthMult: 1.18, speedBonus: 0.2, invulnBonus: 0.12, style: "scarabaegis" },
    },
    {
      id: "cyberaegis",
      biome: "ice",
      name: "Cyber-Aegis Exo",
      icon: "💠",
      price: 280,
      desc: "High-tech exo-suit with overdrive thrusters and barrier.",
      statsText: "1 Shield · +20% Slow-Mo Charge · +12% Speed",
      stats: { maxShields: 1, thorns: true, boostChargeBonus: 0.2, xpBonus: 0.1, slashBonus: 0.1, strengthMult: 1.25, speedBonus: 0.12, invulnBonus: 0.15, style: "cyberaegis" },
    },
    {
      id: "swampscale",
      biome: "swamp",
      name: "Swamp Scale Armor",
      icon: "🐊",
      price: 330,
      desc: "Gator-scale bog plate engineered for slicing monster vines.",
      statsText: "2 Shields · +35% Machete Reach · ⚠️ +24% Speed",
      stats: { maxShields: 2, thorns: true, boostChargeBonus: 0.12, xpBonus: 0.15, slashBonus: 0.35, strengthMult: 1.3, speedBonus: 0.24, invulnBonus: 0.16, style: "swampscale" },
    },
    {
      id: "titan",
      biome: "desert",
      name: "Golden Titan Plate",
      icon: "⚔️",
      price: 420,
      desc: "Legendary diamond-gold warplate with twin shields and max force.",
      statsText: "2 Shields · Thorns · Max Strength · ⚠️ +30% Speed",
      stats: { maxShields: 2, thorns: true, boostChargeBonus: 0.15, xpBonus: 0.2, slashBonus: 0.25, strengthMult: 1.4, speedBonus: 0.3, invulnBonus: 0.2, style: "titan" },
    },
  ],
};

const STORAGE_SHOP_KEY = "canopy_swing_shop_v2";
const ENDLESS_XP_REQUIRED = 5000;

class CanopyShop {
  constructor() {
    this.data = this._load();
    this.activeTab = "maps";
    this.onChange = null;
  }

  _defaultData() {
    return {
      currency: 0,
      xp: 0,
      prestige: 0,
      unlockedMaps: ["jungle"],
      equippedMap: "jungle",
      ownedSkins: ["scout"],
      ownedGuns: ["bamboo"],
      ownedArmors: ["none"],
      equippedSkin: "scout",
      equippedGun: "bamboo",
      equippedArmor: "none",
    };
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_SHOP_KEY);
      if (!raw) return this._defaultData();
      const parsed = JSON.parse(raw);
      const def = this._defaultData();
      // Seamlessly migrate old `coins` field into `currency`
      const rawCurr = Number.isFinite(parsed.currency)
        ? parsed.currency
        : Number.isFinite(parsed.coins)
        ? parsed.coins
        : 0;
      const unlockedMaps = Array.isArray(parsed.unlockedMaps) && parsed.unlockedMaps.includes("jungle")
        ? parsed.unlockedMaps
        : def.unlockedMaps;
      const equippedMap = unlockedMaps.includes(parsed.equippedMap) ? parsed.equippedMap : "jungle";
      return {
        currency: Math.max(0, Math.floor(rawCurr)),
        xp: Number.isFinite(parsed.xp) && parsed.xp >= 0 ? Math.floor(parsed.xp) : 0,
        prestige: Number.isFinite(parsed.prestige) && parsed.prestige >= 0 ? Math.floor(parsed.prestige) : 0,
        unlockedMaps,
        equippedMap,
        ownedSkins: Array.isArray(parsed.ownedSkins) ? parsed.ownedSkins : def.ownedSkins,
        ownedGuns: Array.isArray(parsed.ownedGuns) ? parsed.ownedGuns : def.ownedGuns,
        ownedArmors: Array.isArray(parsed.ownedArmors) ? parsed.ownedArmors : def.ownedArmors,
        equippedSkin: parsed.equippedSkin || def.equippedSkin,
        equippedGun: parsed.equippedGun || def.equippedGun,
        equippedArmor: parsed.equippedArmor || def.equippedArmor,
      };
    } catch {
      return this._defaultData();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_SHOP_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage errors
    }
  }

  getCurrency() {
    return this.data.currency;
  }

  getCoins() {
    return this.data.currency;
  }

  getXP() {
    return this.data.xp;
  }

  getPrestige() {
    return this.data.prestige || 0;
  }

  getPrestigeMult() {
    return Math.pow(2, this.getPrestige());
  }

  canPrestige() {
    return this.canPlayEndless();
  }

  performPrestige() {
    const check = this.canPrestige();
    if (!check.ok) return { ok: false, check };
    const nextPrestige = this.getPrestige() + 1;
    const fresh = this._defaultData();
    fresh.prestige = nextPrestige;
    this.data = fresh;
    this._save();
    if (this.onChange) this.onChange();
    return { ok: true, prestige: nextPrestige, mult: this.getPrestigeMult() };
  }

  hardReset() {
    this.data = this._defaultData();
    this.activeTab = "maps";
    try {
      localStorage.removeItem(STORAGE_SHOP_KEY);
      localStorage.removeItem("canopy_swing_shop_v1");
    } catch {
      // ignore storage errors
    }
    this._save();
    if (this.onChange) this.onChange();
  }

  addCurrency(amount, deferSave = false) {
    const gained = Math.max(0, Math.round(amount));
    if (gained <= 0) return 0;
    this.data.currency += gained;
    if (!deferSave) {
      this._save();
      if (this.onChange) this.onChange();
    }
    return gained;
  }

  addCoins(amount, deferSave = false) {
    return this.addCurrency(amount, deferSave);
  }

  addXP(amount, deferSave = false) {
    const gained = Math.max(0, Math.round(amount));
    if (gained <= 0) return 0;
    this.data.xp += gained;
    if (!deferSave) {
      this._save();
      if (this.onChange) this.onChange();
    }
    return gained;
  }

  flushSave() {
    this._save();
  }

  getEquippedMap() {
    return MAP_CATALOG.find((m) => m.id === this.data.equippedMap) || MAP_CATALOG[0];
  }

  isMapUnlocked(id) {
    return this.data.unlockedMaps.includes(id);
  }

  canPlayEndless() {
    const totalMaps = MAP_CATALOG.length;
    const unlockedCount = MAP_CATALOG.filter((m) => this.data.unlockedMaps.includes(m.id)).length;
    const allMapsUnlocked = unlockedCount >= totalMaps;
    const xp = this.data.xp;
    const ok = allMapsUnlocked && xp >= ENDLESS_XP_REQUIRED;
    return {
      ok,
      allMapsUnlocked,
      unlockedCount,
      totalMaps,
      xp,
      xpRequired: ENDLESS_XP_REQUIRED,
    };
  }

  canUnlockMap(id) {
    const map = MAP_CATALOG.find((m) => m.id === id);
    if (!map) return { ok: false, reason: "not_found" };
    if (this.isMapUnlocked(id)) return { ok: true, reason: "already_unlocked" };
    if (map.requires && !this.isMapUnlocked(map.requires)) {
      const prev = MAP_CATALOG.find((m) => m.id === map.requires);
      return { ok: false, reason: "locked_order", prevName: prev ? prev.shortName : map.requires };
    }
    if (this.data.xp < map.xpRequired) {
      return { ok: false, reason: "need_xp", neededXP: map.xpRequired - this.data.xp };
    }
    if (this.data.currency < map.price) {
      return { ok: false, reason: "need_currency", neededCurrency: map.price - this.data.currency };
    }
    return { ok: true, reason: "ready" };
  }

  unlockOrSelectMap(id) {
    const map = MAP_CATALOG.find((m) => m.id === id);
    if (!map) return { ok: false, reason: "not_found" };
    if (this.isMapUnlocked(id)) {
      this.data.equippedMap = id;
      this._save();
      if (this.onChange) this.onChange();
      return { ok: true, action: "selected", map };
    }
    const check = this.canUnlockMap(id);
    if (!check.ok) return check;

    this.data.currency -= map.price;
    this.data.unlockedMaps.push(id);
    this.data.equippedMap = id;
    this._save();
    if (this.onChange) this.onChange();
    return { ok: true, action: "unlocked", map };
  }

  getEquippedSkin() {
    return SHOP_CATALOG.skins.find((s) => s.id === this.data.equippedSkin) || SHOP_CATALOG.skins[0];
  }

  getEquippedGun() {
    return SHOP_CATALOG.guns.find((g) => g.id === this.data.equippedGun) || SHOP_CATALOG.guns[0];
  }

  getEquippedArmor() {
    return SHOP_CATALOG.armors.find((a) => a.id === this.data.equippedArmor) || SHOP_CATALOG.armors[0];
  }

  getCombinedStats() {
    const skin = this.getEquippedSkin().stats;
    const gun = this.getEquippedGun().stats;
    const armor = this.getEquippedArmor().stats;
    const prestige = this.getPrestige();
    const mult = this.getPrestigeMult(); // 1x at P0, 2x at P1, 4x at P2, 8x at P3...
    const speedPrestigeScale = 1.0 + 0.15 * prestige; // Gentle +15% speed trade-off per Prestige

    const speedBonus = (skin.speedMult - 1.0) + (armor.speedBonus || 0);
    const boostChargeBonus = (skin.boostChargeMult - 1.0) + (armor.boostChargeBonus || 0);
    const boostDrainReduction = Math.max(0, 1.0 - skin.boostDrainMult);
    const coinBonus = Math.max(0, skin.coinMult - 1.0);
    const xpBonus = Math.max(0, (skin.xpMult || 1.0) - 1.0) + (armor.xpBonus || 0);
    const swingBonus = Math.max(0, skin.swingStrength * armor.strengthMult - 1.0);
    const slashBonus = Math.max(0, (skin.slashReach || 1.0) - 1.0) + (armor.slashBonus || 0);
    const gunRateBonus = Math.max(0, 0.175 / gun.cooldown - 1.0);
    const skinRateBonus = Math.max(0, skin.fireRateMult - 1.0);
    const totalFireRate = 1.0 + (gunRateBonus + skinRateBonus) * mult;
    const bulletSpeedBonus = Math.max(0, gun.bulletSpeed - 880);
    const knockbackBonus = Math.max(0, gun.knockback * armor.strengthMult - 1.0);

    return {
      prestige,
      prestigeMult: mult,
      speedMult: Math.min(2.3, 1.0 + speedBonus * speedPrestigeScale),
      boostChargeMult: 1.0 + boostChargeBonus * mult,
      boostDrainMult: Math.max(0.25, 1.0 - boostDrainReduction * mult),
      coinMult: 1.0 + coinBonus * mult,
      xpMult: 1.0 + xpBonus * mult,
      swingStrength: Math.min(3.5, 1.0 + swingBonus * mult),
      slashReach: Math.min(3.2, 1.0 + slashBonus * mult),
      fireCooldown: Math.max(0.045, 0.175 / totalFireRate),
      bulletSpeed: Math.min(2400, (gun.bulletSpeed < 880 ? gun.bulletSpeed : 880) + bulletSpeedBonus * mult),
      pellets: gun.pellets,
      spread: gun.spread,
      pierce: gun.pierce,
      explosive: gun.explosive > 0 ? Math.min(260, Math.round(gun.explosive * (1 + 0.5 * (mult - 1)))) : 0,
      knockback: 1.0 + knockbackBonus * mult,
      maxShields: armor.maxShields > 0 ? armor.maxShields * mult : 0,
      thorns: Boolean(armor.thorns),
      invulnBonus: Math.min(1.2, (armor.invulnBonus || 0) * mult),
    };
  }

  isOwned(category, id) {
    if (category === "skins") return this.data.ownedSkins.includes(id);
    if (category === "guns") return this.data.ownedGuns.includes(id);
    if (category === "armors") return this.data.ownedArmors.includes(id);
    return false;
  }

  isEquipped(category, id) {
    if (category === "skins") return this.data.equippedSkin === id;
    if (category === "guns") return this.data.equippedGun === id;
    if (category === "armors") return this.data.equippedArmor === id;
    return false;
  }

  buyOrEquip(category, id) {
    const list = SHOP_CATALOG[category];
    if (!list) return { ok: false, reason: "invalid" };
    const item = list.find((it) => it.id === id);
    if (!item) return { ok: false, reason: "not_found" };

    if (this.isOwned(category, id)) {
      this._equip(category, id);
      return { ok: true, action: "equipped", item };
    }

    if (this.data.currency < item.price) {
      return { ok: false, reason: "insufficient_currency", needed: item.price - this.data.currency };
    }

    this.data.currency -= item.price;
    if (category === "skins") this.data.ownedSkins.push(id);
    if (category === "guns") this.data.ownedGuns.push(id);
    if (category === "armors") this.data.ownedArmors.push(id);
    this._equip(category, id);
    return { ok: true, action: "purchased", item };
  }

  _equip(category, id) {
    if (category === "skins") this.data.equippedSkin = id;
    if (category === "guns") this.data.equippedGun = id;
    if (category === "armors") this.data.equippedArmor = id;
    this._save();
    if (this.onChange) this.onChange();
  }
}

window.MAP_CATALOG = MAP_CATALOG;
window.SHOP_CATALOG = SHOP_CATALOG;
window.ENDLESS_XP_REQUIRED = ENDLESS_XP_REQUIRED;
window.CanopyShop = CanopyShop;
