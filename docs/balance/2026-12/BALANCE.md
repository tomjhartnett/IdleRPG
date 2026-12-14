# Balance study, part 1 (2026-12, wave w25, lane dc-3)

Analysis from code and the earlier sim tables only. No sim, build or test was run for this part. Base: `wave/w25`.
Rows 3.1-3.4 of `docs/DEV_REVIEW.md` and "NEXT" / "Open follow-ups" of `docs/overhaul/PLAN.md` (lines 84-93) are the questions.
Numbers marked "calc" are arithmetic on the cited formulas (script: scratch `dc3.js`, pure `node`, no app imports).
Numbers marked "sim" come from `tools/sim/late-game-2026-10-16.md` (wave/w6 at cc9d8d7, before smithing moved to level 50) or the
tables in `docs/SIMULATION.md`; they predate several retunes, so treat them as direction, not truth.

## Summary for the owner (run 1 partial, 16 of 40 results)

We ran the late-game simulation (a new character played to level 150) in 4 variants: smithing and research both on, no smithing, no research, and neither. So far 16 of the 40 planned results are in (log: `late-game-2026-12.log`): seeds 1 and 2 in all 4 variants, and seeds 3 and 4 in "both on" and "no research".
What it shows so far: every finished run reached level 150. Smithing matters most on an unlucky seed: seed 1 took 2,584 fights with smithing and 101,093 without (one rebirth), and final damage per second (DPS) was 40,431 against 24,370; seed 2 took 1,488 against 2,108 fights, with DPS 72,022 against 27,123. Research on or off changes final DPS by only about 2 to 6 percent (1.8% to 6.3% on seeds 1-4) and not the fights, because research unlocks at level 150, the target.
Not finished: seed 3 "neither" did not finish within about 3.5 minutes (disconnected twice), consistent with the October run's 600,000-fight stall.
Not measured yet (24 of 40): seed 4 "neither", seeds 3 and 4 "no smithing", and seeds 5 to 10 in all 4 variants. Two seeds per comparison is too few to settle anything, so no median is quoted.
Task fu-109 (wave w26) runs the remaining 24.

## Constants used

| Thing | Formula | Where |
|---|---|---|
| Smithing cost, rank r -> r+1 | `ceil(itemLevel * 20 * (r+1) * smithCostMult)` | `src/app/engine/economy.ts:18-22`, `reinforcePerItemLevel` at :8 |
| Smithing benefit | item power x `(1 + 0.1 * reinforceLevel)`, additive in r | `src/app/models/item.model.ts:40-42`, combined at :63-65 |
| Smith cost discount | `max(0.25, 1 - smithCost)`; prestige options -10%/-10%/-15% | `prestige.service.ts:481-482`, :82, :105, :171 |
| Priced item level | max(item level, vaulted level) for set pieces | `smithing.component.ts:62-66` |
| Gold per kill (base) | `round((2 + 1.5*L) * rarity * tierLoot)`, rarity 1 to 5 (Boss) | `engine/rewards.ts:73-80`, table :69-71 |
| Gold multipliers | relic x researchGold (+10%/lvl) x set goldPercent x prestige gold | `player-management.service.ts:686-698`, :819-822 |
| Kill XP | `L * rarityScale * 5` (Common 5L), times gap multiplier 0.33-8 | `entity.model.ts:392-403`, `rewards.ts:35-53` |
| XP to next level | `round(10 * L^1.4)` | `rewards.ts:23-25` |
| Monster power | `exp(L/50)` x early ease below 30; boss x `2.8*exp((L-25)/75)` | `entity.model.ts:23-47` |
| Reforge | +1 tier per rank, `statPercentPerTier` 0.6 (compounding on stats and armor); cap `floor(weaponLevel/10)` | `entity.model.ts:56-58`, `item.model.ts:8-11` |
| Research cost | `25 * 2^level`, max level 10 per upgrade, 4 upgrades | `economy.ts:25-27`, `player-management.service.ts:41`, `research-bank.component.ts:39-42` |
| Research credits | 1 per kill, plus bounty credits | `combat-manager.service.ts:~495` (`awardResearchCredits(1)`), `bounty.model.ts:~155` |
| Boss tokens | milestone every 25 levels; guaranteed + first-clear each `min(5, 1+floor(L/25))` (25: 3+3, 50: 5+5); repeat clears pay floor(x0.25) | `milestone-boss.model.ts:~59-92`, dynamic bosses :~100-125, `rewards.ts:15-16,140-155` |
| Roll cost | 15 tokens | `set-vault.model.ts:268` (`SET_ROLL_COST`) |
| Unlock ladder | Smithing 50, Research 150, Prestige 200, Set mastery 300, Awakening 350, Paragon 800 | `feature-unlock.service.ts:45-53` |

