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

## State (2026-10-14, unlock ladder + follow-ups done)

- `claude/overhaul` tip 0359dbf (+ this PLAN commit). Full gate on merge/skills: `ng test` 1377/1377, `ng build` (prod) EXIT 0.
  `master` = ec583fc/fdbf450 (older overhaul merge). Nothing pushed (owner's call). Next master merge: ask the owner.
- Earlier on overhaul since the master merge: Bestiary "How it works", set-token roll icon, fixed gate bosses (5712b8f),
  endgame (Paragon, Relic awakening + 2nd relic slot, Set mastery + Ancient; handoffs paragon/relic-awakening/set-mastery),
  Journal next to Combat.
- Unlock ladder (owner-confirmed 2026-10-14), lifetime-peak based, old saves sync silently on load:
  start Combat/Journal/Sets · 10 Bestiary · 25 Relics · 50 Skills · 100 Smithing · 150 Research · 200 Prestige ·
  300 Set mastery + Ancient · 350 Relic awakening (moved from 400 by owner) · 800 Paragon. Handoffs: unlock-core, unlock-ui, unlock-mechanics,
  unlock-sim, unlock-advisor. Locked mechanics gain nothing new; earned progress keeps applying. Paragon XP waits in
  the pool; relic materials still accrue; a completed set's 15-token roll is disabled before 300 (tokens bank).
- Balance report after the ladder (sim, seeds 1-5): first wall L50 for every class (was ~75-100), reforge walls
  50/125/150/150, to-old-wall 63%/61%/95% (rank 3 barely faster). "Gold sink unused" x5 is expected (smithing at 100).
  Sim does not model prestige/mastery/awakening/paragon. One seed shows wall 0 at rank 3 (sim glitch, not chased).

- Follow-ups merged: class skills do not cast before the Skills unlock (gate only in PlayerManagementService.fightAbilitySetup;
  skill bar hidden); wall advisor knows boss vs mob deaths (Safe only for mob deaths; boss gate ranks skill points, relic,
  reforge, smithing, research); Relics page card while Awakening is locked. Handoffs: skills-gate, skills-gate-fix,
  advisor-rework, relic-locked-card.
- Sim after the skills gate: rank-0 walls 50 (warrior/rogue), 100 (mage); 5 of 10 seeds dead-end by rank 3 (stall below
  weapon level, cannot reforge). Owner decision 2026-10-14: leave dead ends (players grind smithing/research/relics).
- Not done: wall-advisor set-token suggestion (no affordability getter).

## NEXT (owner to choose)

- Play-feel of the 50 -> 125 -> 150 -> 150 rhythm; possible lever: a per-rank XP/gold boost in the 100-150 band.
- Owner question open: should a completed set's token roll give something before level 300?
- Master merge (gate is green on 4a3b425).

## Open follow-ups

- Loadouts do not capture relic slot 2.
- Warriors wall earlier in the sim; reforge ranks 4-5 slightly over the 60% target; CSS budget warnings in
  `ng build`; loot-rarity sound only for set pieces.
- `scratch/shoot.mjs` (session scratchpad) could not attach to headless Chrome on 2026-10-14 (no page target);
  use `npm run e2e` / Playwright for visual checks instead.
- Leftovers awaiting the owner's OK to delete: `scratch-menu.log` (repo root); in `.claude/worktrees/`:
  `polish-shots*`, `p1-shots`..`p4-shots`, `*.log`. Branches `lane/*` and `merge/endgame` kept.
- Slots: `.claude/worktrees/slot-1..8` (npm installed; permanent; never deleted; all detached/clean between lanes).
- Gate: `npx ng test --watch=false` and `npx ng build` (production) must both pass.
