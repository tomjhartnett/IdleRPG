# Weapon-first smithing vs spread (fu-109, trimmed set)

Summary for the owner: weapon-first smithing (Main Hand to +10 first, then lowest-first) does not change whether smithing pays. With smithing on, the sim reaches L150 in all 6 seeds under both policies, in a median of about 2,700 fights (spread) versus about 2,250 (weapon-first), with 0 rebirths in both medians. With smithing off, only 4 of 6 seeds reach L150 inside the 600,000-fight cap, and the median is about 101,000 fights with 1 rebirth in seed 1. So smithing pays by a very large margin either way, and the policy choice is a small effect inside seed noise (weapon-first is better on 3 seeds, worse on 3). Median dps is slightly higher under weapon-first (47.9k vs 44.0k) and median gold lower (465k vs 658k).

The trimmed result is clear, so the full 65-run set (4 configs, seeds 1-10) is not needed unless the owner wants it. Run it only if the result is judged unclear.

Notes: the policy only acts when smithing is spent, so "no smithing" is identical under both policies (checked on seed 2, identical line). Medians over seeds 1-6 (upper median).

| Config | Policy | Reached L150 | Fights (median) | Gold (median) | dps (median) | Rebirths (total over 6 seeds) |
|---|---|---|---|---|---|---|
| both on | spread | 6/6 | 2,711 | 657,606 | 43,962 | 1 (seed 3) |
| both on | weapon-first | 6/6 | 2,252 | 465,246 | 47,877 | 0 |
| no smithing | spread or weapon-first | 4/6 (seeds 3, 4 hit the cap) | 101,093 | 21.4M | 15,871 | 1 (seed 1) |

Per-seed fights, both on (seeds 1-6): spread 2584, 1488, 5533, 1267, 2711, 4667; weapon-first 4158, 7543, 631, 2252, 2018, 2141.
Raw lines: late-game-2026-12.log. Run with LATE_POLICY=weapon-first (karma passes --late-policy).
