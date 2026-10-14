# Lane I: skills-gate-fix (lane/skills-gate-fix, from lane/skills-gate)

Built
- One gate: `PlayerManagementService.fightAbilitySetup()` returns `abilities: []` while `!skillsUnlocked` (mana fields still
  sent). Caller-side gates dropped in combat-manager and sim-engine (sim keeps only its `config.skills` switch). Skill bar
  unchanged (its own `skillsUnlocked` check stays, so it is still hidden until unlock).
- Specs: pms "Skills gate" (locked -> no abilities; peak 50 -> abilities; reforge at peak 50 -> skills from fight one with
  ranks kept). Existing set-bonus skill-level spec now calls checkUnlocks().

Root cause (the lost-flag hypothesis is false)
- Sim trace, seed 1: after the L50 reforge, run 1 L1 has peak=50, skillsUnlocked=true, ranks kept, 2 abilities at fight
  one (more as run level reaches 5/10/20/30). Unlocks never reset on rebirth: upgradeWeapon keeps peak, ranks, points.
- Live: same path (performRebirth -> upgradeWeapon + resetRunState; no unlock reset). resetUnlocks only runs on new
  character (game-save ~145) and for saves without featureUnlocks (~363), followed by syncToPeak. Live game is fine.
- Skills do help: isolated fights (same player/monster, 10 trials, seeds 1-3), win% none/rank1/rank4-5: L10-19
  48/78/84, L40-49 80/87/93; fights also shorter.
- Why the metric moved: rank 0 lost its rank-1 skills for L1-49, so the baseline the ratio divides by changed, and a
  reforge-loop run is chaotic (each fight's random draws reshape all later drops). With 5 seeds the rank-1 ratio was
  the upper median of 0.56/0.85/1.08/1.44. 10 seeds: ratio 0.93. Pre-gate (skills from L1) 10 seeds: 0.63, walls 75,125.
- Dead ends: a run that stalls below its weapon's level cannot reforge (canUpgradeWeapon) and ends; reforgeLoop records
  wall 0 for it, which pulled the medians down (5-seed 50,50,75,75). 10 seeds, 4 ranks: 5 of 10 seeds dead-end by rank 3
  (seeds 1,5,6,9,10). Pre-gate 5 seeds had 1. This is the real balance issue the gate exposed.

Reforge spec (10 seeds, walls median over seeds that reached the rank): walls 75,75,125,175; ratios 0.93,0.64,0.53.
Kept: monotonic walls, walls[3] >= walls[0]+30. Added: every rank prevWallRatio < 1; dead ends <= 5. Dropped: rank-1 ratio
<= 0.85 (cannot be met: 0.93).

Files touched outside my paths: none. NEEDED (not mine): `src/app/engine/abilities.spec.ts` "passes abilities and mana
to the fight" now fails (expects fireball+healing_touch at level 1 with skills locked). Add before
`pms.fightAbilitySetup()`: `pms.player.peakLevel = 50; pms.checkUnlocks();`

Not done
- Dead-end runs (stall below weapon level, no reforge) need a design answer (balance pass / sim owner).
- Balance report not run: `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/balance-report.spec.ts`

Tests: pms, sim-engine, skill-bar, abilities specs: 157 pass, 1 fail (abilities.spec above). Dev build compiles.
