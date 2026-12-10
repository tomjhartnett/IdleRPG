# Sim smithing policy: weapon-first (fu-109)

Summary for the owner: the weapon-first policy is built and tested (sim-engine.ts, option `smithPolicy: 'weapon-first'`, Main Hand to +10, then spread over the rest), but the full re-run did not happen in the quiet window. So there is no old-vs-new result yet.
What the finished baselines (old spread policy) already show: smithing matters a lot on seeds 3 and 4. With smithing off, neither seed reaches L150 in 600000 fights (peaks L75 and L100); with smithing on, both reach L150 in 5533 and 1267 fights.
Whether weapon-first changes that is open. Both-on already reaches L150 on seeds 1-4, so any gain shows in fights and dps, not reach.

| config | seed | old policy result | new policy result |
|---|---|---|---|
| both on | 1-4 | reached L150 (see log) | pending |
| no smithing | 3 | not reached, peak L75 | n/a |
| no smithing | 4 | not reached, peak L100 | n/a |
| all configs | 5-10 | pending | pending |

Note: the late-game spec cannot pass `smithPolicy` (spec and sim-types are outside this lane); to run the new policy, set `DEFAULT_SMITH_POLICY = 'weapon-first'` in sim-engine.ts and re-run per seed.
