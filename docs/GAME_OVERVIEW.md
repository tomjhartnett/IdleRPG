# IdleRPG: Game Overview

How the game plays and how each system works **as implemented on branch `claude/overhaul`**. The
overhaul design decisions (D1 to D15) are in `docs/overhaul/PLAN.md`; per-lane details are in
`docs/overhaul/handoffs/`. The pre-overhaul version of this document described a game with a
rebirth-after-every-kill loop and inert classes; that is gone (see `docs/DEV_REVIEW.md` for the history).

> **Balance is being tuned.** Numbers below are the current code values. The rank-0 wall (the level
> where an un-reforged character stalls at a boss gate) is still above the 40 to 60 target and is
> being tuned in the balance pass. Simulation method and latest results: `docs/SIMULATION.md`.

---

## 1. What it is

A browser idle RPG in Angular that runs entirely client-side. The player picks a class and the
character fights automatically. There is no manual combat input: decisions are about gear, smithing,
relics, research, prestige, the risk policy and when to reforge.

## 2. The core loop

**Push, boss gate, reforge, return stronger.**

1. The hero fights an endless ladder of level-scaled monsters and climbs.
2. Every 25 levels a **boss gate** stops progress until that zone's boss is beaten.
3. When the wall holds, the player **reforges** (rebirth): the main-hand weapon gains a reforge rank
   (+25% per rank), the character restarts at level 1 and keeps permanent systems.
4. The run is faster and goes further the next time, so the wall moves up.

Between fights: loot rolls, auto-equip (on by default), spending on smithing, research, relics and prestige.
Death pays nothing: the hero waits a short recovery delay (3 s) and the next fight starts. There is no
"Auto" toggle; continuing after death is always on.

## 3. Classes and skills

Three classes (Warrior, Rogue, Mage). Class stats grow about 22 points per level in the class's own spread,
and each class has a passive set (Warrior armour and Masterful Strikes, Rogue crit and dodge, Mage mana and
spell damage). Class, skill levels and unspent points are saved and survive reforging.

Skills are auto-cast in combat from mana and cooldowns (`src/app/engine/abilities.ts`, 17 skills):

| Class | Skills (unlock level 1 / 5 / 10 / 20 / 30) |
|---|---|
| Warrior | Heroic Strike, Iron Defense, Masterful Strikes (passive), Battle Shout, Second Wind (passive) |
| Rogue | Backstab, Poison Blade, Evasive Maneuvers, Keen Eye (passive), Shadowstep |
| Mage | Fireball, Frost Nova, Mana Surge, Arcane Intellect (passive), Ice Barrier |
| Any | Healing Touch (L1), Smite (L5) |

A skill is rank 1 for free at its unlock level; skill points raise it to rank 10. The cast AI checks every
1.5 game seconds: Second Wind trigger, heal or defend under 40% HP, Mana Surge under 30% mana, defend under
70%, buffs, then the strongest attack. Effects: damage, guaranteed crit, poison DoT, shield, dodge, haste,
slow, heal, mana restore. Mana regenerates from Spirit and level. "Reset skills" refunds every point for
100 x level gold. Monsters do not cast.

Derived stats (unchanged formulas): Max HP `level x 10 + stamina + spirit`; crit and dodge use soft-cap curves
against level; damage reduction `min(0.9, armour / (armour + 5000 + level x 100))`.
XP to next level: `round(10 x level^1.4)`; each level gives a skill point and a full heal.

## 4. Combat engine

One pure, deterministic `FightEngine` (`src/app/engine/fight-engine.ts`) advances a fight in game-time
steps. The live `CombatManagerService` drives it from a single 100 ms interval (real time x speed); the
simulation and offline code run the same rules headless.

- **Speed:** 1x, 2x, 5x buttons on the combat page. 1000x "Turbo" exists only in dev builds (dev page).
- **Phases:** idle, fighting, won, recovering, awaitingLoot. Each fight settles exactly once. A 600 game-second
  stalemate counts as a loss.
- **Monster scaling:** from level (power curve `1 + (L/40)^2.2`), rarity and encounter tier only. No
  lifetime-kill scaling and no rubber-banding.
- **Encounter tiers** (weights are the Balanced policy base):

| Tier | HP x | Damage x | Loot x | Affixes | Base weight |
|---|---|---|---|---|---|
| Weak | 0.75 | 0.85 | 0.7 | 0 | 30 |
| Standard | 1.0 | 1.0 | 1.0 | 0 | 45 |
| Strong | 1.4 | 1.15 | 1.4 | 1 | 17 |
| Elite | 1.9 | 1.3 | 2.0 | 2 | 6 |
| Nemesis | 2.6 | 1.5 | 3.0 | 3 | 2 |

- **Affixes (10):** Ironhide, Nimble, Brutal, Frenzied, Vampiric, Thorned, Executioner, Nullifying,
  Resistant, Regenerating. Killing blows beat Thorns.
- **Risk policy** (Safe / Balanced / Aggressive / Reckless) biases which tier is rolled. The encounter panel
  rates the upcoming fight Favored / Even / Dangerous. After repeated deaths the allowed tiers narrow to safer ones.
- **Boss gate:** at each multiple of 25 the player is gated until that boss is cleared this run. Every 4th
  fight at the gate is a boss attempt. XP stops one short of the next level while gated.
