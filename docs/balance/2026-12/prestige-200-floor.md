# Prestige 200 floor (fu-301)

**A perfect player who never loses, never waits and gets every generous rule reaches level 200 (the Prestige unlock) in 26 fights, which is 20.8 s of fight time (0.006 h) at the slowest swing the weapon generator allows, or 0.26 s at the engine's hard swing floor.** Anything slower than this is not a balance problem of the XP numbers but of play. The spec is `src/app/simulation/prestige-floor.spec.ts`; every XP rule is imported from the engine, not copied.

## Result per band

Fights taken inside each band (S1 = the hard floor).

| Scenario | L1-50 | L50-100 | L100-150 | L150-200 | Total fights | Fight time at 0.8 s/fight | Hours | At 0.01 s/fight | With 1 s win pause (0.8+1) |
|---|---|---|---|---|---|---|---|---|---|
| S1 hard floor: Legendary every kill, rested pool full each fight, research and set bonuses | 7 | 8 | 5 | 6 | 26 | 20.8 s | 0.0058 | 0.26 s | 46.8 s (0.0130 h) |
| S3 as S1 without rested XP | 8 | 9 | 6 | 6 | 29 | 23.2 s | 0.0064 | 0.29 s | 52.2 s (0.0145 h) |
| S2 expected rarity mix, rested full, bonuses | 21 | 26 | 13 | 15 | 75 | 60.0 s | 0.0167 | 0.75 s | 135.0 s (0.0375 h) |
| S4 bare engine: expected rarity, no rested, no bonuses | 47 | 66 | 87 | 103 | 303 | 242.4 s | 0.0673 | 3.03 s | 545.4 s (0.1515 h) |

Seconds per band for S1 at 0.8 s/fight: 5.6 | 6.4 | 4.0 | 4.8. In every scenario 7 of the fights are milestone bosses (levels 25, 50, ... 175).

Raw `[FLOOR]` output (run 14 Dec 2026):

```
[FLOOR] S1 ... fights 26 (boss 7) | bands L1-50: 7 | L50-100: 8 | L100-150: 5 | L150-200: 6
[FLOOR] S2 ... fights 75 (boss 7) | bands L1-50: 21 | L50-100: 26 | L100-150: 13 | L150-200: 15
[FLOOR] S3 ... fights 29 (boss 7) | bands L1-50: 8 | L50-100: 9 | L100-150: 6 | L150-200: 6
[FLOOR] S4 ... fights 303 (boss 7) | bands L1-50: 47 | L50-100: 66 | L100-150: 87 | L150-200: 103
```

## Assumptions (each takes the generous side)

- **Monster level is fixed to the player's level**, so no zone choice exists; "best zone" is moot. `sim-engine.ts:312` (`spawnMonster` uses `player.level`).
- **XP per kill** = level x rarity scale x 5; scale Common 1, Uncommon 2, Rare 4, Epic 8, Legendary 16, Boss 32 (`entity.model.ts:380-391`, read through `new Monster(level, rarity).xpAwarded`).
- **Gap multiplier at its cap 3** by holding a level-1 weapon (`rewards.ts:28-32,41-58`; used through `victoryXp`). A level-1 weapon is assumed to still one-hit everything; this is the most generous reading. A weapon above the monster would cap at 1 here (the 8x blast cap only applies to a weapon above the monster's level, which pays `weapon/monster`, at most 1 at equal level for a fresh character).
- **Rarity**: S1/S3 make every non-boss kill Legendary (the player cannot choose it; 1 percent in reality). S2/S4 use the real roll odds 60/25/10/4/1 (copied from `sim-engine.ts:370-377`, private there).
- **Gate**: at each milestone level the first fight is the boss attempt (`rewards.ts:90`, `BOSS_ATTEMPT_EVERY`); a perfect player wins it, it lifts the gate before its XP banks (`combat-manager.service.ts:452`), so a gate costs one boss fight and wastes none. XP overflow carries across levels (`entity.model.ts:301-313`), `gatedXp` applied exactly.
- **XP curve** `round(10 * level^1.4)` via `xpToNextLevelFor` (`rewards.ts:23`).
- **Rested XP** (S1, S2): bonus = min(base XP, pool) per kill (`combat-manager.service.ts:468-472`), pool cap 1.5 x the level's XP need (`:179`). Rested only fills from offline time in the live game (`offline-progress.service.ts:53,183`, 0.25 of a level per hour), so a player who never waits would have none; S1/S2 refill the pool to cap before every fight, which is more than any play allows. S3/S4 have none.
- **Bonuses** (S1-S3): Quick Learner research at max (+10 levels x 10 percent = +100 percent, `player-management.service.ts:42,829`) from level 100 when Research unlocks (`feature-unlock.service.ts:50`); the sum of every `xpPercent` bonus across all item sets (`item-set.model.ts`, +16 percent) from level 1 as if all were worn at once. Prestige XP is 0 (needs level 200). **Not modelled**: relic Scroll of Learning, +0.1 percent XP per relic level (`relic-manager.service.ts:283-286`); I did not find a relic level cap in the time available, so a large relic level could shave the floor further. Even +100 percent XP would move S1 by only a few fights.
- **Fight time**: a one-hit kill ends at the first player swing, which is `attSpd x relic scale x (1 - haste)` floored at 0.01 s (`fight-engine.ts:243`; relic scale floor 0.05 at `:159`, haste cap 0.9 at `:242`). The 0.01 s column is that engine floor (hard-coded, not exported, so copied). The 0.8 s column is the fastest weapon the generator rolls (`item-generator.service.ts:212`, `max(0.8, 1.5 - reduction)`), no relic or haste. `Weapon.attackSpeed` itself floors at 0.05 (`item.model.ts:317-321`). The win pause `WIN_PAUSE_SECONDS = 1` (`rewards.ts:14`) is shown separately, because "fight time" excludes it.
- **No rebirths, no deaths, no loot, no gold or gear needed**: only XP is modelled.

## Re-run

```
BALANCE_REPORT=1 npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/prestige-floor.spec.ts 2>&1 | grep "\[FLOOR\]"
```

Without `BALANCE_REPORT` the report is skipped and the 3 sanity `it`s run.

## For fu-302

Compare the sim's and playtest's fights and fight seconds to L200 against these rows. S1 (26 fights, 20.8 s at 0.8 s/fight) is the unbeatable bound; S4 (303 fights, 242 s) is what the bare engine allows with ordinary rarity luck and a level-1 weapon (not reachable by a real build that must win fights, since a level-1 weapon cannot one-hit high-level monsters). A real run's gap to these rows is lost to defeats, weaker-than-one-hit fights (fight length above one swing), rarity luck, gear and waiting, not to the XP curve. Note the floor is dominated by the 3x gap multiplier and per-kill XP growing faster than the level curve (`level x 5` x scale vs `10 x level^1.4`): late bands need fewer fights than early ones in S1-S3.
