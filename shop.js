// Coin economy, Skins, Guns, and Armor catalog + persistent loadout for Canopy Swing

const SHOP_CATALOG = {
  skins: [
    {
      id: "scout",
      name: "Jungle Scout",
      icon: "🐒",
      price: 0,
      desc: "Classic flying monkey with crimson scarf and leafy wings.",
      statsText: "Balanced starter",
      stats: { speedMult: 1.0, boostChargeMult: 1.0, coinMult: 1.0, swingStrength: 1.0, fireRateMult: 1.0, boostDrainMult: 1.0 },
      palette: {
        fur: "#8a4f28",
        furDark: "#47250e",
        tail: "#6e3d1e",
        belly: "#f2cfa0",
        face: "#f5d4a6",
        scarf: "#e84545",
        wingFill: "#e3f5d0",
        wingFront: "rgba(246, 255, 224, 0.94)",
        wingStroke: "#2d753b",
        glow: null,
        visor: null,
      },
    },
    {
      id: "cyber",
      name: "Cyber Chimp",
      icon: "🤖",
      price: 60,
      desc: "Neon-wired canopy runner with holo wings and cyan visor.",
      statsText: "+12% Speed · +25% Boost Charge",
      stats: { speedMult: 1.12, boostChargeMult: 1.25, coinMult: 1.0, swingStrength: 1.05, fireRateMult: 1.05, boostDrainMult: 0.95 },
      palette: {
        fur: "#1f3d5e",
        furDark: "#0b1a2e",
        tail: "#162d47",
        belly: "#9be8ff",
        face: "#b8f2ff",
        scarf: "#00e5ff",
        wingFill: "rgba(92, 245, 255, 0.72)",
        wingFront: "rgba(170, 252, 255, 0.85)",
        wingStroke: "#00a6c7",
        glow: "rgba(0, 229, 255, 0.35)",
        visor: "#00f7ff",
      },
    },
    {
      id: "golden",
      name: "Golden Sun Kong",
      icon: "👑",
      price: 140,
      desc: "Radiant golden fur with royal emerald cape and coin aura.",
      statsText: "+18% Speed · +35% Coins Earned",
      stats: { speedMult: 1.18, boostChargeMult: 1.15, coinMult: 1.35, swingStrength: 1.12, fireRateMult: 1.08, boostDrainMult: 0.95 },
      palette: {
        fur: "#e6aa19",
        furDark: "#7a4e05",
        tail: "#c78b0c",
        belly: "#fff3b8",
        face: "#fff4c2",
        scarf: "#18b865",
        wingFill: "#fff39c",
        wingFront: "rgba(255, 248, 185, 0.95)",
        wingStroke: "#b87a09",
        glow: "rgba(255, 218, 72, 0.42)",
        visor: null,
      },
    },
    {
      id: "shadow",
      name: "Shadow Ninja Ape",
      icon: "🥷",
      price: 220,
      desc: "Stealthy midnight shinobi with violet smoke wings.",
      statsText: "+24% Speed · +30% Swing Strength",
      stats: { speedMult: 1.24, boostChargeMult: 1.2, coinMult: 1.15, swingStrength: 1.3, fireRateMult: 1.15, boostDrainMult: 0.9 },
      palette: {
        fur: "#231e30",
        furDark: "#0c0912",
        tail: "#181421",
        belly: "#73698c",
        face: "#d8c7ba",
        scarf: "#ff2e55",
        wingFill: "rgba(148, 76, 255, 0.78)",
        wingFront: "rgba(182, 118, 255, 0.88)",
        wingStroke: "#4d1799",
        glow: "rgba(162, 82, 255, 0.38)",
        visor: "#ff335c",
      },
    },
    {
      id: "inferno",
      name: "Inferno Magma Ape",
      icon: "🔥",
      price: 320,
      desc: "Volcanic guardian with blazing flame wings and hyper-charge.",
      statsText: "+30% Speed · +25% Boost Time · +20% Fire Rate",
      stats: { speedMult: 1.3, boostChargeMult: 1.3, coinMult: 1.25, swingStrength: 1.28, fireRateMult: 1.2, boostDrainMult: 0.75 },
      palette: {
        fur: "#521614",
        furDark: "#240706",
        tail: "#7a1d14",
        belly: "#ff9b38",
        face: "#ffd08a",
        scarf: "#ffdd33",
        wingFill: "#ff6b1a",
        wingFront: "rgba(255, 196, 54, 0.94)",
        wingStroke: "#b32400",
        glow: "rgba(255, 110, 28, 0.45)",
        visor: "#ffea59",
      },
    },
  ],

  guns: [
    {
      id: "bamboo",
      name: "Bamboo Blaster",
      icon: "🔫",
      price: 0,
      desc: "Reliable jungle sidearm firing crisp golden plasma bolts.",
      statsText: "Semi-Auto · Standard Power",
      stats: { cooldown: 0.175, bulletSpeed: 880, pellets: 1, spread: 0, pierce: false, explosive: 0, knockback: 1.0, autoFire: false, style: "bamboo" },
    },
    {
      id: "smg",
      name: "Twin Coconut SMG",
      icon: "⚡",
      price: 70,
      desc: "Dual-barrel brass SMG—hold F or Click for full-auto spray!",
      statsText: "Full-Auto (Hold F) · 1.8x Fire Rate",
      stats: { cooldown: 0.095, bulletSpeed: 980, pellets: 1, spread: 0.04, pierce: false, explosive: 0, knockback: 1.15, autoFire: true, style: "smg" },
    },
    {
      id: "shotgun",
      name: "Scatter Vine Shotgun",
      icon: "💥",
      price: 150,
      desc: "Wide-bore jungle blunderbuss firing a 3-bolt fan blast.",
      statsText: "3-Way Spread · 1.6x Ragdoll Launch",
      stats: { cooldown: 0.25, bulletSpeed: 860, pellets: 3, spread: 0.17, pierce: false, explosive: 0, knockback: 1.65, autoFire: false, style: "shotgun" },
    },
    {
      id: "railgun",
      name: "Plasma Rail-Cannon",
      icon: "🔷",
      price: 240,
      desc: "Hyper-velocity cyan energy lance that pierces everything.",
      statsText: "Piercing Laser · +50% Velocity · 1.9x Force",
      stats: { cooldown: 0.21, bulletSpeed: 1320, pellets: 1, spread: 0, pierce: true, explosive: 0, knockback: 1.9, autoFire: false, style: "railgun" },
    },
    {
      id: "dragon",
      name: "Sunfire Dragon Launcher",
      icon: "🐉",
      price: 360,
      desc: "Fires explosive solar rockets with huge frog-launching splash.",
      statsText: "Explosive Splash Blast · 2.4x Ragdoll Power",
      stats: { cooldown: 0.28, bulletSpeed: 820, pellets: 1, spread: 0, pierce: false, explosive: 105, knockback: 2.4, autoFire: false, style: "dragon" },
    },
  ],

  armors: [
    {
      id: "none",
      name: "No Armor",
      icon: "🌿",
      price: 0,
      desc: "Light and unencumbered—pure vine-swinging reflexes.",
      statsText: "0 Armor Shields",
      stats: { maxShields: 0, thorns: false, boostChargeBonus: 0, strengthMult: 1.0, speedBonus: 0, invulnBonus: 0, style: "none" },
    },
    {
      id: "barkwood",
      name: "Barkwood Buckler",
      icon: "🪵",
      price: 65,
      desc: "Carved ancient hardwood chestplate that absorbs one crash.",
      statsText: "1 Shield (No Regen) · +12% Ragdoll Strength",
      stats: { maxShields: 1, thorns: false, boostChargeBonus: 0, strengthMult: 1.12, speedBonus: 0.02, invulnBonus: 0, style: "barkwood" },
    },
    {
      id: "knight",
      name: "Iron Vine Knight",
      icon: "🛡️",
      price: 160,
      desc: "Forged steel knight helm & plate with thorny frog blast on break.",
      statsText: "1 Shield · Thorns Blast · +20% Swing Strength",
      stats: { maxShields: 1, thorns: true, boostChargeBonus: 0, strengthMult: 1.2, speedBonus: 0.05, invulnBonus: 0.1, style: "knight" },
    },
    {
      id: "cyberaegis",
      name: "Cyber-Aegis Exo",
      icon: "💠",
      price: 280,
      desc: "High-tech exo-suit with overdrive thrusters and reinforced barrier.",
      statsText: "1 Shield · +20% Boost Charge · +10% Speed",
      stats: { maxShields: 1, thorns: true, boostChargeBonus: 0.2, strengthMult: 1.25, speedBonus: 0.1, invulnBonus: 0.15, style: "cyberaegis" },
    },
    {
      id: "titan",
      name: "Golden Titan Plate",
      icon: "⚔️",
      price: 420,
      desc: "Legendary diamond-gold warplate with twin shields and max force.",
      statsText: "2 Shields (No Regen) · Thorns · +14% Speed & Max Strength",
      stats: { maxShields: 2, thorns: true, boostChargeBonus: 0.15, strengthMult: 1.4, speedBonus: 0.14, invulnBonus: 0.2, style: "titan" },
    },
  ],
};

