# Balance Simulation

A headless, deterministic simulation of the game loop. It exists to answer balance
questions in milliseconds instead of by playing for an hour.

> **Which table is current (as of 2026-10-18).** The sections after "What it found" are dated history, newest last. The
> **Skill economy retune (2026-10-14)** is the most recent recorded table. A later audit run (2026-10, seeds 1-5, Balanced)
> gave rank 0 to 5 walls of about 50 / 50 / 75 / 75 / 125 / 125. The 2026-10-14 numbers in "Reforge loop and balance levers"
> and "Balance pass 2" (walls 75 to 250) predate the skill retune and are no longer what the code produces. Balance retunes are in
> flight (rogue tuning, risk policy, research curve, prestige XP), so re-run the sim before quoting any number. The unlock ladder
> is Smithing 50, Research 100 (150 until December 2026), Prestige 200 (`feature-unlock.service.ts`): a 60-level run never reaches Smithing or Research, so
> use the late-game run in `tools/sim/README.md` for those. The sim does not model prestige, mastery, awakening or Paragon.

## 2026-12 runs

The December balance study is in `docs/balance/2026-12/` (`BALANCE.md`; logs `late-game-2026-12.log`, `balance-2026-12.log`).
It found that the 0.3 in the 2026-10-14 reforge notes below is stale (the code has 0.6), that smithing cost is linear per rank
(not exponential), and that the Research "no effect" reading came from a target of 150, the level where Research unlocked at the time (it now unlocks at 100, so a run to 150 does buy Research).
Run 1 (late-game, 4 variants x seeds 1-10) was run under the old rules (Research at 150, a set roll at 15 tokens, no Warrior early
damage bonus) and has 16 of 40 results; the weapon-first smithing run (fu-109) is in `sim-weapon-first.md`. The 2026-12-14
re-sim (`resim-2026-12.log`, in BALANCE.md) is under the new rules.
Prestige 200 floor: `docs/balance/2026-12/prestige-200-floor.md`; compared with the sim: `docs/balance/2026-12/prestige-200-compare.md`.

`src/app/simulation/late-game.spec.ts` takes two optional env options, passed through `karma.conf.js` as `--late-seeds` and
`--late-variants`. Unset means all seeds and all variants:

```bash
LATE_SEEDS=3,4 LATE_VARIANTS="both on,neither" BALANCE_REPORT=1 npx ng test --watch=false --browsers=ChromeHeadless \
  --include='src/app/simulation/late-game*.spec.ts' 2>&1 | grep "\[LATE\]"
```

Variant names are `both on`, `no smithing`, `no research` and `neither` (comma separated, exact match).

## Running it

```bash
# Assertions (part of the normal suite)
npx ng test --watch=false

# Readable balance report
npx ng test --watch=false 2>&1 | grep "\[BALANCE\]"
```

Or interactively at `/dev` in the app, which now drives the same engine.

From code:

```ts
import { runSimulation } from './app/simulation/sim-engine';

const result = runSimulation({ targetLevel: 60, seed: 42 });
console.log(result.highestLevel, result.rebirths, result.warnings);
```

## How it works

| File | Purpose |
|---|---|
| `src/app/simulation/sim-engine.ts` | The engine |
| `src/app/simulation/sim-types.ts` | `SimConfig` / `SimResult` |
| `src/app/simulation/sim-engine.spec.ts` | Contract + balance assertions |
| `src/app/simulation/balance-report.spec.ts` | Prints the report, asserts nothing |
| `src/app/utils/combat-math.ts` | Damage math shared with the live game |

**It runs the real game objects.** `Player`, `Monster`, `InventorySet`,
`ItemGeneratorService`, `RelicManagerService`, `PrestigeService` and
`PlayerManagementService` are all instantiated directly and driven through the real
reward pipeline. The simulation is not a second model of the game that can drift
from it.

**Only the scheduler is replaced.** `CombatManagerService` drives fights with chained
`setTimeout` calls, so it cannot run faster than wall-clock and cannot run in CI. The
engine resolves the same attack intervals with an event queue instead. A 60-level run
takes **4-7ms**.

**Damage resolution is shared.** Both the live service and the engine call
`rollAttack()` in `utils/combat-math.ts`. If someone changes the crit formula, both
change together.

**Determinism** comes from `withSeededRandom()`, which swaps the global `Math.random`
for a seeded Mulberry32 stream for the duration of a run and restores it afterwards
(even on throw). The game reads `Math.random` from six places across models and
services; seeding the global makes all of them reproducible without threading an RNG
argument through the codebase. Same seed + same config => byte-identical result.

