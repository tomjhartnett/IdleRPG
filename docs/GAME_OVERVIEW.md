# IdleRPG: Game Overview

How the game plays and how each system works **as implemented on `master`** (Angular 22, TypeScript 6; refreshed 2026-12-07). The
overhaul design decisions (D1 to D15) are in `docs/overhaul/PLAN.md`; per-lane details are in
`docs/overhaul/handoffs/`. The pre-overhaul version of this document described a game with a
rebirth-after-every-kill loop and inert classes; that is gone (see `docs/DEV_REVIEW.md` for the history).

> **Balance status (as of 2026-12-15).** Mechanisms below match the code. The December picks have landed: Research unlocks at
> level 100, a set roll costs 8 tokens with a pity pick, and the Warrior has +10% physical damage below level 50. Other tuning
> may still change (rogue tuning, risk policy, prestige XP), so read constants from
> `src/app/engine/` and `src/app/models/entity.model.ts`. Feature unlock levels are in section 1a. See section 21
> and `docs/SIMULATION.md`. The December 2026 balance study (constants, owner decisions) is
> `docs/balance/2026-12/BALANCE.md`; note smithing cost is linear per rank (`engine/economy.ts`), not exponential.

---

## 1. What it is

A browser idle RPG in Angular that runs entirely client-side. The player picks a class and the
character fights automatically. There is no manual combat input: decisions are about gear, smithing,
relics, research, prestige, the risk policy and when to reforge.

## 1a. Feature unlock ladder

Gated features open at a player level (`FeatureUnlockService`, `UNLOCK_LEVELS`). The level is the character's
current level, so after a reforge the features stay unlocked (saved flags).

| Feature | Unlocks at level |
|---|---|
| Bestiary | 10 |
| Relics | 25 |
| Skills (the Skills page; skills only cast from here) | 50 |
| Smithing | 50 |
| Research | 100 |
| Prestige | 200 |
| Set Mastery (Ancient pieces) | 300 |
| Relic Awakening | 350 |
| Paragon | 800 |

Item sets have no level gate: the Sets page and set drops are available from the start. The ladder is a
design lever and is under review; the code table is the source of truth.

## 2. The core loop

**Push, boss gate, reforge, return stronger.**

1. The hero fights an endless ladder of level-scaled monsters and climbs.
2. Every 25 levels a **boss gate** stops progress until that zone's boss is beaten.
3. When the wall holds, the player **reforges** (the button reads "Reforge and Rebirth"): the main-hand weapon gains a reforge rank
   (+60% to primary stats and armor per tier, compounding), the character restarts at level 1 and keeps permanent systems.
4. The run is faster and goes further the next time, so the wall moves up.

Between fights: loot rolls, auto-equip (on by default), spending on smithing, research, relics and prestige.
Death pays nothing: the hero waits a short recovery delay (3 s) and the next fight starts. There is no
"Auto" toggle; continuing after death is always on.

## 3. Classes and skills

Three classes (Warrior, Rogue, Mage). Class stats grow about 22 points per level in the class's own spread,
and each class has a passive set (Warrior armour and Masterful Strikes, Rogue crit and dodge, Mage mana and
spell damage). The Warrior also has +10% physical damage while below level 50 (the Skills unlock), to ease its early wall. Class, skill levels and unspent points are saved and survive reforging. Set bonuses can add skill levels (section 11).

Skills are auto-cast in combat from level 50 (the Skills unlock; abilities unlock at the levels below but do not cast before it) using mana and cooldowns (`src/app/engine/abilities.ts`, 17 skills):

| Class | Skills (unlock level 1 / 5 / 10 / 20 / 30) |
|---|---|
| Warrior | Heroic Strike, Iron Defense, Masterful Strikes (passive), Battle Shout, Second Wind (passive) |
| Rogue | Backstab, Poison Blade, Evasive Maneuvers, Keen Eye (passive), Shadowstep |
| Mage | Fireball, Frost Nova, Mana Surge, Arcane Intellect (passive), Ice Barrier |
| Any | Healing Touch (L1), Smite (L5) |