const STORAGE_SHOP_KEY = "canopy_swing_shop_v1";

class CanopyShop {
  constructor() {
    this.data = this._load();
    this.activeTab = "skins";
    this.onChange = null;
  }

  _defaultData() {
    return {
      coins: 0,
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
      return {
        coins: Number.isFinite(parsed.coins) && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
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

  getCoins() {
    return this.data.coins;
  }

  addCoins(amount, deferSave = false) {
    const gained = Math.max(0, Math.round(amount));
    if (gained <= 0) return 0;
    this.data.coins += gained;
    if (!deferSave) {
      this._save();
      if (this.onChange) this.onChange();
    }
    return gained;
  }

  flushSave() {
    this._save();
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

    return {
      speedMult: skin.speedMult + armor.speedBonus,
      boostChargeMult: skin.boostChargeMult + (armor.boostChargeBonus || 0),
      boostDrainMult: skin.boostDrainMult,
      coinMult: skin.coinMult,
      swingStrength: skin.swingStrength * armor.strengthMult,
      fireCooldown: gun.cooldown / skin.fireRateMult,
      bulletSpeed: gun.bulletSpeed,
      pellets: gun.pellets,
      spread: gun.spread,
      pierce: gun.pierce,
      explosive: gun.explosive,
      knockback: gun.knockback * armor.strengthMult,
      maxShields: armor.maxShields,
      thorns: Boolean(armor.thorns),
      invulnBonus: armor.invulnBonus,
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

    if (this.data.coins < item.price) {
      return { ok: false, reason: "insufficient_coins", needed: item.price - this.data.coins };
    }

    this.data.coins -= item.price;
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

window.SHOP_CATALOG = SHOP_CATALOG;
window.CanopyShop = CanopyShop;