## Configuration

```ts
{
  targetLevel: 100,        // stop here
  maxFights: 200_000,      // hard stop so a stalled build can't hang
  seed: 1,
  playerClass: 'warrior',
  autoMode: true,          // the "Auto" toggle: rebirth instead of ending on death
  autoEquip: true,
  spendResearch: true,     // buy research greedily
  spendSmithing: true,     // reinforce the least-reinforced equipped item
  sampleEveryFights: 100
}
```

## What it found (after the encounter-loop rework)

Run at target level 60, seeds 1-5, all four risk policies.

### Risk policy is now a real trade-off

| Policy | Loot rate | Win % | Deaths | Tier mix (Weak/Std/Strong/Elite/Nemesis) |
|---|---|---|---|---|
| Safe | 0.1413 | 91.1% | 15 | 53 / 43 / 4 / 0 / 0 |
| Balanced | 0.1460 | 85.8% | 26 | 32 / 44 / 16 / 6 / 2 |
| Aggressive | 0.1628 | 82.3% | 41 | 13 / 40 / 31 / 13 / 2 |
| Reckless | 0.1732 | 78.9% | 44 | 5 / 23 / 39 / 23 / 10 |

Riskier policies trade win rate for loot rate as intended (older run; see the update below).

Loot rate, L60 seeds 1-5, before -> after fu-52 (per-policy `lootMultiplier`: Safe 1.0, Balanced 1.0, Aggressive 1.2,
Reckless 1.2; also applied on the capped tier-pool path after repeated deaths, fu-59). Updated 2026-10-18.

| Policy | Loot rate before | Loot rate after |
|---|---|---|
| Safe | 0.1485 | 0.1485 |
| Balanced | 0.1707 | 0.1707 |
| Aggressive | 0.1490 | 0.1836 |
| Reckless | 0.1601 | 0.1948 |

Reckless now leads again for a strong auto-equipped build (the multiplier pays for the extra deaths); Safe is lowest.
The table above this one is the older pre-fu-52 run, kept for the win/death/tier-mix columns. For a weaker build the
expected-value maths can reverse the ordering (see the `expectedLootRate` tests). **Tuning lead:** if Reckless should
not be best for a strong build, lower the Aggressive/Reckless `lootMultiplier` or raise the recovery cost.

### Combat has a failure state again

Win rate is now **78-95%** depending on policy, down from a flat 100%. Defensive stats
and EHP now matter, and losses happen because the generator rolled a genuinely dangerous
combination rather than because of arbitrary scaling.

### The level curve is monotonic

Before, the level sawtoothed (21 -> 8 -> 4 in ~75 fights) because rebirth fired after
every kill. Now:

```
fight    25   50   75  100  125  150
level    10   20   29   37   45   54
```

Rebirths during a healthy run: **0**. A stalled build (auto-equip disabled) still
reforges 13 times, which is the mechanism working as intended.

### What the simulation caught during development

Both of these were introduced during the rework and found by the sim, not by play:

- **Rebirth firing on ~80% of fights** (15,787 rebirths in 19,528 fights) after the
  Mythic gate was removed from `canUpgradeWeapon`.
- **DPS reported as Infinity**: `attackSpeed` is `_attackSpeed / powerMultiplier` rounded
  to 2dp, so a high reforge rank rounded it to `0.00` and DPS divided by zero.

## Earlier findings (pre-rework, history)

Run at target level 60, seeds 1-5 and 42.

### 1. Combat has no failure state — win rate is ~100%

| seed | peak | fights | win rate | rebirths | gold | dps |
|---|---|---|---|---|---|---|
| 1 | 60 | 282 | 100.0% | 8 | 7282 | 808 |
| 2 | 60 | 206 | 100.0% | 8 | 6706 | 578 |
| 3 | 60 | 461 | 100.0% | 11 | 7461 | 1859 |
| 4 | 60 | 304 | 100.0% | 9 | 304 | 825 |
| 5 | 60 | 307 | 99.7% | 10 | 7306 | 809 |

With auto-equip on, the player essentially never loses a fight. Monsters scale with
player level but the scaling never catches up. Combat is a timer, not a threat — which
also means HP, armour, dodge and damage reduction are close to decorative.

### 2. The game is unplayable without its two automation toggles

Same seed (42), one system disabled at a time:

