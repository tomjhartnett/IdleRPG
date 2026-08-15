# Balance Simulation

A headless, deterministic simulation of the game loop. It exists to answer balance
questions in milliseconds instead of by playing for an hour.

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

## What it found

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
