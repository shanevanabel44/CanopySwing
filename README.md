# Canopy Swing — Flying Monkey 🐒🌿✈️

A Flappy Bird-inspired endless arcade game starring a flying monkey that swings through treetops on living vines, blasts biome enemies into ragdolls, slices living Swamp Monsters with a machete, transforms into a Jetpack Ship, collects rare Power-Up Totems, and unlocks new Biomes, Skins, Guns, and Armor in the Store.

## Controls
- **Hold `SPACE`** (or left side of screen on mobile) — Shoot a vine & swing, or fly upward in **Flight Mode**
- **`Click` / `F`** (or `🔫 SHOOT` on mobile) — Fire your equipped weapon (semi-auto; Twin Coconut SMG & Full-Auto Totem support hold-to-fire)
- **`C`** (or `🔪 SLICE` on mobile) — Swipe your Machete to slice living Swamp Monsters, close enemies, and incoming projectiles
- **`SHIFT` / `E` / `Right-Click`** (or `⚡ BOOST` on mobile) — Activate Turbo Speed Boost
- **`S`** — Open Store & Map Discovery · **`P`** Pause · **`R`** Restart · **`M`** Mute

## Biomes & Map Discovery
Unlock maps in order by earning **XP** (from passing obstacles and defeating enemies) and spending biome currency:

| Order | Biome | Obstacles | Enemies | Power-Up Totem | Currency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Emerald Jungle** | Jungle Trees | Evil Tree Frogs | Golden Totem | Bananas 🍌 |
| 2 | **Frostpeak Glacier** | Sharp Icicles | Snow Golems | Blue Ice Gem | Snowflakes ❄️ |
| 3 | **Sunscorched Dunes** | Giant Cacti | Evil Scarab Beetles | Egyptian Amulet | Water Drops 💧 |
| 4 | **Cursed Bayou** | Overgrown Swamp Trees + Living Swamp Monsters | Swamp Bugs & Bog Monsters | Swamp Diamond | Gold Coins 🪙 |

## Update Notes

### v2.0 — Biomes, Living Swamp Monster, Store Overhaul & Performance Boost
- **4 Unlockable Biomes & Map Discovery:** Added progressive map unlocking (**Jungle → Ice → Desert → Swamp**) with custom obstacles, enemies, totems, currencies, and matching biome themes.
- **XP & Currency Overhaul:** Passing obstacles and eliminating enemies now award **XP** (required to unlock new maps), while collectible **Bananas / Snowflakes / Water Drops / Gold Coins** serve as currency for Skins, Guns, Armor, and Maps.
- **Living Swamp Monster & Machete (`C`):** Swamp Monsters lurk beneath the bog floor, erupt upward as you approach, and actively lunge thorny dark-green vine arms toward your height. Press **`C`** (or **🔪 SLICE** on mobile) to sever them for bonus XP and Boost.
- **New Biome Gear:** Added themed Skins, Guns, and Armor/Shields across all four biomes.
- **Upgraded Store UI:** Larger arcade-framed Store & Map Discovery menu styled dynamically to match your active biome, with a 2-column gear grid and XP unlock progress bars.
- **Performance & Lag Fixes:** Switched to an opaque 2D canvas, capped DPR at `1.5×`, cached biome themes with zero per-frame gradient allocations, batched parallax/canopy/ground/mote GPU draw calls, removed live `backdrop-filter` blur, and deferred `localStorage` saves until run end.
- **Fresh Save Reset (`v2`):** Reset save keys so everyone starts fresh at `0` XP, `0` currency, and Jungle unlocked.

### v1.5 — Power-Up Totems, Flight Buffers & Difficulty Tuning
- **Rare Power-Up Totems:** Spawn every 30–50 trees with a random effect: **Full-Auto**, **Extra Shield**, **100% Auto-Aim**, **20s Invincibility**, or a **Companion Monkey**.
- **Flight Mode Transitions:** Added a 2-second slow-motion transformation buffer entering Jetpack Flight Mode and a 1-second slow-motion ejection buffer returning to Vine Swing Mode on crash.
- **Gameplay & Balance Polish:** Gradual speed and enemy difficulty ramp peaking around score `200`, speed-scaled gravity in Swing Mode only (constant gravity in Jetpack Mode), semi-auto firing (full-auto exclusive to the SMG and Full-Auto Totem), tighter obstacle hitboxes, and reworked non-regenerating shields (max 2).