| variant | peak | fights | win rate | dps |
|---|---|---|---|---|
| everything on | 61 | 331 | 100.0% | 725 |
| no research | 61 | 406 | 100.0% | 1041 |
| no smithing | 63 | 332 | 100.0% | 567 |
| **no auto-equip** | **31** | **40000** | **0.1%** | **32** |
| **no auto mode** | **9** | **11** | 90.9% | 18 |

- Without **auto-equip**, the win rate collapses to 0.1% and the run stalls at level 31
  after 40,000 fights. A player who equips manually cannot progress.
- Without **auto mode**, the run ends at level 9 after 11 fights — the first death is
  terminal.

Both toggles read as optional conveniences in the UI. They are load-bearing.

### 3. Rebirth thrash, quantified

Reaching level 60 takes **8-11 rebirths**, and level goes *backwards* constantly.
Early economy curve (seed 7, sampled every 25 fights):

```
fight   time(s)  level  gold   dps   rebirths
25      81       5      25     91    4
50      176      21     50     105   4
75      263      8      75     181   5     <- level 21 -> 8
100     312      4      100    245   6     <- level 8  -> 4
125     346      15     125    271   6
150     376      12     150    314   7
175     419      20     175    434   7
200     465      27     200    455   7
225     524      36     225    508   7
250     598      48     250    566   7
```

The cause is in `CombatManagerService`: in auto mode `upgradeWeapon()` is called after
**every kill** where `canUpgradeWeapon` holds — not only on death, as the name and the
"Upgrade Weapon?" button both suggest. Since `canUpgradeWeapon` is
`rarity != 'Mythic' && weapon.level <= player.level * 2`, the effective level is pinned
near `weaponLevel / 2` until the weapon reaches Mythic.

This is the engine's most frequent warning (4 of 7 seeds).

### 4. Research and smithing spending do not clearly pay for themselves

Disabling research produced *higher* final DPS (1041 vs 725), and disabling smithing
produced a *higher* peak level (63 vs 61). Single-seed comparisons with high variance,
so this is a lead rather than a conclusion — but both sinks are currently plausible to
skip, which is worth a closer look.

### 5. Gold rewards are extremely lumpy

Seed 4 finished with 304 gold; the other four seeds finished with ~7,000. The
difference is milestone-boss gold, which arrives in large lumps against a flat 1
gold/kill baseline. Two players with identical playtime can have a 20x gold gap.

## Extending it

Add a metric to `SimResult` in `sim-types.ts`, populate it in `buildResult()`, and
assert on it in `sim-engine.spec.ts`. Heuristics that should flag a problem without
failing the build belong in `detectBalanceWarnings()`.

The balance assertions in `sim-engine.spec.ts` are deliberately written to hold for
*any* sane build (progress happens, the economy is reachable, fights terminate) rather
than pinning today's exact numbers, so they catch regressions without needing to be
re-tuned on every balance tweak.

## Reforge loop and balance levers (W3-A balance pass, 2026-10-14; history, superseded)

Run the sim specs alone (about 25 s): `npx ng test --watch=false --include='src/app/simulation/**/*.spec.ts' 2>&1 | grep "\[BALANCE\]"`.
The REFORGE LOOP section uses `reforgeLoop(seeds, ranks)` (sim-engine.ts): one run per seed that reforges after
250 fights without a level, capped at `maxRebirths`. Results carry `runFights`, `runLevelFights`, `rebirthWeapons`,
`fightsAtLevel`/`winsAtLevel`.

```
rank   wall   per seed (seeds 1-5)          fights-to-wall  to-old-wall
0      75     75 / 100 / 75 / 75 / 75       346             -
1      100    100 / 100 / 100 / 150 / 175   205             37%
2      125    125 / 100 / 125 / 175 / 200   340             72%
3      150    125 / 150 / 150 / 200 / 200   325             86%
4      175    125 / 175 / 175 / 225 / 225   366             77%
5      175    175 / 175 / 175 / 225 / 250   320             74%
```

Levers (all shared with the live game):
- `MONSTER_TUNING` (models/entity.model.ts): `curveScale` 50 (regular monsters x exp(level/50)); `bossHp`/`bossDamage` 2
  and `bossCurveScale` 75 (bosses x2 at 25, growing exp((L-25)/75)): bosses are the wall; `earlyLevels` 30 (monsters
  below 30 are up to 50% weaker, so a fresh start wins).