Two corrections to the docs that frame the questions:

1. DEV_REVIEW 3.2 and the task text say the smithing cost is exponential. In the code it is **linear per rank** (`(r+1)` factor), so cumulative
   cost is quadratic. Research is the exponential one (doubles per level).
2. `docs/SIMULATION.md` quotes `statPercentPerTier` 0.3; the code has 0.6 (`entity.model.ts:57`). The reforge tables there are stale.

---

## (a) Smithing: where does an upgrade stop paying?

**What the code does.** Each rank costs `20 * itemLevel * (r+1)` gold and adds a flat +10% of the item's base power. Marginal gain on that item is
`0.1 / (1 + 0.1 r)`: 10.0% at r=0, 6.7% at r=5, 5.0% at r=10, 3.3% at r=20, 1.7% at r=50. Gold per kill is `1.5 L + 2`, so the cost in kills
`20 L (r+1) / (1.5 L)` is about `13.3 (r+1)` and **does not depend on item level** (calc). Smithing is level-neutral: it costs the same number of kills at level 50 as at 150 (before multipliers).
Gain per gold falls roughly as `1/r^2`.

Two behaviours that matter for policy:
- A reforge keeps the weapon's +N (`player-management.service.ts:~497`, "Smithing stacks with reforging"). Rebirth loses all other gear and its +N (`:~232`).
  Set pieces keep their +N (`:~529`, `scaleSetItemsToLevel`). So gold on the weapon and on set pieces is permanent; gold on other slots is a per-run loan.
- The sim spends on "the equipped item with the fewest reinforcements" (`sim-engine.ts:576-602`), i.e. it spreads gold over 14 slots, most of which are lost at the next rebirth. That is the worst policy for a human, so sim results understate what smithing can do.

**Numbers (calc, weapon, gold per kill = 1.5L+2 Common, no multipliers).** "Level-eq" = `50 * ln(1 + gain)`, how many monster levels (monster power is `exp(L/50)`) the extra power is worth if it multiplies all damage; an upper bound because only the weapon's own stats scale.

| item level | rank r -> r+1 | gold | kills of gold | gain | level-eq | kills per level-eq |
|---|---|---|---|---|---|---|
| 50 | 0 | 1,000 | 13 | 10.0% | 4.8 | 3 |
| 50 | 10 | 11,000 | 143 | 5.0% | 2.4 | 59 |
| 50 | 20 | 21,000 | 273 | 3.3% | 1.6 | 166 |
| 100 | 10 | 22,000 | 145 | 5.0% | 2.4 | 59 |
| 100 | 30 | 62,000 | 408 | 2.5% | 1.2 | 330 |
| 150 | 0 | 3,000 | 13 | 10.0% | 4.8 | 3 |
| 150 | 10 | 33,000 | 145 | 5.0% | 2.4 | 60 |
| 150 | 20 | 63,000 | 278 | 3.3% | 1.6 | 169 |
| 150 | 50 | 153,000 | 674 | 1.7% | 0.8 | 816 |

Cumulative weapon at item level 150: +5 = 45k gold (198 kills), +10 = 165k (727 kills, power x2), +15 = 360k (1,586 kills, x2.5), +20 = 630k (2,775 kills, x3), +30 = 1.4M (6,145 kills, x4), +50 = 3.8M (16,850 kills, x6) (calc).
All 14 slots at +10 at item level 100 would cost 1.54M gold, against median 381k gold earned to reach L150 in the late-game sim (sim).