A skill is rank 1 for free at its unlock level; skill points raise it to rank 10 (rank r costs r points).
**Skill points are earned only by levels above the lifetime peak level** (`peakLevel`), not every level. A player
reaches the Skills unlock with about 49 banked points, and after a reforge no points are earned until the old peak is passed
(confirmed as intended, audit Q-31). Achievements can also grant points. The cast AI checks every
1.5 game seconds: Second Wind trigger, heal or defend under 40% HP, Mana Surge under 30% mana, defend under
70%, buffs, then the strongest attack. Effects: damage, guaranteed crit, poison DoT, shield, dodge, haste,
slow, heal, mana restore. Mana regenerates from Spirit and level. The **Skills page** (header button, with a badge and flash when unspent points can raise a skill) lists each skill with its rank and spends points. "Reset skills" refunds every point for
100 x level gold. Monsters do not cast.

Derived stats (unchanged formulas): Max HP `level x 10 + stamina + spirit`; crit and dodge use soft-cap curves
against level; damage reduction `min(0.9, armour / (armour + 5000 + level x 100))`.
XP to next level: `round(10 x level^1.4)`; each level gives a full heal (and a skill point only above the lifetime peak, see above).

## 4. Combat engine

One pure, deterministic `FightEngine` (`src/app/engine/fight-engine.ts`) advances a fight in game-time
steps. The live `CombatManagerService` drives it from a single 100 ms interval (real time x speed); the
simulation and offline code run the same rules headless.

- **Speed:** one header toggle, "Fast (dev)" (shown in all builds, saved in settings): on is 5x, off is 1x. 1000x "Turbo" exists only in dev builds (dev page).
- **Phases:** idle, fighting, won, recovering, awaitingLoot. Each fight settles exactly once. A 600 game-second
  stalemate counts as a loss.
- **Monster scaling:** exponential in level (`MONSTER_TUNING`: regular x exp(L/50); bosses get an extra HP and damage multiplier (`bossHp`, `bossDamage`) that grows with level beyond 25; monsters under level 30 are up to 50% weaker), then rarity and encounter tier. No
  lifetime-kill scaling and no rubber-banding. Kill XP is multiplied up to 3x (catch-up) or 8x (blast) by the gap between weapon and monster level.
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
  fight at the gate (the 1st, 5th, 9th and so on) is a boss attempt (`BOSS_ATTEMPT_EVERY`). XP stops one short of the next level while gated.
- **Death:** no rewards, 3 s recovery, next fight.

## 5. Zones and bosses

Each 25-level band is a zone with five creatures and a boss. From level 150 the **Corrupted zones** take over (section 20).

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
Off Hand). Loot never outlevels the player. Rarities Common, Uncommon, Rare, Epic, Legendary, Mythic, plus Set. Each item rolls a quality
percentage. Item icons are painted art picked per slot, and items are named after their icon ("Rare Scimitar of the Bear").

Gold per kill scales with monster level, rarity and tier (`baseGold`), then goes through
`addGold` (relic, Treasure Hunter and prestige multipliers). The item filter offers DPS / Tank / Balanced
presets with per-stat weights under Advanced, auto-filter, auto-equip (default on) and set-piece auto-upgrade.
Main Hand is replaced only when the new weapon's DPS clearly beats the current one.

## 7. Smithing (level 50)

Reinforce equipped items (+10% stats per level) with x10 and Max buttons and a preview of stat and EHP gain. Cost from `engine/economy.ts`: `ceil(itemLevel x 20 x (n+1) x prestige multiplier)` for reinforcement n to n+1. Reinforcing plays the reforge clang.
**Carry-over:** when auto-equip replaces an item in the same slot, the reinforcement level carries to the new item (`LootRouterService.equip`, owner Q-23 (a)); the drop is scored at the replaced item's level so the comparison is like for like.
Prestige can discount smithing cost.

## 8. Relics (level 25)

15 relics. Slot 1 is open at the unlock; **slot 2 opens at reforge rank 3** (the highest rank ever reached). An equipped relic
earns XP and levels; at level 50 it ascends and its bonus becomes permanent when unequipped. **Relic Awakening** (level 350,
using relic materials) adds stars to relics. Phoenix levels on reforge are capped at 50% of the run's peak level.

## 9. Bestiary (level 10)

Zone-by-zone page: creature cards (silhouette until discovered), boss cards, a per-creature "N kills" label and discovery from recorded kill counts (boss kills too). Affix kills
still give small permanent bonuses. Saves from before per-creature counts show creatures as undiscovered until re-killed. The Bestiary lists the six base zones only, not the Corrupted rosters.