- `REFORGE_TUNING.statPercentPerTier` 0.3 at the time of this pass (entity.model.ts): each main-hand tier (Common 0 .. Mythic 5,
  +1 per reforge rank) compounded +30% on primary stats and armor. **The code now has 0.6** (+60% per tier, since Balance
  pass 2 below; `docs/balance/2026-12/BALANCE.md` "Constants used"), so the tables in this section are stale. This is what pushes each wall later.
- `victoryXp` (engine/rewards.ts): XP x up to 3 by the gap between weapon and monster level, both ways, so a reforged
  weapon above the monster's level speeds the climb back to the old wall.
- `lootLevel`: loot never outlevels the player (a higher weapon blocked the next reforge); Weak tier still drops lower.
- Not changed: XP curve, `baseGold`, ability TUNING, encounter tiers.

## Balance pass 2 (W4-A balance2, 2026-10-14; history, superseded by the skill retune below)

- Determinism: the sim resets `ItemFilterService` weights and settings after construction (the constructor reads
  `localStorage`, which earlier specs left skewed; that made seeded results depend on suite order).
- Reforge: `PlayerManagementService.upgradeWeapon` rolls the reforged weapon at `max(weapon level, player level)`.
- Economy is shared code in `engine/economy.ts` (smithing panel, research purchase, sim):
  `reinforceCost = ceil(itemLevel x 20 x (n+1) x prestige smithCostMultiplier)`, `researchCost = 25 x 2^level`.
- Levers changed: `bossHp` 2.5, `bossDamage` 2.3, `statPercentPerTier` 0.6, `XP_GAP_TUNING` (rewards.ts) catch-up cap
  3 / blast cap 8 (a weapon far above the monster gets up to 8x XP); ability TUNING: backstab 0.75, poison 1.1,
  fireball 1.5, rogueCrit 5 (matches the class text), rogueDodge 4, mageManaPct 0.25.

```
rank   wall   per seed (seeds 1-5)          fights-to-wall  to-old-wall
0      75     75 / 125 / 75 / 100 / 25      228             -
1      125    75 / 150 / 125 / 125 / 125    502             56%
2      175    125 / 175 / 175 / 150 / 200   417             46%
3      200    150 / 200 / 200 / 200 / 225   441             58%
4      225    200 / 225 / 225 / 200 / 250   522             68%
5      250    225 / 250 / 250 / 250 / 275   442             62%

class    wall   fights-to-60 median (per seed)
warrior  75     331 (458 / 331 / 168 / 106 / 908)
rogue    75     225 (120 / 190 / 225 / 732 / 363)
mage     100    138 (145 / 109 / 159 / 95 / 138)

first reinforce at level (seeds 1-5): 8 / 8 / 7 / 6 / 9      first research: 17 / 14 / 15 / 19 / 21
```

Class fights are dominated by boss-attempt luck (one seed's warrior: 106 to 908 fights to 60), so a 5-seed median
spread swings 1.1x to 3x as other levers move. The fights-to-45 parity spec stays `xit` until it uses a measure
that is free of boss luck.

## Skill economy retune (B3 skill-balance, 2026-10-14; latest recorded table)

After a6214b2 (skill points only above the lifetime peak level, rank r costs r points) skills sit at low ranks, so
Fireball's rank-1 value carried less of the mage, and the warrior's first wall moved to 150. Levers changed:
`bossHp` 2.5 -> 2.8, `bossDamage` 2.3 -> 2.6 (entity.model.ts), Fireball base 1.5 -> 2.2 (per rank still +0.12).

```
                 before (a6214b2)                       after
rank   wall   per seed (1-5)              wall   per seed (1-5)              to-old-wall
0      150    200 / 125 / 75 / 150 / 150   100    50 / 125 / 50 / 200 / 100   -
1      175    225 / 175 / 100 / 175 / 175  150    75 / 175 / 75 / 225 / 150   67%
2      200    275 / 200 / 150 / 200 / 225  175    100 / 200 / 100 / 275 / 175 83%
3      225    300 / 225 / 175 / 225 / 225  200    125 / 200 / 200 / 300 / 200 73%

class    wall before -> after   fights-to-24 after   fights-to-60 after (median)
warrior  150 -> 100             43                   327
rogue    125 -> 100             47                   214
mage     50  -> 100             50                   213
```

Per-seed walls still range 25-200 on boss-attempt luck. On seeds 6-10 (not in the specs) the class walls are
75 / 125 / 150 (ratio 2.0; the old values gave 3.5), so the class-wall bound holds on the spec seeds, not on every seed.
