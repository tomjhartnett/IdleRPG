# Prestige 200 floor vs the sim (fu-302)

**Status: partial. The sim does not print fights or seconds at level 200, so the band table cannot be filled. Only fights to L250 exist (today's `[LATE250]` run): median 15244 fights (research on, seeds 1-10) against 303 for the S4 floor and 75 for S2 to L200. Even allowing that L200 comes earlier than L250, the sim is far above the floor.**

## What the sim reports

- `late-game-250.spec.ts` prints per run only `fights` to the target (L250), `rebirths`, `gold` and `dps`: no sim seconds, no per-level or per-band split (source: `resim-2026-12.log`, section (b)).
- The engine records what is needed: `SimResult.fightsAtLevel` and `winsAtLevel` (every fight, losses included, keyed by the level at fight start; `sim-engine.ts:254`) and `SimSample.timeSeconds` when `sampleEveryFights` is set (`sim-engine.ts:631`). The spec sets `sampleEveryFights: 0` and never prints `fightsAtLevel`, so L200 is not reachable without a spec change. No src or spec change was made (outside this lane's paths).
- No L200 estimate from the L250 total is given: it would be a guess. The L250 figures are an upper bound for L200.

## Numbers available (research on, seeds 1-10, all `rebirths=0`, all reached L250)

Fights to L250 per seed: 22274, 21168, 11887, 11005, 11743, 17573, 22485, 13804, 16683, 12400. Median 15244, range 11005 to 22485. Gold at L250: 4.9M to 18.2M. No-research runs: range 7915 to 38890 fights.

| Measure | Floor S2 | Floor S4 | Sim (research on) | Ratio |
|---|---|---|---|---|
| Fights to L200 | 75 | 303 | not printed; <= 15244 median to L250 (11005-22485) | not available |
| Fights to L250 | not computed | about 303 + 100 to 130 (extrapolated from S4's last two bands, 87 and 103) | 15244 median | about 37x S4 |
| Fight seconds at L200 (0.8 s/fight) | 60 s | 242 s | not printed | not available |

Per-band table (1-50, 50-100, 100-150, 150-200): not available for the sim. Floor columns (S2 21/26/13/15, S4 47/66/87/103) are in `prestige-200-floor.md`.

## Where the gap comes from

Each cause is stated with the evidence the logs give; the sizes could not be split by band.

- **S1 and S3 are not reachable.** They assume every normal kill is Legendary (1 percent in play) and a level-1 weapon that one-hits everything at the gap cap 3. A weapon too weak to win loses, and a weapon above the monster pays no more than 1x, so no real build gets both. They are mathematical bounds, not targets.
- **S2 is not reachable.** It refills rested XP before every fight, but rested XP only comes from offline time (0.25 of a level per hour).
- **S4 still understates fights**: it keeps the gap multiplier at 3 with a level-1 weapon. A real build has a gap near 1, which alone is up to 3x the S4 fights (about 900).
- **Losses, retries and stalls:** the early-economy sample (seed 7, `[BALANCE] EARLY ECONOMY`) sits at L25 from fight 75 to beyond fight 450, about 7 s per fight including the 1 s win pause. That is a boss gate at L25 that the build cannot yet beat.
- **Boss gates:** the floor needs 7 gate fights; the sim can need many failed attempts at each until dps and ehp catch up.
- **Gear waits:** gold earned by L250 is 4.9M to 18.2M, so the sim is paced by gold, gear and smithing growth, not by the XP curve.
- **Rebirths:** all 20 research runs and the no-research runs show `rebirths=0`, so rebirth cost is not part of this gap.
- **Rarity:** S4 already uses the real 60/25/10/4/1 mix, so rarity luck is not an extra gap.

Proposal: add `fightsAtLevel` sums for the four bands and `timeSeconds` at L200 (for example `sampleEveryFights: 25` and a per-band print) to the `[LATE250]` line in `late-game-250.spec.ts`, then rerun seeds 1-10 and fill the table.

## Command not run (needs the spec change first)

```
BALANCE_REPORT=1 LATE_SEEDS=1,2,3,4,5 LATE_VARIANTS="research on" npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/late-game-250.spec.ts
```