- **Death:** no rewards, 3 s recovery, next fight.

## 5. Zones and bosses

Each 25-level band is a zone with five creatures and a boss. Past level 149 the table cycles as "Corrupted" variants.

| Levels | Zone | Boss (guards the end of the zone) |
|---|---|---|
| 1-24 | Greenwood Vale | Gnarlfang the Gnoll Chieftain (level 25) |
| 25-49 | Mirefen Marsh | The Bog Mother (50) |
| 50-74 | Ashen Barrens | Drakkar the Dragonkin (75) |
| 75-99 | Frostpeak | Rimefang the Frost Wyrm (100) |
| 100-124 | Hollow Crypts | The Lich Lord (125) |
| 125-149 | Burning Wastes | Azgoroth the Pit Lord (150) |

The first clear of a boss pays full rewards; repeat clears (after a reforge) pay 25%. Set pieces drop on
50-level boss clears. Clears are saved (`bossFirstClears`, `bossesClearedThisRun`).

## 6. Loot and auto-equip

14 slots (Head, Neck, Shoulders, Back, Chest, Wrists, Hands, Waist, Legs, Feet, Finger, Trinket, Main Hand,
Off Hand). Rarities Common, Uncommon, Rare, Epic, Legendary, Mythic, plus Set. Each item rolls a quality
percentage. Item icons are painted art picked per slot, and items are named after their icon ("Rare Scimitar of the Bear").

Gold per kill scales with monster level, rarity and tier (`baseGold`), then goes through
`addGold` (relic, Treasure Hunter and prestige multipliers). The item filter offers DPS / Tank / Balanced
presets with per-stat weights under Advanced, auto-filter, auto-equip (default on) and set-piece auto-upgrade.
Main Hand is replaced only when the new weapon's DPS clearly beats the current one.

## 7. Smithing (level 5)

Reinforce equipped items (+10% stats per level) with x10 and Max buttons and a preview of stat and EHP gain.
**Carry-over:** when auto-equip replaces an item in the same slot, the reinforcement level carries to the new item.
Prestige can discount smithing cost.

## 8. Relics (level 10)

20 relics; one equipped at a time. The equipped relic earns XP and levels; at level 50 it ascends and its bonus
becomes permanent when unequipped. Phoenix levels on reforge are capped at 50% of the run's peak level.

## 9. Bestiary (level 15)

Zone-by-zone page: creature cards (silhouette until discovered), boss cards, "N / 36 discovered". Affix kills
still give small permanent bonuses. Discovery is derived from best level; per-creature kill counts are not yet recorded.

## 10. Research (level 20)

Spend kill credits on four permanent upgrades (Combat Mastery: Strength and Intellect; Defensive Training:
Armor and Stamina; Treasure Hunter: gold, applied to all gold; Quick Learner: XP). **Cap is level 10** and the
page shows MAX. Cost `5 x 2^level`.

## 11. Item sets and tokens (level 25)

Seven sets of six pieces, kept in a permanent vault and re-equipped after a reforge (biggest set first, then
best piece per remaining slot). Bonuses at 2, 4 and 6 pieces. Missing pieces cost set tokens (15 per piece).
Set pieces get painted icons.

## 12. Prestige (level 50)

Five paths (Blademaster, Juggernaut, Arcanist, Stalker, Collector), three tiers each, with 45 options that each apply
a typed effect (stats, crit damage, smith cost, gold, XP, relic XP, rare drop, set tokens). Choices are real;
respec refunds 75%. The page lists active bonuses. Every permanent bonus is recomputed after a reforge, load,
relic change or prestige change.

## 13. Bounties, achievements and the Journal

Journal page with two tabs. Bounties: 7 templates, 3 active plus 1 daily, one reroll per bounty per day.
Achievements: 29, rewarding titles, skill points, gold or credits, with a toast. A next-goal tracker in the
header shows the nearest claimable item, boss, reforge, research or unlock. All are driven by `GameEventsService`.

## 14. Offline progress

Rates (fights, gold, XP, credits) are sampled every 30 s. On load or tab return after more than 60 s away the
game pays rate x away time x 0.5, with away time capped at 8 h. XP stops short of an uncleared boss gate. A
"Welcome back" modal summarises it.

## 15. Saves

5 slots in `localStorage`, save format version 3 with migration from v2. Each save keeps a rotating backup; a
failed checksum falls back to the backup and the menu marks damaged slots. Import and export as text/file. Writes are
throttled (one per 5 s, flushed on unload) and a multi-tab conflict banner offers keep or reload.

## 16. Onboarding

Scripted tutorials for combat, items, smithing, relics, sets and prestige; Skip All is available.

## 17. Art pipeline

Icons and portraits are generated as dense sprite sheets, sliced and exported to `src/assets/gen/`. See
`art-pipeline/README.md`. Game-concept to art mapping lives in `src/app/data/art.ts` and `src/app/data/creature-art.ts`.

## 18. Where to look in the code

`src/app/engine/` (fight engine, rewards, zones, abilities), `src/app/services/` (combat manager, player
management, saves, offline, bounty, achievement), `src/app/models/`, `src/app/simulation/` (headless sim).
