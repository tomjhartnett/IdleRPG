# Overhaul plan (branch `claude/overhaul`)

Main-session resume file. The owner asked (2026-10-13): fix every audit issue, wire up the dead
systems, expand the art via the sprite-sheet method (up to 10 sheets), then close the retention and
gameplay gaps without losing the game's identity (an idle WoW-style loot game built on the reforge loop).

Audit findings: `docs/overhaul/audit/{core,progression,persistence,ui}.md`. Lane handoffs: `docs/overhaul/handoffs/`.

## Design decisions (fixed; lanes do not re-open these)

- **D1 Combat engine.** A pure, deterministic `FightEngine` in `src/app/engine/` advances a fight by
  game-time steps. The live service drives it from one interval; the simulation and offline progress
  run it headless. There is one copy of the rules.
- **D2 Monster difficulty** comes from level, rarity and encounter tier only. No lifetime-kill scaling,
  and no rubber-banding off the last fight.
- **D3 Death pays nothing.** Death means a recovery delay, then the next fight. There is no Auto toggle:
  continuing after death is always on. Auto-equip remains an option, on by default.
- **D4 Speed control.** Players get 1x, 2x and 5x. The 1000x "fast mode" exists only in dev builds.
- **D5 Bosses every 25 levels**, matching the copy. The first clear of each boss level pays full
  rewards; repeat clears (after a rebirth) pay a reduced amount.
- **D6 Gold scales** with monster level and tier. `PlayerManagementService.addGold(base)` applies the
  relic and research (Treasure Hunter) multipliers. Kills no longer grant a flat 1 gold.
- **D7 Classes matter.** Class stats and passives are applied and saved. Each class has active skills
  that are auto-cast in combat using mana and cooldowns. Skill points level skills.
- **D8 Prestige paths** become real choices: options apply, Collector works, and respec costs something.
- **D9 Every permanent bonus is recomputed** after a rebirth, a load, a relic level-up or a relic equip.
- **D10 Reinforcement carries over** when auto-equip replaces an item in the same slot.
- **D11 Research caps at level 10** (as the copy says), and Treasure Hunter applies to all gold.
- **D12 One unlock system** (`FeatureUnlockService`). Dead models are deleted.
- **D13 Offline progress**: rewards are estimated from the recent kill rate, capped at 8h, and shown
  in a "Welcome back" summary.
- **D14 Zones.** Each 25-level band is a named zone with its own creature roster and boss. Past the
  last zone the zones cycle as "Corrupted" variants.
- **D15 Retention layer**: bounties (rotating objectives), achievements, and a next-goal tracker.

## Zones and roster (art sheets follow this)

| Levels | Zone | Regulars | Boss |
|---|---|---|---|
| 1-24 | Greenwood Vale | timber wolf, wild boar, kobold miner, forest spider, highway bandit | Gnarlfang the Gnoll Chieftain |
| 25-49 | Mirefen Marsh | fishman raider, bog beast, crocolisk, swamp hag, plague rat | The Bog Mother |
| 50-74 | Ashen Barrens | giant scorpion, harpy, centaur raider, dust elemental, hyena | Drakkar the Dragonkin |
| 75-99 | Frostpeak | yeti, ice troll, frost wolf, ice elemental, mountain giant | Rimefang the Frost Wyrm |
| 100-124 | Hollow Crypts | skeleton warrior, banshee, ghoul, cultist, gargoyle | The Lich Lord |
| 125-149 | Burning Wastes | imp, felhound, fire elemental, doomguard, succubus | Azgoroth the Pit Lord |

## Skills (art sheet follows this)

- Warrior: Heroic Strike, Iron Defense, Masterful Strikes (passive), Battle Shout, Second Wind (passive)
- Rogue: Backstab, Poison Blade, Evasive Maneuvers, Keen Eye (passive), Shadowstep
- Mage: Fireball, Frost Nova, Mana Surge, Arcane Intellect (passive), Ice Barrier
- Any class: Healing Touch, Smite

## Waves

Wave 1 (parallel): L1 engine (Opus) · L2 persistence · L3 progression · L4 UI hygiene. Art sheets in parallel (main session).
Wave 2: classes and skills · set and prestige engine effects · zones and roster with art · game feel · offline progress.
Wave 3: set-bonus effects · balance pass with the simulation · docs. (The retention layer landed in wave 1.)

## State (2026-10-14)

- Merged on `claude/overhaul` (tip e351382, gate green: 1252 tests, prod build OK): engine, persistence,
  progression, ui-hygiene, retention, art-items, offline, game-feel, bestiary, header, classes, tutorials, docs,
  sets, audio, polish, menu, advisor (records/titles/wall advisor services), wiring, rested-loot.
- Branch lane/balance (0d9dc7b) is NOT merged: it has one order-dependent sim failure. W4-A balance2 continues on
  top of it (slot-1) and will be merged instead.
- Running: W4-A balance2 (slot-1, Opus), W4-B retention-ui (slot-2), W4-C content (slot-3), W3-E smoke (slot-6).
- Art: all 11 sheets exported (14 paid calls, owner-approved 10 + 4). See art-pipeline/README.md.
- Retention analysis: docs/overhaul/RETENTION.md (patches A-G). A, B, D, F, G services merged; C, E in W4-C;
  UI for A, B, D, F, G in W4-B.
- Left after these: merge them, run `npm run smoke`, refresh docs/GAME_OVERVIEW for the new systems, final report.
- Slots: `.claude/worktrees/slot-1..8` (npm installed; permanent; never deleted).
- Gate: `npx ng test --watch=false` and `npx ng build` (production) must both pass.