## 10. Research (level 100)

Spend kill credits on four permanent upgrades (Combat Mastery: Strength and Intellect; Defensive Training:
Armor and Stamina; Treasure Hunter: gold, applied to all gold; Quick Learner: XP). **Cap is level 10** and the
page shows MAX. Cost grows exponentially with level (`researchCost`, base and curve in `engine/economy.ts`, under review). Research unlocks at 100, after Smithing (50) and before the Corrupted zones (150), so spending starts mid-run and the credits banked from earlier kills are spent at once.

## 11. Item sets and tokens (no level gate)

Seven sets of six pieces, kept in a permanent vault and re-equipped after a reforge (biggest set first, then
best piece per remaining slot). Set pieces get painted icons. A set roll costs 8 set tokens and gives a missing piece, favouring the incomplete set with the most pieces owned (ties random). Every bonus is a live stat:

| Set | 2 pieces | 4 pieces | 6 pieces |
|---|---|---|---|
| Berserker | +20 Strength | +15% Strength | +25% crit damage |
| Guardian | +50 Armor | +15% Stamina | +25% Armor |
| Shadow Dance | +20 Agility | +10% crit rating | +50% crit damage |
| Assassin | +10% dodge rating | +1 skill level | +1 more skill level, +10% XP |
| Arcane | +20 Intellect | +15% Intellect | +1 skill level, +20% Spirit |
| Elementalist | +15% Spirit | +25% Intellect | +2 skill levels |
| Eternal | +10% Strength and Agility | +20% gold, +20% XP, +10% Int/Spirit/Stamina | +1 skill level, +10% Stamina |

Skill-level bonuses add to every unlocked skill in combat (capped at max); the Skills page shows unboosted ranks.

## 12. Prestige (level 200)

Five paths (Blademaster, Juggernaut, Arcanist, Stalker, Collector), three tiers each, with 45 options that each apply
a typed effect (stats, crit damage, smith cost, gold, XP, relic XP, rare drop, set tokens). Choices are real;
respec refunds 75%. The page lists active bonuses. Every permanent bonus is recomputed after a reforge, load,
relic change or prestige change. The Prestige page also holds the **Paragon** block (level 800, endless growth) and **Set Mastery**
(level 300) adds Ancient set pieces.

## 13. Bounties, achievements and the Journal

Journal page with tabs for Bounties, Achievements and Records. Bounties: 7 templates, 3 active plus 1 daily, one reroll per bounty per day.
Achievements: 28 (22 listed in `models/achievement.model.ts` plus one first-clear achievement per base zone boss), rewarding titles, skill points, gold or credits, with a toast. A title picker (None plus unlocked titles) sits above the grid; the chosen title shows under the hero name in combat. A next-goal tracker in the
header shows the nearest claimable item, boss, reforge, research or unlock. All are driven by `GameEventsService`.

## 14. Offline progress

Rates (fights, gold, XP, credits) are sampled every 30 s. On load or tab return after more than 60 s away the
game pays rate x away time x 0.5 (`EFFICIENCY`), with away time capped at 8 h. Offline pays gold, XP, credits and prestige XP only (no item drops, boss attempts or bounty progress). XP stops short of an uncleared boss gate. A
"Welcome back" modal summarises it, including Rested XP stored (section 19).

### Live catch-up policy (throttled or hidden tab)

The live loop is one 100 ms interval; browsers throttle it in background tabs, so each tick works out the real time that has
passed. A tick simulates **at most 60 real seconds** (`MAX_CATCHUP_REAL_SECONDS`, times the game speed). Any more time owed
is **carried as a backlog** into the following ticks, which pay it down, and the backlog is **capped at 300 real seconds**
(`MAX_BACKLOG_REAL_SECONDS`) so a long sleep cannot run the loop forever. The backlog is **cleared when the loop starts** and
time that passes while combat is **halted** (tutorial, pending manual loot decision, pause) is not owed. Longer absences go
through the offline path above.

## 15. Saves

5 slots in `localStorage`, save format version 3 with migration from v2. Each save keeps a rotating backup; a
failed checksum falls back to the backup and the menu marks damaged slots. Import and export as text/file. Writes are
throttled (one per 5 s, flushed on unload) and a multi-tab conflict banner offers keep or reload.