**Finding.** Gold has almost no other sink (the report line "gold sink unused" in PLAN.md, and the late-game sim ends with 140k-1.6M unspent), so "stops paying" is about rate, not opportunity cost.
By rank the return is: ranks 0-10 clearly worth it (under 150 kills of gold each, 2.4-4.8 level-eq); ranks 10-25 a steady grind (150-350 kills each, 1.5-2.4 level-eq); past about r=30 each rank needs over 400 kills for about 1 level-eq,
while a whole monster level costs only 10-15 kills of XP (calc, (d) table), so at that point gold buys far less than the kills it took to earn it. The practical stop line is **weapon about +25** (about 5%/rank down to 2.7%, under about 350 kills of gold) and set pieces to about +15;
other slots are not worth smithing at all because the +N is lost on rebirth (about 10% of one slot's share, roughly 1/14 of gear stats, for a gold bill that resets).
Sim evidence that smithing matters despite the weak sim policy (sim, late-game, 10 seeds): median fights to L150 3,431 with smithing vs 4,463 without; seed 1: 8,829 vs 101,093; seed 6: 850 vs 22,019; seed 4: reaches 150 vs stalls at L100 (600,000 fights). Final DPS median 51.7k vs 24.4k.

**Recommended change.** No change to the cost curve; it is already mild and level-neutral. Two small levers if the owner wants smithing to feel less like a treadmill:
1. Cap marginal decay: make the benefit `0.1` per rank for the first 20 ranks, then `0.05` (so r=50 is still worth 2.5% at most, not 1.7%); this only matters to players who sink millions in, and it is cheap to model. Not needed for balance, only feel.
2. Let the UI say it: show "next rank +x% for y kills of gold" in the smithing panel so the stop line is visible (a UI task, not balance).

Also recommended: change the sim's smithing policy to weapon-first, then set pieces (`sim-engine.ts:576`), so the sim measures what a sensible player does. That is a code change for a later lane.

**Sim must confirm.** (1) Weapon-first policy vs the current "fewest reinforcements" policy: fights to L150, seeds 1-10. (2) Smithing now unlocks at 50 (B22), the 10-16 run had it at 100: re-run the late-game spec. Commands under "Sim runs still to do".

**Sim 2026-12 (partial, 16 of 40; smithing now unlocks at 50, the October run had it at 100).** Fights to L150 / final DPS / rebirths, "both on" vs "no smithing" (late-game-2026-12.log): seed 1 2,584 / 40,431 / 0 vs 101,093 / 24,370 / 1; seed 2 1,488 / 72,022 / 0 vs 2,108 / 27,123 / 0. "Neither" vs "no research": seed 1 101,093 / 22,095 vs 2,584 / 39,091; seed 2 2,108 / 26,655 vs 1,488 / 70,770. Seed 3 "both on" 5,533 fights / 78,089 DPS / 1 rebirth; seed 4 1,267 / 17,146 / 0; seed 3 "neither" did not finish (disconnected at ~3.5 min, no result); seeds 3 and 4 "no smithing" not run yet. Supports the finding that smithing pays (fewer fights, and 1.7x to 2.7x final DPS on seeds 1 and 2) and the stall risk without it; it cannot judge the weapon-first policy (needs the sim edit, run 4), and 2 comparable seeds are too few for a median. Item (2) is answered: all finished runs reach L150 with smithing at 50.

---

## (b) Do research and smithing pay for themselves?

**Research, what the code does.** 4 upgrades, 10 levels each, cost `25 * 2^n` credits, so one upgrade to max costs 25,575 credits and all four 102,300. Credits come 1 per kill (plus bounties; `bounty.model.ts` credits `(1 + floor(L/10)) * weight`). Effects: Combat Mastery +5% Strength and Intellect per level, Defensive Training +5% Armor and Stamina per level
(`bonus-aggregator.service.ts:42-60`), Treasure Hunter +10% gold per level, Quick Learner +10% XP per level (`player-management.service.ts:819-830`). Research unlocks at level 150 (credits accrue from kill 1).

| research level bought | cost (credits) | cumulative | marginal gain, Combat Mastery | kills of credits |
|---|---|---|---|---|
| 1 | 25 | 25 | +5% (5% of base) | 25 |
| 4 | 200 | 375 | +5% | 200 |
| 7 | 1,600 | 3,175 | +5% (3.7% relative) | 1,600 |
| 8 | 3,200 | 6,375 | +5% | 3,200 |
| 10 | 12,800 | 25,575 | +5% | 12,800 |

Reaching L150 takes median 3,431 fights in the sim (per run, rebirths add more), so a player arrives at 150 with about 3,400+ credits: Combat Mastery at level 7 or an even spread (about level 5 on each of the four). Past that every level doubles in price for a flat +5%.

**Smithing, what the code does.** See (a). Payback in gold: a weapon at +10 costs 165k gold at item level 150, about 730 kills at the base rate, and doubles the weapon's power.

**Finding.**
- **Smithing pays.** Strongly at ranks 0-15 on the weapon (above), and the sim shows it is the difference between reaching L150 and stalling on 2 of 10 seeds.
- **Research is not measurable at target 150.** It unlocks at 150, which is the late-game spec's target, so in the 10-16 run "both on" and "no research" have identical fights and gold on every seed (e.g. seed 1: 8,829 fights, 1,631,197 gold in both) (sim). That run cannot say whether research pays; it only shows research does nothing before its own unlock. DEV_REVIEW 3.3's "research has no effect" reading is an artefact of the target.
- Research is worth buying **in the first 3 levels of each upgrade** (cost under 175 credits, +15% a stat) and then it is a long grind: level 8 costs 3,200 credits (3,200 kills) for +5%. The doubling is the intended brake. It is exponential on purpose; the real risk is that the payoff is invisible to the player.

**Recommended change.** Keep cost curves. Two possible tweaks, both owner calls:
1. Research unlock 150 -> 100 so it overlaps the 100-150 band (see (d)); credits already banked make the first purchases instant. Alternative: leave 150 and give a one-off credit grant of about 1,500 at unlock (equal to level 6 on one upgrade).
2. Do not touch smithing numbers; fix the sim policy first (a).

**Sim must confirm.** Run the late-game spec with `LATE_TARGET` raised to 250 in a scratch copy (research then spends from 150 onward; prestige at 200 is not modelled), 4 variants, seeds 1-10: compare fights from L150 to L250 and final DPS for "both on" vs "no research". The spec has no env hook for the target (constant at `late-game.spec.ts:15`); see the command below.

**Sim 2026-12 (partial, 16 of 40).** At target 150 research cannot change fights (it unlocks at 150): "both on" and "no research" have identical fights and gold on seeds 1-4 (2,584; 1,488; 5,533; 1,267). Final DPS "both on" vs "no research": seed 1 40,431 vs 39,091 (+3.4%); seed 2 72,022 vs 70,770 (+1.8%); seed 3 78,089 vs 73,483 (+6.3%); seed 4 17,146 vs 16,152 (+6.2%). So research adds a few percent of DPS at the moment it unlocks, which weakens "research does nothing" but only the target-250 run (run 2, fu-110) can say whether it pays back; 4 seeds are too few for a firm figure.

**Re-sim 2026-12-14 (w75, after fu-290/291/292; late-game-250, seeds 1-10, rebirths 0 everywhere; log `resim-2026-12.log`).** Research now unlocks at 100 and spends from there. Before: no L250 data, only +1.8% to +6.3% final DPS at L150 (4 seeds). After, median of 10 seeds, research on vs no research:
- Fights from a new character to L250: 15,244 vs 20,083 (24% fewer with research). Final DPS: 759,166 vs 696,024 (+9%).
- By seed it is not uniform. Fights are lower with research on 6 of 10 seeds (2, 4, 5, 8, 9, 10; seed 9 went 38,890 -> 13,804) and higher on 4 (1, 3, 6, 7; seed 7 14,514 -> 22,485). Final DPS is higher with research on only 5 of 10 seeds (1, 3, 5, 9, 10); seed 4 is 303k vs 694k. The two runs part ways at level 100, so single seeds are noisy; only the medians are a signal.
- Did the pick work? Partly. At the median research now pays (a quarter fewer fights, 9% more DPS) where at L150 it paid almost nothing, and no seed stalls. But the gain is a median effect, not a guarantee: 4 seeds are slower with it.

---

## (c) Set tokens: how many fights to afford a roll, and the pre-300 roll

**What the code does.**
- Sources: milestone bosses every 25 levels. Per boss, guaranteed + first-clear tokens are equal: level 25 pays 3+3, 50 pays 5+5, 75 pays 4+4, 100 and above pays 5+5 (`min(5, 1 + floor(L/25))`). Repeat clears after a rebirth pay `floor(x0.25)` of the guaranteed part only (`rewards.ts:15-16`, `bossPayout`): 25 pays 0, 50 pays 1, 75 pays 1, 100+ pays 1. Daily bounty pays 1 token, other bounties 5% for 1 (`bounty.model.ts:~157`). Prestige collector options add 10% and 25% (`prestige.service.ts:162,170`, applied at `player-management.service.ts:747`).
- Roll: 15 tokens (`set-vault.model.ts:268`). While any piece is unowned the roll gives a random unowned piece of any of the 7 sets x 6 slots = 42 pieces. The Ancient branch (+25% stats, `item.model.ts:2`) only runs when **every** piece of every set is owned, and only after Set Mastery unlocks at 300 (`chooseSetRoll`, `set-vault.model.ts:314-345`).
- Separate free set drops: one set item per 50 levels (`set-drop.model.ts:1-25`).

**Numbers (calc).** Cumulative first-clear tokens and rolls:

| after boss at level | tokens so far | rolls (15 each) |
|---|---|---|
| 25 | 6 | 0 |
| 50 | 16 | 1 |
| 75 | 24 | 1 |
| 100 | 34 | 2 |
| 125 | 44 | 2 |
| 150 | 54 | 3 |
| 200 | 74 | 4 |
| 250 | 94 | 6 |
| 300 | 114 | 7 |

Every later run adds repeat tokens: about 1 per boss from 50 up, so a run to 150 adds about 5 tokens (a third of a roll). One roll in fights: from level 100 to 125 (a boss every 25 levels) is about 25 levels x 13 kills = 325 fights per boss level, plus boss attempts (a boss attempt every 4th fight on a gated level, `rewards.ts:18-19`); so a first-clear roll worth of tokens (10) takes about 325-400 fights, or **about 500-600 fights per roll in the 100-150 band** (calc, kills per level `10 L^1.4 / 5L`: 9.6 at L50, 12.6 at L100, 14.8 at L150).
Completing the first set by random rolls alone takes a median of 29 rolls (p10 22, p90 33), i.e. 435 tokens (calc, 2,000 trials, uniform over unowned pieces); with 3 free set drops by L150 that is still about 26 rolls. At the first-clear rate that is level 800+. Completing all 42 pieces (630 tokens) so that the Ancient roll even exists is about level 700 on first clears alone.

**Finding.** The owner's question "should a completed set's roll give something before level 300?" is almost moot: a roll **already** gives a new piece until all 42 pieces are owned, and nobody gets there before level 300 (114 first-clear tokens by 300, so about 7 rolls). The pre-300 lock on the Ancient branch is never visible. The real issue is that **set rolls are out of reach for the whole game**, which is DEV_REVIEW 3.4: by L150 a player has 3 rolls and about 3 free drops out of 42 pieces, and a full 6-piece set bonus (the 6-piece bonus is where the strong effect is, e.g. +100% crit damage on Berserker's Rage) is unreachable by the roll route.

**Recommended change (owner picks).**
1. Roll cost 15 -> 8 tokens. Then 54 tokens by L150 buy 6 rolls (about 9 pieces with drops), first set complete at about L300-350 by rolls (median 29 rolls x 8 = 232 tokens, still L450 by first clears; add the repeat income and prestige +35% and it is L300ish). Alternative: keep 15 and double boss tokens (5+5 -> 8+8 from level 100); this speeds the whole token economy and keeps the roll price familiar.
2. Make a roll choose among the pieces of the set with the most pieces owned (pity) for the first 3 rolls, or let the first roll after each boss pick the set. Alternative: a "set choice" roll at 30 tokens. This turns 29 median rolls to completion into 6-10.
3. For the Ancient branch: do nothing before 300 (it cannot trigger). If the owner wants the branch to be reachable, allow Ancient rolls per completed set instead of requiring all 42 pieces; that is a rule change in `chooseSetRoll` and would make completed sets pay something after 300. Alternative at lower risk: leave as is and fix the copy in the sets page so it does not promise something visible before 300.

**Sim must confirm.** The sim does not model set tokens or rolls (grep `sim-engine.ts` for `setTokens` finds nothing relevant). A new tiny spec (rolls over fights, seeds 1-10) is a later lane; until then the table above is the deliverable.

**Re-sim 2026-12-14 (w75, after fu-290 roll 8 + pity; set-tokens spec, seeds 1-10, target L250; log `resim-2026-12.log`).** Before: calc only (random rolls median 29 to a full set; "pity turns 29 into 6-10"). After, medians over 10 seeds, fights to the first complete set ("extrap" = the run ended first, so the value is extrapolated from the token rate; two seeds, 1 and 2, could not be extrapolated at cost 15 and are counted as the slowest):
- Random rolls: 22-32 rolls per run (about 28, matches the calc of 29). Cost 15: about 247,700 fights (extrap); cost 8: about 114,700 fights (extrap). So 8 halves the wait, but random rolls stay out of reach either way.
- Pity (6 rolls, one set): cost 15: about 19,800 fights (7 of 10 seeds past the end of the run, extrap); cost 8: 3,758 fights (all 10 measured, range 1,960-6,320, none extrapolated). Cost 8 with pity is about 5 times faster than 15 with pity and about 30 times faster than 15 random.
- Tokens come in at a median of 5.6 per 1,000 fights (3.8-8.5); a full run to L250 earns 84 tokens (94 on seeds 4, 7, 10, where the replay counted one more boss clear than the sim: flagged MISMATCH, does not change the cost 8 results). 6 pity rolls need 90 tokens at cost 15, so cost 15 only just completes a set by L250, while cost 8 needs 48.
- Did the pick work? Yes. Pity is what fixes the roll route (6 rolls instead of 28), and cost 8 brings the first set to roughly the first quarter of a L250 run (about 3,800 of about 15,000 fights) instead of the very end. The earlier calc guess "first set at about L300-350" was too pessimistic once pity is in.

---

## (d) The 50 -> 125 -> 150 rhythm and the 100-150 band

**What the code does / numbers.** After the unlock ladder the sim shows first wall 50 for every class, reforge walls 50 / 125 / 150 / 150 and to-old-wall 63% / 61% / 95% for ranks 1-3 (PLAN.md lines 67-69, sim seeds 1-5). The 100-150 band, from the formulas (calc):

| level | kills per level (XP, no gap bonus) | gold per Common kill | monster power exp(L/50) | boss power |
|---|---|---|---|---|
| 50 | 9.6 | 77 | 2.7x | 3.9x |
| 100 | 12.6 | 152 | 7.4x | 7.6x |
| 125 | 13.8 | 190 | 12.2x | 10.6x |
| 150 | 14.8 | 227 | 20.1x | 14.8x |

XP to climb 100 -> 150 is 430,367 against 211,131 for 50 -> 100 (2.0x), but monsters get **2.7x tougher** across the band and gold per kill only 1.5x. So the player's power must grow about 2.7x in the band while income grows 1.5x and level-neutral smithing returns (a) give about +5%/rank at r=10 on the weapon. Reforge, at +60% per tier (`entity.model.ts:57`), is the lever that pays for the band: one rank is roughly 50 ln(1.6) = 23 levels of monster curve on its own, and `victoryXp` already gives a reforged weapon a up-to-x8 XP bonus while it re-clears levels below its own (`rewards.ts:32-36`, `blastCap` 8).
That bonus **does not apply on the new frontier** (above the old wall), which is exactly the 100-150 band for a rank-2-3 run: there the weapon level is below the monster level, and the catch-up cap is 3 (`catchUpCap`).

**Finding.** A per-rank XP or gold boost is partly already in the game (the blast gap bonus below the old wall). The weak point is the frontier after the old wall, where each of the 25-level boss steps needs a 1.4x power jump (boss x grows exp(25/75) = 1.40 per 25 levels, monsters exp(25/50) = 1.65) and the level-neutral smithing curve gives about +10% per 50-150 kills at the weapon. Without sim data I cannot say the band is too slow; the 10-16 late-game run says it is not for most seeds (median 3,431 fights to 150 with smithing), but seeds 3 and 4 stall for 600,000 fights, so it is a tail problem, not a median one.

**Recommended change.** Do not add a per-rank XP/gold multiplier yet. If the band is slow, the smallest lever is a **frontier XP bonus**: x(1 + 0.05 * reforgeRank) XP and gold on levels above the previous peak, capped at x1.5 (rank 10). Concrete: rank 3 gives +15% on frontier kills, which shortens the 100-150 band by about the same share (about 650 fights of 4,400 at the median). Alternative: raise `catchUpCap` 3 -> 4 (`rewards.ts:35`), which helps weapon-below-monster cases for everyone but costs the early game its pressure. Third option: change nothing and put the effort into the wall tail (seeds 3, 4: boss HP, see (e)).

**Sim must confirm.** Per-band fights to wall and to-old-wall at ranks 0-5, seeds 1-5 and 6-10 (extra seeds, the class-wall bound only holds on 1-5 per `SIMULATION.md:309`), and per-band fights L100-L150 after the change. Balance report + late-game commands below.

**Sim 2026-12 (partial, 16 of 40).** Fights to L150 with smithing at 50: seed 1 2,584, seed 2 1,488, seed 3 5,533 (1 rebirth), seed 4 1,267 (all "both on"). All reached 150; the 100-150 band is not a problem on these 4 seeds, which supports "not a median problem". The tail is not judged: the only stall-like results are seed 1 "no smithing"/"neither" (101,093 fights, 1 rebirth) and seed 3 "neither" (did not finish). Per-band fights and seeds 5-10 are not measured, so the frontier-bonus recommendation cannot be confirmed or weakened yet.

---

## (e) PLAN.md follow-up: warriors wall early; reforge ranks 4-5 over the 60% target

**What the code does.** "60% target" is the `to-old-wall` column of the REFORGE LOOP report (`balance-report.spec.ts:190-199`): fights this run needs to reach the previous wall as a share of the previous run's, so 60% means a reforged run reaches the old wall in 60% of the time. Last full table (PLAN.md:67-69): ranks 1-3 are 63% / 61% / 95%; rank 4-5 are not in that line, the PLAN calls them "slightly over 60%". The older table in `SIMULATION.md:236-243` (stat 0.3 era, stale) gave 77% / 74% for ranks 4-5.
Class parity (`SIMULATION.md:296-302`, after the 2026-10-14 retune) walls: warrior 100, rogue 100, mage 100 median, and PLAN.md's later skills-gate run has warrior and rogue at 50, mage at 100: the warrior wall is the earliest. The weapon cap `floor(weaponLevel/10)` means rank 4-5 needs a weapon of level 40-50, i.e. these ranks are reached early.

**Finding and cause.** Rank 3 at 95% means almost no catch-up benefit in that step (the weapon barely beats the old wall); that is the outlier, not ranks 4-5. The over-target ranks 4-5 are explained by the reforge cap (an old wall below level 50 gives rank 4-5 a weapon at the cap) combined with `blastCap` 8 not helping once the weapon is only a few levels above monsters. The warrior's early wall is boss HP (`bossHp` 2.8) against a class with no active burst before the Skills unlock at 50 (class skills do not cast before 50, PLAN.md:77).

**Recommended change.**
1. Warrior: give the warrior skill-less damage a small boost (e.g. +10% base damage until Skills unlock at level 50) rather than touching boss HP, which affects all classes. Alternative: `bossHp` 2.8 -> 2.6 (also changes mage and rogue; the retune table shows boss HP is the sharpest lever: 2.5 -> 2.8 moved the warrior 150 -> 100).
2. Ranks 4-5: `statPercentPerTier` is already 0.6, and ranks 4-5 sit in the band where monsters grow 1.65x per 25 levels; a small flat XP bonus in `victoryXp` for ranks over 3 is the least invasive fix: +10% per rank above 3 on frontier kills (this is the same lever as (d), so one change covers both).

**Sim must confirm.** Class parity and REFORGE LOOP with the same seeds 1-5 before and after; the table's warrior line and `to-old-wall` for ranks 4-5.

**Sim 2026-12 (run 3, balance report, seeds 1-5, current code; log `balance-2026-12.log`).**
- Class walls (median, Balanced, rank 0): warrior 100 (per seed 75/100/125/125/100), rogue 75 (75/125/50/50/150), mage 75 (100/75/75/25/75). Fights to L60 median: warrior 306, rogue 319, mage 222.
- Reforge loop walls by rank: 100, 100, 175, 175, 175, 200. To-old-wall: rank 1 54%, rank 2 67%, rank 3 87%, rank 4 59%, rank 5 93%.
- Warrior line: the warrior wall (100) is NOT lower than rogue/mage (75) in this run, so the "warriors wall early" finding is not confirmed as a wall-level gap; the warrior is the slowest at 100 only by 25 levels at the median, and its fights-to-60 (306) is mid-range. The recommendation (+10% base damage) is therefore weaker than written: treat as optional, owner call.
- Ranks 4-5: to-old-wall is 59% (rank 4) and 93% (rank 5) against a 60% target, so rank 4 is on target and rank 5 is far over (it barely speeds up). Changes the finding: the problem is rank 5 alone, not 4-5. Several rank 3-5 seeds show wall 0 on seed 2 (the run did not reach a wall in the loop), so seed 2 is excluded from the medians by eye.
- System contribution (seed 42): smithing off reaches L60 in 140 fights vs 150 with it on, with higher DPS (2692 vs 2000), so at this early target smithing does not pay; it matters later (see (a)). Research on/off identical (16,600 gold both), as expected before its unlock.
- Risk policy: Balanced is fastest (272 fights, 87% win); Safe 680, Reckless 760.
- Note: the log was hand-transcribed from the Karma console (the shell guard refuses file redirection in lanes). Medians and seed lists are as printed.

**Re-sim 2026-12-14 (w75, after fu-290/291/292; balance report, seeds 1-5; full output in `resim-2026-12.log`).** Run 3 above is the "before".
- Class walls (median, Balanced, rank 0), run 3 -> now: warrior 100 -> 75 (per seed 100/125/75/25/25), rogue 75 -> 75, mage 75 -> 75. Fights to L60: warrior 306 -> 248, rogue 319 -> 319, mage 222 -> 222. So the Warrior +10% below 50 made the warrior faster to L60 (-19%), but its wall did not rise; it fell to the same 75 as the others. The warrior is no longer the odd class: all three are at 75, and the warrior is mid-range on fights to L60 (mage 222 < warrior 248 < rogue 319).
- Outliers: seeds 4 and 5 are slow for the warrior (2,794 and 2,244 fights to L60 against about 200 on seeds 1-3, wall 25 on both). Mage seed 1 (2,328) and rogue seed 4 (779) are slow too, so it is a seed effect, not a class one. The medians hide it.
- Reforge walls by rank, run 3 -> now: rank 0 100 -> 75; rank 1 100 -> 150; rank 2 175 -> 175; rank 3 175 -> 175; rank 4 175 -> 200; rank 5 200 -> 225. To-old-wall (target 60%): rank 1 54% -> 47%, rank 2 67% -> 43%, rank 3 87% -> 81%, rank 4 59% -> 96%, rank 5 93% -> 84%. Ranks 1-2 are now under target (faster than asked), ranks 3-5 are over; rank 4 got worse (96%), which is the reverse of the earlier read that only rank 5 was a problem. Walls climb higher at every rank above 0.
- Did the pick work? The warrior boost removed the "warrior walls first" gap and sped the warrior up, as predicted. It did not touch the reforge ranks 3-5, which stay over 60% (81-96%): that part of owner decision 10 is still open.

---

## Sim runs still to do

All run by the PM in the main session (background job writing to a file, not in a lane). Karma runs one at a time; each is a single Chrome worker.

1. Late-game, current code (smithing at 50 now), 4 variants x seeds 1-10, target 150 (about 7-20 min, may exceed 10 min for stalled seeds):
   `BALANCE_REPORT=1 npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/simulation/late-game*.spec.ts' 2>&1 | grep "\[LATE\]" > late-game-2026-12.log`
2. Late-game to 250 to measure research: copy `late-game.spec.ts` to a scratch spec with `LATE_TARGET = 250` (a code change, so a lane with `src/app/simulation/` ownership), then the same command with `--include` on that file. Variants: both on, no research. Seeds 1-10.
3. Balance report (reforge loop, class parity), seeds 1-5, run alone for about 25 s as in `SIMULATION.md`:
   `BALANCE_REPORT=1 npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/simulation/balance-report.spec.ts' 2>&1 | grep "\[BALANCE\]" > balance-2026-12.log`
4. After the owner picks any lever in (a), (c), (d), (e): re-run 1 and 3 on the changed branch and diff the tables; for the weapon-first smithing policy, a one-line edit in `sim-engine.ts:576-590` in a lane, then run 1 with seeds 1-10.
5. Set tokens: no sim exists; a small spec that counts tokens per fight and rolls to the first complete set over seeds 1-10 (lane, owns `src/app/simulation/`).

**Run 1 2026-12-07 (partial, 16 of 40; log `late-game-2026-12.log`).** 16 results: seeds 1, 2 all 4 variants; seeds 3, 4 "both on" and "no research". Not run: seed 3 "neither" (did not finish, disconnected at about 3.5 min twice), seed 4 "neither", seeds 3 and 4 "no smithing", seeds 5-10 all variants (24 in total). Findings are in the "Sim 2026-12 (partial)" lines under (a), (b), (d). The spec needs a seed/variant hook or a longer timeout.

**Status 2026-12-07 (lane dc-3).** Run 1 partial (16 of 40), run 3 done (see (e), log `balance-2026-12.log`). The remaining 24 of run 1 are fu-109 (w26); runs 2, 4, 5 are board tasks fu-110, fu-109, fu-111 in w26. Run 2 needs a `LATE_TARGET = 250` spec copy in `src/app/simulation/`; run 4 is the weapon-first policy edit at `sim-engine.ts:576-590`, then runs 1 and 3 again; run 5 is the set-token spec. Items 2, 4, 5 are not done.

**Status 2026-12-14 (lane fu-294).** Runs 2 (late-game to 250, under (b)), 3 (balance report, under (e)) and 5 (set tokens, under (c)) re-run on wave/w75 at b56eb91: done, results in the "Re-sim 2026-12-14" paragraphs and `resim-2026-12.log`. Runs 1 (late-game to 150) and 4 (weapon-first policy) are not part of this re-sim.

## Owner decisions

Each is a tuning change and the owner's call. Recommended / alternative.

1. Smithing cost curve (a): recommended leave as is, fix the sim policy to weapon-first; alternative: benefit 0.1/rank for 20 ranks then 0.05.
2. Smithing stop line (a): recommended advise "weapon to about +25, set pieces to about +15, nothing else" in the smithing panel; alternative: no UI change.
3. Research unlock (b): recommended 150 -> 100; alternative: keep 150 and grant about 1,500 credits at unlock.
4. Research curve (b): recommended unchanged; alternative: cap the doubling at level 8 (flat 3,200 after).
5. Set roll cost (c): recommended 15 -> 8; alternative: keep 15 and raise boss tokens from level 100 to 8+8.
6. Set roll targeting (c): recommended pity pick (favour the set with most pieces owned); alternative: a 30-token "choose the set" roll.
7. Completed-set Ancient roll before 300 (c): recommended leave locked (it cannot trigger before 300 anyway, copy fix only); alternative: Ancient per completed set, allowed after 300.
8. 100-150 band (d): recommended no per-rank boost until sim 1 and 3 show the band is slow; alternative: frontier XP/gold x(1 + 0.05 * rank), cap x1.5, which also helps (e).
9. Warrior early wall (e): recommended +10% base damage before the Skills unlock; alternative: `bossHp` 2.8 -> 2.6 (all classes).
10. Ranks 4-5 over 60% (e): recommended the frontier bonus in 8; alternative: leave, since it is within about 15 points of target.
