# Set tokens: fights and rolls to the first complete set (fu-111, seeds 1-6)

**Summary for the owner.**
- By level 250 the sim earns only 84 tokens (85 on the one seed with a rebirth; the replay gives 96 there because it overstates repeat-clear income), 4-8 per 1,000 fights: 5 rolls at cost 15, 10 rolls at cost 8. The first roll is affordable after 125-175 fights (L25 boss).
- With purely random rolls a complete set needs 22-28 rolls (330-420 tokens at 15). Far beyond the run: about 65,000-308,000 fights (extrapolated, so rough), against 10,000-19,000 fights to reach L250. Random rolls effectively never finish a set in play.
- Cost 8 roughly halves this (31,000-136,000 fights) but still needs 22-28 rolls, so it is still out of reach.
- Pity pick (decision 6) is the lever that matters: 6 rolls complete a set on every seed. At cost 8 that is 48 tokens, reached at fight 1,270-5,535 (about L100-150); at cost 15 it is 90 tokens, about 13,000-25,000 fights (end of the L250 run).

**Applied (fu-290).** `SET_ROLL_COST` is now 8 (was 15). A roll for a missing piece picks the incomplete set with the most pieces already owned (ties random among those sets) and then a random missing piece of it; with no piece owned yet it is random over all missing pieces. Applies to every missing-piece roll, no roll limit. The Ancient roll is unchanged. The Sets help line says this.

**How the model works.** The sim awards set tokens from milestone bosses (`bossPayout`) but never rolls, and records no token timeline. The spec runs the sim to L250 sampling every 5 fights, replays the level path and pays `bossPayout(level, firstClear)` at each boss level passed, then rolls with the `chooseSetRoll` rule (uniform over unowned pieces of `ITEM_SETS`; `SET_ROLL_COST` = 15, 8 is a spec-local parameter) or the pity rule (piece from the set with most pieces owned). Fights to roll n = first fight with cumulative tokens >= n x cost; past the run's end income is extrapolated at the second-half token rate (marked extrap). Not modelled: free set drops, collector prestige bonus, token spending on anything else. The replay total equals the sim's own token count on 5 of 6 seeds; seed 3 (1 rebirth) replays 96 vs sim 85, so its repeat-clear income is overstated by the replay.

| seed | fights to L250 | tokens (sim) | per 1000 fights | first roll fight | random rolls | fights to set, cost 15 | fights to set, cost 8 | pity rolls | pity fights, cost 15 | pity fights, cost 8 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 15,367 | 84 | 5.5 | 160 | 28 | 144,439 x | 69,146 x | 6 | 17,670 x | 2,585 |
| 2 | 10,367 | 84 | 8.1 | 145 | 28 | 184,514 x | 82,927 x | 6 | 13,475 x | 1,490 |
| 3 | 13,350 | 85 (replay 96) | 7.2 | 125 | 22 | 65,415 x | 31,150 x | 6 | 13,350 | 5,535 |
| 4 | 18,914 | 84 | 4.4 | 145 | 26 | 308,233 x | 136,152 x | 6 | 24,583 x | 1,270 |
| 5 | 11,452 | 84 | 7.3 | 140 | 24 | 169,460 x | 73,280 x | 6 | 14,885 x | 2,715 |
| 6 | 12,572 | 84 | 6.7 | 175 | 28 | 118,158 x | 56,565 x | 6 | 14,456 x | 4,670 |

x = extrapolated past the end of the run. Seeds 7-10 not run: 1-6 are consistent.

Raw lines (`[SETTOK]`): see `docs/handoffs/fu-111.md` for the command; the lines are in the table above (one per seed, all fields).