## 16. Onboarding

Fourteen scripted tutorials: combat basics, items, smithing, relics, set items, prestige, class and skills, risk policy and speed, bestiary, research, relic awakening, boss gate, reforge and journal. Skip All uses an in-page two-step confirm (click twice), not a native dialog.

## 17. Art pipeline

Icons and portraits are generated as dense sprite sheets, sliced and exported to `src/assets/gen/`. See
`art-pipeline/README.md`. Game-concept to art mapping lives in `src/app/data/art.ts` and `src/app/data/creature-art.ts`.

## 18. Sound

Synthesized with Web Audio (no asset files): hits, crits, dodges, kills, player death, level up, boss horn, loot sparkle,
achievement fanfare, reforge clang and per-skill cues. The audio context starts on the first click or key press, so the
game is silent until then. A Sound checkbox and volume slider sit in the header settings popover (saved as
`idleRpg_audio`, default on at 0.4). Above 1x, hits are capped at 6 per second; at 1000x they are silent.

## 19. Retention features

- **Rested XP:** away time (claim, or tab-hidden catch-up over 60 s) fills a pool of `hours x xpToNext x 0.25`, capped at
  1.5 x xpToNext. Kill XP gains a bonus up to the base amount, drawn from the pool and never crossing a boss gate. Shown
  as a blue segment and a "Rested +N" tag on the XP bar.
- **Loot feed and jackpot:** the combat page lists the last 8 drops (icon, rarity colour, upgrade delta, outcome: equipped,
  discarded, absorbed, vaulted or pending). Epic-or-better drops and set pieces trigger a 4 s jackpot banner.
- **Wall advisor:** after 3 consecutive deaths at one boss gate a card shows what beat you (monster DPS vs your EHP, counter
  affixes) and ranked one-click options: reforge, research (Defensive Training, else Combat Mastery), smithing, or the Safe
  risk policy. Unaffordable options are hidden; it clears on boss clear or reforge.
- **Records and titles:** the Journal Records tab shows highest level, reforge rank, win streak, kills, play time and fastest
  boss clears. After a boss clear a "vs best" chip compares your time to the record (it mostly reads "Best pace" because the
  record includes the current run).

## 20. Rare spawns and Corrupted zones

- **Rare spawns** (non-boss encounters only): Mimic 0.5%, Treasure Goblin 1.5%. Goblin: 15% HP, 25% damage, flees after 8 game
  seconds (no death, no pay); a kill pays 10x gold plus a second loot roll. Mimic: 160% HP, 130% damage, drops at least
  Rare at item level +5. The encounter panel shows a gold RARE SPAWN tag and the goblin countdown.
- **Corrupted zones** replace the base table from level 150, with four new rosters (five creatures and a boss each; bosses
  Wyvern, Chimera, Floating Eye, Vampire). The **Corruption tier** is 1 at levels 150 to 249, 2 at 250 to 349, and so on.
  Each tier adds +10% loot; encounters get one extra affix from tier 1 and two from tier 4 (cap 2). Names read
  "Corrupted <name>", "Corrupted II <name>".

## 21. Balance snapshot (reforge loop)

The loop is: hit a wall at a boss gate, reforge (+60% primary stats and armor per tier, compounding), and push further. The wall
level per reforge rank is a sim output, not a design constant, and it moves with every balance pass. The last audit run
(2026-10, Balanced policy, seeds 1-5) gave walls of about 50, 50, 75, 75, 125, 125 for ranks 0 to 5, below the earlier
passes' 75/125/175/200/225/250 (the latter is kept as history in `docs/SIMULATION.md`). Treat both as "as of 2026-10-18";
regenerate with the commands in `docs/SIMULATION.md`. Smithing unlocks at 50 and Research at 100 (it was 150 when those walls were measured), so the 60-level sim
runs do not reach Research (see `tools/sim/README.md` for the 150+ late-game run). Class parity is noisy because of boss luck.

## 22. Where to look in the code

`src/app/engine/` (fight engine, rewards, zones, abilities), `src/app/services/` (combat manager, player
management, saves, offline, bounty, achievement), `src/app/models/`, `src/app/simulation/` (headless sim).
