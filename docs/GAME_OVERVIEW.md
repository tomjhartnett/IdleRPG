# IdleRPG — Game Overview

What the game is, how it plays, and how each system actually works **as currently
implemented**. Where the code and the UI disagree, or where a system is defined but not
wired up, it says so explicitly — those cases are tracked in [DEV_REVIEW.md](./DEV_REVIEW.md).

---

## 1. What it is

A browser-based idle RPG built in Angular. The player picks a class, then watches an
auto-battling character grind through an endless ladder of level-scaled monsters,
spending the resulting loot and currencies across six progression systems.

There is no manual combat input. The player's decisions are all *meta*: what to equip,
what to reinforce, which relic to wear, where to spend research and prestige points, and
when to reset.

- **Platform:** Angular SPA, runs entirely client-side
- **Persistence:** 5 save slots in `localStorage`, with optional backend sync
- **Session shape:** genuinely idle — combat proceeds on timers whether or not the player acts

---

## 2. The core loop

```
        ┌─────────────────────────────────────────────┐
        │                                             │
        ▼                                             │
   Spawn monster  ──►  Auto-combat  ──►  Win?  ──yes──┤
   (at player level)    (timed swings)     │          │
                                           no         │
                                           │          │
                                    ┌──────▼──────┐   │
                                    │ Auto mode?  │   │
                                    └──┬───────┬──┘   │
                                    yes│       │no    │
                                       ▼       ▼      │
                                   Rebirth   Run ends │
                                       │              │
                                       └──────────────┘

   Every win awards: XP · 1 gold · 1 research credit · 1 prestige XP · a loot roll
```

One fight is a few seconds at normal speed. The player's involvement is checking in
periodically to spend currencies.

### Spending loop

| Currency | Earned from | Spent on | Survives rebirth? |
|---|---|---|---|
| Gold | 1/kill + boss lumps | Smithing reinforcement | No |
| Research credits | 1/kill | Research Bank upgrades | **Yes** |
| Prestige XP | 1/kill | Prestige path tiers | **Yes** |
| Set tokens | Milestone bosses | Buying missing set pieces | **Yes** |
| Relic XP | Combat XP | Relic levels (automatic) | **Yes** |
| Bestiary kills | Killing new monster affixes | Permanent stat bonuses (automatic) | **Yes** |

The design intent is clear and sound: gold is the disposable per-run currency, everything
else is permanent progression that makes the next run faster.

---

## 3. Character

### Classes

Three classes, chosen once at new-game:

| Class | Str | Agi | Int | Sta | Spi | Primary |
|---|---|---|---|---|---|---|
| Warrior | 12 | 8 | 5 | 10 | 5 | Strength |
| Rogue | 8 | 12 | 6 | 8 | 6 | Agility |
| Mage | 5 | 7 | 12 | 7 | 9 | Intellect |

> **Not wired up:** each class defines passive modifiers (e.g. `warrior_armor_bonus`,
> `warrior_melee_bonus`), but `AppComponent.loadNewGame()` logs them under a standing
> `// TODO: Apply passives to player`. Class choice currently affects nothing at runtime —
> the starting stat spread above is not applied to the created `Player` either.

### Stats and derived values

Five primary stats feed everything:

| Derived | Formula |
|---|---|
| Max HP | `level × 10 + stamina + spirit` |
| Max Mana | `level × 10 + spirit × 5` |
| Base armour | `agility × 2` (plus gear armour) |
| Damage bonus | `strength / 10` (as a %) |
| Crit chance | `100 × s / (s + 1000 + level × 40)` where `s = (agility + intellect) / 2` |
| Dodge chance | `100 × a / (a + 1000 + level × 40)` where `a = agility` |
| Damage reduction | `min(0.9, armour / (armour + 5000 + level × 100))` |
| EHP | `maxHp / ((1 − dodge) × (1 − DR))` |

Crit, dodge and DR all use soft-cap curves that scale against player level, so raw stat
growth has diminishing returns — a sensible design that stops any one stat running away.

### Levelling

`xpToNextLevel = round(10 × level^1.4)`. Each level grants a skill point and a full heal.

Seven skills exist (`Healing Touch`, `Smite`, `Masterful Strikes`, `Iron Defense`,
`Keen Eye`, `Mana Surge`, `Evasive Maneuvers`) with skill points spent on them.

---

## 4. Combat

