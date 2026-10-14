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

## State (2026-10-14, end of day)

- `claude/overhaul` tip 144d67b. `master` = ec583fc/fdbf450 (merge of overhaul at that time; gate 1328/1328 + prod
  build). Everything after that is on overhaul only. Nothing pushed (owner's call: `git push origin master`).
- Since the master merge (all on overhaul, targeted specs + live compile only, owner rule "fast tests only"):
  - Bestiary "How it works" always expanded; set-token roll shows the piece's icon.
  - Gate bosses fixed per run: seeded by (completed runs, gate level, class), same name/stats/weapon (5712b8f).
  - Endgame (merge/endgame, 701/701 targeted specs): Prestige Paragon levels (500*1.15^n, after all 15 tiers;
    handoffs/paragon.md), Relic awakening (+20%/star, 5*1.5^n relic materials from bosses) and a 2nd relic slot
    at reforge rank 3 (handoffs/relic-awakening.md), Set mastery (+2%/level, 100*1.2^n kills in a full set) and
    Ancient pieces (+25%, gold frame, from the 15-token roll once a set is complete; handoffs/set-mastery.md).
    Merge fixes b17c98a: Ancient + own +N kept when set pieces are re-made; SetMasteryService made at app start.
  - Journal tab moved next to Combat (144d67b).
- Next master merge: run the full gate (`npx ng test --watch=false`, `npx ng build`) first; ask the owner.

## NEXT: unlock ladder (owner request 2026-10-14, not started)

Owner: walls around 350-400; "delay the mechanics out so each unlock feels like it helps your plateau"; "like lvl
10, 25, 100, 200, 400, 800"; "bestiary and relics should be #1 and #2, then skills"; "journal starts unlocked" (done,
it is ungated) and "maybe sets also from the start"; "rest get unlocked later in an order you think is good".
Owner likes "fast segments into grind to next achievement, repeat".

Proposed ladder (confirm the 50/100/150 steps with the owner if unsure; the order is fixed by the owner):
| Level | Unlock | Why there |
|---|---|---|
| start | Combat, Journal, Sets | owner |
| 10 | Bestiary | owner #1 |
| 25 | Relics | owner #2 |
| 50 | Skills | owner #3; banked skill points spend in one burst |
| 100 | Smithing | lands on the rank-0 wall (~100); banked gold buys a burst of +N |
| 150 | Research | banked research credits burst |
| 200 | Prestige | |
| 300 | Set mastery + Ancient | |
| 400 | Relic awakening | owner's current wall; relic materials bank from bosses before it |
| 800 | Paragon | prestige XP banks in the pool until then |

Work, in `src/app/services/feature-unlock.service.ts` (UNLOCK_LEVELS, FeatureUnlocks):
1. Add flags skills, bestiary, research(already), setMastery, awakening, paragon; drop the `sets` gate (always on).
2. Unlock against the LIFETIME PEAK level, not the current run level, and on save load run a silent check against
   the peak so old saves (peak ~380) keep what they have; flags already true in a save stay true.
3. Gate the header buttons (`components/header/header.component.html`): Skills, Bestiary, Research by flag.
4. Gate the new mechanics: paragon XP stays in the pool until unlocked (prestige.service); awakening button and
   spend (relic-page, relic-manager; materials still accrue); mastery accrual (set-mastery.service) and Ancient roll.
5. Tutorial/unlock triggers at fixed levels in `combat-manager.service.ts` (~line 477: newLevel === 5/10/50) and
   the next-goal advisor must follow the new levels.
6. Sim (`simulation/sim-engine.ts`): spendGoldOnSmithing / spendResearchCredits / skill spending must respect the
   unlock flags (today it spends from level 1). Then re-run `balance-report.spec.ts` and re-tune or re-bound the
   wall assertions in `sim-engine.spec.ts`; expect lower early walls (smithing moves from 5 to 100).
7. Specs: feature-unlock.service.spec, header spec, a save-migration spec (old save with peak 380).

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
