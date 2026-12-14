# Prestige 200 floor vs the sim (fu-302)

Measured. Sim: `late-game-250.spec.ts`, research on, seeds 1-10, all reached L200 with no rebirths. Floor: `prestige-200-floor.md`.

**Headline: sim median to L200 is 7258 fights and 32601 s (range 2153-10507 fights, 9233-45487 s). The S4 floor is 303 fights / 242 s, so the sim is about 24x in fights and about 135x in seconds. Against S2 (75 fights) it is about 97x.** The seconds ratio is larger than the fights ratio because the sim spends about 4.5 s per fight (32601 / 7258) against the floor's 0.8 s.

## Per seed (fights to L200 = sum of `fightsAtLevel` for levels 1-199; seconds from the first 25-fight sample at level >= 200)

| Seed | 1-49 | 50-99 | 100-149 | 150-199 | Total | Sim s |
|---|---|---|---|---|---|---|
| 1 | 174 | 181 | 1602 | 196 | 2153 | 9233 |
| 2 | 187 | 244 | 1546 | 1665 | 3642 | 15200 |
| 3 | 171 | 1164 | 1481 | 7691 | 10507 | 37868 |
| 4 | 2685 | 362 | 2047 | 4782 | 9876 | 45487 |
| 5 | 2139 | 442 | 3495 | 2040 | 8116 | 35992 |
| 6 | 1910 | 481 | 1384 | 4875 | 8650 | 38537 |
| 7 | 2782 | 1072 | 155 | 3914 | 7923 | 40513 |
| 8 | 107 | 2860 | 771 | 163 | 3901 | 17712 |
| 9 | 279 | 1690 | 128 | 601 | 2698 | 13640 |
| 10 | 1754 | 253 | 4310 | 276 | 6593 | 29211 |

## Per band

| Band | Floor S2 | Floor S4 | Sim median | Sim range | Median / S4 |
|---|---|---|---|---|---|
| 1-49 | 21 | 47 | 1017 | 107-2782 | 22x |
| 50-99 | 26 | 66 | 462 | 181-2860 | 7x |
| 100-149 | 13 | 87 | 1514 | 128-4310 | 17x |
| 150-199 | 15 | 103 | 1853 | 163-7691 | 18x |
| Total to L200 | 75 | 303 | 7258 | 2153-10507 | 24x |
| Seconds to L200 | 60 | 242 | 32601 | 9233-45487 | 135x |

Band medians do not add up to the total median (medians are per column). Spread is huge between seeds, and no band is consistently the bad one: seed 3 spends 7691 fights in 150-199, seed 8 spends 2860 in 50-99, seed 7 spends 2782 in 1-49 but 155 in 100-149.

## Where the gap comes from

- **Fights are not XP-limited, they are gate-limited.** The floor takes 303 fights because every fight levels up on schedule. The sim's median band is 5 to 20x the floor's in every band, and individual seeds sit thousands of fights in one band (seed 3: 7691 fights across levels 150-199, about 154 per level against the floor's 2). That is stalling at a level (boss gate or a losing fight loop), not slow XP. The early-economy sample (seed 7, `[BALANCE] EARLY ECONOMY`) already shows L25 held from fight 75 to beyond fight 450.
- **Gap multiplier.** S4 keeps gap 3 with a level-1 weapon; a real build sits near 1, worth up to 3x the S4 fights (about 900 fights). This explains at most about 3 of the 24x.
- **Rest of the gap (about 8x) is losses, retries and gear waits**, not measured separately here: this run records fights per level (losses included) but not wins vs losses, so the split between boss-gate retries and gear-limited grind is not shown by these numbers.
- **Seconds per fight 4.5 vs 0.8**: the sim's fights are longer (enemies that survive more rounds, a 1 s win pause, losing fights) so time inflates beyond the fight count: 135x vs 24x.
- **Rebirths:** all runs `rebirths=0`, so rebirth cost is not in the gap. **Rarity:** S4 already uses the real 60/25/10/4/1 mix.
- **S1 and S3 are not reachable.** They assume every normal kill is Legendary (1 percent in play) and a level-1 weapon that one-hits everything at gap cap 3. A weapon too weak to win loses, and one above the monster pays no more than 1x, so no real build gets both. They are bounds, not targets.
- **S2 is not reachable.** It refills rested XP before every fight, but rested XP only comes from offline time (0.25 of a level per hour).

Proposal: split `[LATE250]` per band into wins and losses (`winsAtLevel` exists) to size the retry share of the 8x.
Proposal: if a Prestige 200 target is wanted near S4, the stalled bands (seeds 3, 4, 6, 7 at 150-199, seed 8 at 50-99) are where tuning would pay most.

## Commands

```
BALANCE_REPORT=1 LATE_SEEDS=1,2,3,4,5 LATE_VARIANTS="research on" npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/late-game-250.spec.ts 2>&1 | grep "L200 bands"
BALANCE_REPORT=1 LATE_SEEDS=6,7,8,9,10 LATE_VARIANTS="research on" npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/late-game-250.spec.ts 2>&1 | grep "L200 bands"
```