Combat is resolved by independent timers, not turns. Each attack profile
(`minDmg`, `maxDmg`, `attSpd`) fires on its own repeating interval:

- **Player** attacks repeat every `attSpd × 1000ms × (1 − relicSpeedReduction)`
- **Monster** attacks repeat every `attSpd × 1000ms`

Fast Mode collapses the 1000ms tick to 1ms, running the same fight ~1000× faster:

```ts
get defaultTick(): number {
  return this.is_testing_mode && !this.is_slow_test_mode ? 1 : 1000;
}
```

> Note the conjunction: **Fast Mode does nothing unless Auto is also enabled.** Toggling
> Fast Mode on its own has no visible effect.

Each swing:

1. Roll crit — `floor(random × 100) + 1 <= critChance`. A crit multiplies damage by
   `2 + relicCritDamageBonus`.
2. Roll base damage — uniform across the attack's min/max range.
3. Target applies DR, then rolls dodge (a dodge zeroes the hit entirely).

Combat ends when either side reaches 0 HP. The player is healed to full at the start of
every fight, so damage does not carry between fights.

> The shared damage roll lives in `src/app/utils/combat-math.ts` and is used by both the
> live game and the balance simulation.

### Monsters

Monsters spawn at the player's current level with a rarity
(Common → Uncommon → Rare → Epic → Legendary → Boss) that scales their HP and damage.
They also carry an **affix** (e.g. "of the Nimble", "the Titan") which drives the Bestiary.

**Bosses appear every 50 levels** (`isMilestoneBossLevel` = `level % 50 === 0`) and drop
set pieces plus set tokens.

> **Inconsistency:** the Sets page and several code comments state bosses appear "every 25
> levels". The code says 50. See DEV_REVIEW §2.1.

---

## 5. Items

### Slots and rarity

14 equipment slots: Head, Neck, Shoulders, Back, Chest, Wrists, Hands, Waist, Legs, Feet,
Finger, Trinket, Main Hand, Off Hand.

Seven tiers: **Common → Uncommon → Rare → Epic → Legendary → Mythic**, plus **Set** items
which sit outside the ladder.

Every item rolls a **quality** percentage, so two items of the same level and rarity vary.
Weapons carry a damage range and attack speed; armour carries armour and stat rolls.

### The item filter

The heart of the idle experience. Configurable on the combat page:

- **Automatically filter items** — auto-resolve loot instead of prompting
- **Automatically equip upgrades** (except Main Hand) — equip anything that scores higher
- **Auto-absorb items to upgrade set items** — reroll vault set pieces up to the new level
- **Per-stat weights** — Strength, Stamina, Agility, Intellect, Spirit, Armor, MinDmg,
  MaxDmg, AttSpd. Items are scored against these weights and the higher score wins.

Main Hand is special-cased: a new weapon replaces the equipped one only if its DPS exceeds
the current weapon's by 1.5× (or 1× if the drop is a *lower* rarity).

> These toggles read as conveniences but are load-bearing — see DEV_REVIEW §3.2.

---

## 6. Progression systems

Features unlock by level:

| Level | Unlocks |
|---|---|
| 5 | Smithing |
| 10 | Relics |
| 15 | Bestiary |
| 20 | Research Bank |
| 25 | Item Sets |
| 50 | Prestige |

### Rebirth

The game's central reset mechanic, and the least explained.

When triggered, `upgradeWeapon()`:
1. Promotes the Main Hand one rarity tier (Common → Uncommon → … → Mythic)
2. Creates a **brand new level-1 player** with that weapon — all other gear is lost
3. Re-equips the best set pieces from the vault, regenerated at the new level
4. Adds bonus starting levels from the Phoenix Feather relic (`+1 per 5 relic levels`)

It fires when `canUpgradeWeapon` holds — the weapon is not yet Mythic **and**
`weapon.level <= player.level × 2` — and Auto mode is on.

> **Important:** this is checked after **every kill**, not only on death. The practical
> effect is that the player's level is pinned near `weaponLevel / 2` until the weapon
> reaches Mythic, producing a saw-tooth level curve. The UI button for this is labelled
> "Upgrade Weapon?", which gives no hint that it wipes the character. See DEV_REVIEW §1.1.

### Smithing (level 5)

Reinforce any equipped item. Each reinforcement adds **+10% to that item's stats**. The
panel previews the exact stat and EHP delta plus the gold cost before committing — the
clearest spender screen in the game.

