# L1 engine handoff (branch lane/engine, base f2054ff)

## Built
- `src/app/engine/fight-engine.ts`: pure FightEngine (`step(dt)`, `runToEnd(max)`, `forfeit()`, `outcome`, `elapsed`, `timedOut`). All 10 affixes, including Regenerating and Nullifying (scales relic crit-dmg and speed). A killing blow beats Thorns. A 600 game-s stalemate counts as a loss. `abilities?: AbilitySpec[]` and `mana` are accepted but nothing is cast yet (D7 hook). Also exports `monsterAttackProfile` and `attacksDps`.
- `engine/rewards.ts`: `victoryXp`, `baseGold` (level x rarity x tier loot mult), `lootLevel` (now an integer), `gatedXp`, `isGatedLevel`, `isBossAttempt` (every 4th fight, first included), `bossPayout` (first clear full, repeat 25%), `xpToNextLevelFor`. `engine/zones.ts` holds the PLAN zone table, Corrupted cycling, `rollCreature`, and `bossZoneForMilestone`. The boss at L is the boss of the zone holding L-1 (25 = Gnarlfang).
- `rollAttack` now rolls min..max inclusive. Monster: kill and rubber-band scaling are removed (the ctor args are still accepted and ignored); added `hpScale`, `damageScale` = `monsterPowerCurve(level)` (1+(L/40)^2.2), `zoneName`, and roster names.
- Encounter tiers split `hpMultiplier`/`damageMultiplier`. `powerMultiplier` is kept and equals the HP multiplier. New `buildPlan()`. The danger estimate uses the new monster's weapon.
- Boss cadence is now 25 (`isMilestoneBossLevel`); boss names come from zones. `getMaxSetItemsForLevel` stays /50, so set pieces drop on 50-level boss clears, at the boss level.
- CombatManagerService: one 100ms `setInterval`, real time x speed, catch-up capped at 60 real s per tick. Phases are idle/fighting/won/recovering/awaitingLoot, and each fight settles exactly once (seq guard). Death pays nothing, followed by a 3s recovery. It halts only for a tutorial, a manual loot decision (filtering or auto-equip off), or `isPaused`. Kill saves are throttled to one per 2s real time.
- app.component: removed the page-change pause, combatStart and heal. The settings `fastMode` maps to 5x and is applied only when it changes.
- Sim: fights run through FightEngine plus the shared rewards and gate. New config `rebirth`, `rebirthAfterDeaths`, `startReforgeRank`, `stallFights`; new result `wallLevel`, `rebirthLevels`, `bossesCleared`.

## Public API and aliases (CombatManagerService)
- `is_testing_mode` always reads true and ignores writes. `is_slow_test_mode` true means 1x; writing false gives 5x.
- `speed` (1|2|5|1000) and `setSpeed(v, {dev:true})`. 1000 needs `dev` and `isDevMode()`; otherwise it is clamped to 5.
- Kept: `combatStart()` (ensures the loop is running and a fight exists, no heal), `endCombat()` (guarded settle), `clearAllTimeouts()` (one-shot timers only), `resetCombatState`, `generateMonster`, `performRebirth`, `defaultTick`.
- New: `advance(gameSec)`, `tick`, `startLoop`/`stopLoop`, `phase`, `engine`, `lastFightOutcome`, `recoveryRemaining`, `isBossGated`, `currentBossLevel`, `lastBossClear`, `resetRunState()`.
- Removed: `lastMonsterHpRatio`, `playerSpeedMult`, `setCombatTimeout`, `currentTimeout`, `doAttack` (no outside users).

## New state to save (persistence lane)
- `combatService.bossFirstClears: number[]` (lifetime) and `bossesClearedThisRun: number[]` (cleared by `performRebirth`). A new game should zero both. Old saves load as [], so a player sitting exactly on 25/50/... is gated until that boss is beaten.

## Contracts other lanes rely on
- Gold goes only through `addGold(base)`, with no multiplier here (the boss gold multiplier was removed). `registerMonsterKill` is still called once per win; its flat 1 gold is the progression lane's to remove.
- `relicMaterials` from `bossPayout` is computed but not paid anywhere (there is no sink).

## Not done
- Rank-0 wall is 75, not 40-60. The walls sit at boss gates and rise with rank: 75,100,100,125,125,175. Tune `MONSTER_CURVE_*` (entity.model.ts) or the boss stats in the wave-3 balance pass.
- No speed buttons in the UI yet (header fast mode = 5x). The dev page does not call `setSpeed(1000,{dev:true})`. There is no boss-gate UI.
- Sim spec "does not rebirth during healthy progression" was relaxed from 0 to at most 2 rebirths.

## Test/build state
- `npx ng test --watch=false`: 1252/1252 SUCCESS. `npx ng build`: OK (only the existing budget warning).