Cost **doubles per reinforcement level** while the stat gain stays flat, so returns fall
off sharply after roughly +8.

### Relics (level 10)

15 relics, each granting a passive (crit chance, armour, gold/kill, EXP gain, attack
speed, rebirth levels, rare drop chance…). **Only one may be equipped at a time.**

The equipped relic gains XP from combat and levels up, increasing its bonus. At **level 50
a relic ascends**: its bonus becomes permanent even when unequipped, freeing the slot.

This is the best-explained system in the game — every relic states its exact per-level value.

### Bestiary (level 15)

Kills are tracked per monster **affix**. Each affix grants a small permanent flat +
percentage bonus to its associated stat, stacking with repeat kills and surviving rebirth.

Anti-farming: only kills at or above your highest-ever monster level count.

### Research Bank (level 20)

Spends kill credits on permanent upgrades that survive rebirth:

| Upgrade | Effect |
|---|---|
| Combat Mastery | +10% damage per level |
| Defensive Training | +10% armour / damage reduction per level |
| Treasure Hunter | +10% gold per level |
| Quick Learner | +10% EXP per level |

Cost is `5 × 2^level` credits.

> **Not enforced:** the UI states "All upgrades cap at level 10". The live purchase path
> (`PlayerManagementService.purchaseResearchUpgrade`) has no cap check. A fuller
> implementation with caps, cooldowns and spend limits exists in
> `src/app/models/research-bank.model.ts` but is **imported nowhere**. See DEV_REVIEW §2.2.

### Item Sets (level 25)

Seven sets of six pieces each:

Berserker's Rage · Guardian's Bulwark · Shadow Dance · Assassin's Whisper ·
Arcane Ascendance · Elementalist's Wrath · Eternal Wanderer

- Set pieces drop from bosses and go into a **permanent vault** — never lost, never discarded
- Bonuses activate at **2, 4 and 6 equipped pieces**
- Vault pieces can be swapped freely at no cost
- Missing pieces can be bought with **set tokens** (15 per piece) earned from bosses
- Vault pieces auto-upgrade to your current level when a higher-level item of that slot drops

### Prestige (level 50)

Five paths — **Blademaster** (burst damage), **Juggernaut** (endurance), **Arcanist**
(spellcasting), **Stalker** (evasion), **Collector** (loot) — each with 3 tiers.

Earns 1 Prestige XP per kill from level 1 onward. Tiers cost 100 XP, then 200, and so on.

> **Partly implemented.** The page spends XP and applies a stat effect, but: it never
> displays what a tier actually grants, it offers no per-tier choice despite the copy
> promising one, and there is no prestige *reset* action at all. See DEV_REVIEW §2.3.

---

## 7. Onboarding

Six tutorials fire at scripted moments, each pausing combat and navigating the player to
the relevant screen so they interact with the feature once:

| Tutorial | Trigger |
|---|---|
| Combat Basics | First fight |
| Items & Inventory | First item drop |
| Smithing | Level 5 |
| Relics | Level 10 |
| Set Items | First set item drop |
| Prestige | Level 50 |

Tutorials are queued rather than stacked, with a 5-second gap between them. Each can be
skipped individually, or all future tutorials disabled via **Skip All** (or Shift+Esc).

A separate feature-unlock toast announces each newly unlocked system for 5 seconds.

---

## 8. Session controls

| Control | Effect |
|---|---|
| **Auto** | Rebirth and continue on death instead of stopping; auto-resolve loot |
| **Fast Mode** | Collapse the combat tick from 1000ms to 1ms — **only takes effect if Auto is also on** |
| **Show Item Percents** | Display roll-quality percentages in item tooltips |

Navigating away from the combat page pauses combat; returning restarts it.

Progress autosaves every 60 seconds, after every kill, and on page changes.

---

## 9. Where to look in the code

| Area | File |
|---|---|
| Combat loop and rewards | `services/combat-manager.service.ts` |
| Player stats, rebirth, research | `services/player-management.service.ts` |
| Item generation and rarity rolls | `services/item-generator.service.ts` |
| Loot scoring and auto-equip | `services/item-filter.service.ts` |
| Stat/derived formulas | `models/entity.model.ts` |
| Shared damage math | `utils/combat-math.ts` |
| Save format and migration | `services/save-load.service.ts`, `services/game-save.service.ts` |
| Balance simulation | `simulation/` — see [SIMULATION.md](./SIMULATION.md) |
