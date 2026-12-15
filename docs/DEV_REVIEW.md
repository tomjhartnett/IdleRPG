# IdleRPG: Developer Review

> **Refreshed 2026-12-07** from `docs/audit/2026-12/VERIFY.md` and `BROWSER.md`, `docs/balance/2026-12/BALANCE.md` and
> `docs/perf/ONPUSH-PLAN.md`, plus the w25 work. Rows with no new evidence keep their October status.
>
> **Status (2026-10-14): most findings below were resolved in the overhaul** (branch `claude/overhaul`; plan in
> `docs/overhaul/PLAN.md`, evidence in `docs/overhaul/handoffs/`). The text below the table is the original
> review, kept as history; it describes the pre-overhaul game.

| Finding | Resolution | Evidence |
|---|---|---|
| 1.1 Rebirth fires after every kill | Fixed. Reforge is a deliberate action behind a boss-gate loop | audit core (1.1 fixed, 7a46df5); engine handoff |
| 1.2 Class selection does nothing | Fixed. Stats, passives, 17 auto-cast skills, saved | classes handoff (D7) |
| 1.3 No failure state | Fixed by design. Death pays nothing, 3 s recovery, tiers and risk policy | engine handoff (D3) |
| 1.4 Auto / Auto-equip mandatory | Changed by design. Auto toggle removed (always continues), auto-equip default on and optional; Fast Mode removed from header | engine, header handoffs |
| 2.1 Boss cadence 25 vs 50 | Fixed. Bosses every 25; set pieces still on 50-level clears | engine handoff (D5) |
| 2.2 Research cap / dead model | Fixed. Cap 10 enforced, dead model deleted | progression handoff (D11) |
| 2.3 Prestige is a shell | Fixed. 45 options with typed effects, respec refunds 75% | progression handoff (D8) |
| 2.4 Duplicate unlock systems | Fixed. One `FeatureUnlockService` | progression handoff (D12) |
| 2.5 `require()` in modules | Fixed | progression handoff |
| 3.1 Gold curve | Changed: gold per kill is `round((2 + 1.5*L) * rarity * tierLoot)`, then relic, research, set and prestige multipliers. The owner has since picked decisions 3, 5, 6 and 9 from the BALANCE.md list (Research at 100, roll cost 8, pity pick, Warrior early damage; all in code, see 3.3, 3.4 and `feature-unlock.service.ts`, `set-vault.model.ts`, `abilities.ts`). The late-game sim run 1 still has 16 of 40 results under the old rules; fu-109 ran the weapon-first policy instead (`sim-weapon-first.md`) | progression, engine handoffs; BALANCE.md "Constants used", "Owner decisions" |
| 3.2 Smithing cost curve | Analysed, owner decision pending. The curve is linear per rank (`20 * itemLevel * (r+1)`), so cumulative cost is quadratic, not exponential, and a rank costs the same number of kills at any item level. BALANCE.md recommends no change to the curve and a weapon-first sim policy. x10 / Max and the prestige discount were added earlier | BALANCE.md (a), "Constants used" |
| 3.3 Research / smithing payoff | Measured, mostly settled. "Research has no effect" was an artefact: Research unlocked at 150, the late-game target. Under those old rules (Research at 150), 16 of 40 sim results gave research +1.8% to 6.3% final DPS at its unlock; smithing decides whether a seed reaches 150 (seed 1: 2,584 fights with it, 101,093 without; the weapon-first run, fu-109, confirms smithing pays by a large margin). The target-250 run (fu-110, `research-250.md`) found research mildly helps (about 8% fewer fights at the median, about 30% more gold). Research now unlocks at 100, and the 2026-12-14 re-sim (BALANCE.md) measures that | BALANCE.md (b), "Re-sim 2026-12-14"; `research-250.md`; `sim-weapon-first.md`; `feature-unlock.service.ts` UNLOCK_LEVELS |
| 3.4 Set tokens out of reach | Addressed in code, reach still to judge. Found by calculation when a roll cost 15 tokens: by level 150 about 3 rolls against 42 set pieces, a first complete set a median 29 rolls. Since then a roll costs 8 (`SET_ROLL_COST`) and picks from the set with most pieces owned (owner decisions 5 and 6; fu-290), and the pre-300 Ancient roll stays moot (decision 7, copy only). The token sim spec exists (fu-111, `set-tokens.md`; re-run 2026-12-14 in BALANCE.md) | BALANCE.md (c), "Re-sim 2026-12-14"; `set-vault.model.ts:268`; `set-tokens.md` |
| 4.1 Loot prompt details | Fixed. Name, rarity, ilvl, stat deltas | ui-hygiene handoff |
| 4.2 Research / Bestiary introduction | Fixed in code (w25 dc-2): tutorials for Research Bank, a Bestiary page step and Relic Awakening. Seen working at 1920 wide; the 1366 rerun was not run (browser launch refused), so placement at 1366 is unconfirmed. The Bestiary tutorial also fired at 29.9 s on a fresh save | bestiary handoff; docs/handoffs/w25-ui-walk.md; BROWSER.md item 4 |
| 4.3 Filter weight panel | Fixed. Presets, weights under Advanced | ui-hygiene handoff |
| 4.4 Smaller items | Mostly fixed (slot labels, bulk smithing, dark menu, Dev Tools hidden in production, Fast Mode gone, Bestiary header). Combat log legend and the 0 s attack-speed display not confirmed | ui-hygiene, persistence, header handoffs |
| 5 Code health | Mostly fixed: single combat loop; dead code and unused services deleted and re-verified gone. Residue, re-counted 2026-12-15 on the code: `: any` / `as any` / `<any` in save typing 0 hits in save-load.service.ts and game-save.service.ts (was 15 and 4), two `@deprecated` shims left (both in combat-manager.service.ts; was five), combat-manager.service.ts 737 and player-management.service.ts 833 lines (was 750 and 832). The silent-catch audit is done (fu-242, `docs/audit/2026-12/CATCH.md`: 33 sites, 7 hid errors) and its fixes have landed (fu-247 to fu-250) | engine, persistence handoffs; VERIFY.md rows 79, 89, 92, 94, 96; CATCH.md |

### December 2026 rows (round-2 audit, w25)

| Area | Status | Source |
|---|---|---|
| 62 round-2 audit rows re-checked in code | 35 fixed, 16 open (all P3: save `any`, tier copy, test config, hard-coded colours, god services), 11 need a browser or run | VERIFY.md |
| Browser walk, 10 items | Fixed: #3 coverage run (396 s, no disconnect), #107 floating text never covers the monster name, #141 rarity readable without colour. Partly: #39 main thread (1x 12.3%, 5x 42.9% busy), #51, #52, #53 (overlays collide), #84, #124. Open: #41 (skill bar not tested with 3+ skills), #109 (no nav flash on unlock; the toast shows) | BROWSER.md |
| Coverage floor | Set at statements 83, branches 72, functions 80, lines 85 (measured 85.12 / 74.35 / 82.72 / 87.49) | karma.conf.js; BROWSER.md item 1 |
| Change detection | OnPush pilot done on floating-text, achievement-toast, feature-unlock-notification; the rest is planned in 5 batches and the lint rule is still off | docs/perf/ONPUSH-PLAN.md |

Also fixed beyond the review: offline progress, save backups and import/export, bounties and achievements, zones
and art.

---


Consolidated findings for team review: everything surfaced from a full manual playthrough
(level 1 → 143), a headless balance simulation, and a read of the surrounding code.

**Date:** 2026-08-15 · **Branch:** `master`

Companion docs: [GAME_OVERVIEW.md](./GAME_OVERVIEW.md) (how the game works) ·
[SIMULATION.md](./SIMULATION.md) (the balance harness and its full output)

> Supersedes `docs/archive/PLAYTEST_SUGGESTIONS.md`, which was the raw session log. Everything from it
> is carried forward here.

**Severity:** 🔴 blocks or breaks a system · 🟠 materially hurts the player experience ·
🟡 polish, consistency, or tech debt

---

## Contents

1. [Design questions worth a team decision](#1-design-questions-worth-a-team-decision)
2. [Correctness and consistency](#2-correctness-and-consistency)
3. [Balance](#3-balance)
4. [UX and UI](#4-ux-and-ui)
5. [Code health](#5-code-health)
6. [Already fixed this session](#6-already-fixed-this-session)
7. [Suggested priorities](#7-suggested-priorities)

---

## 1. Design questions worth a team decision

These are not bugs to be quietly patched — they change what the game *is*, so they want a
call from whoever owns the design.

### 1.1 🔴 Rebirth fires after every kill, not on death

`upgradeWeapon()` is invoked on multiple post-kill paths in `combat-manager.service.ts`
whenever `canUpgradeWeapon && is_testing_mode` holds — not only from the death branch.

```ts
get canUpgradeWeapon(): boolean {
  const weapon = this.player.inventorySet.slots.get('Main Hand');
  return !!weapon && weapon.rarity != 'Mythic' && weapon.level <= this.player.level * 2;
}
```

Because the condition re-arms as soon as the player levels past `weaponLevel / 2`, the
player's level is effectively **pinned near half their weapon level** until the weapon
reaches Mythic. Simulation output (seed 7, sampled every 25 fights):

```
fight    25   50   75  100  125  150  175  200  225  250
level     5   21    8    4   15   12   20   27   36   48
```

Reaching level 60 took **8–11 rebirths** across every seed tested.

Compounding it: the button that triggers this is labelled **"Upgrade Weapon?"**, which
gives no indication that it deletes your character and restarts at level 1. During the
playthrough this read unambiguously as data loss.

**Decision needed:** is rebirth a death penalty, a deliberate weapon-ramp mechanic, or
both? Options:
- Make it death-only, so the level curve moves monotonically
- Keep the ramp but gate it (e.g. only when the weapon is *significantly* behind)
- Keep it as-is and explain it properly, renaming the button to say what it does

Whatever the choice, the player needs a one-time "you have been reborn" panel: what was
lost, what was kept, what the weapon became, and why it is progress.

### 1.2 🔴 Class selection currently does nothing

`AppComponent.loadNewGame()`:

```ts
this.playerClass.selectClass(classId, 1);
const passives = this.playerClass.getPassiveModifiers();
// TODO: Apply passives to player
console.log('Selected class:', classId, 'Passives:', passives);
```

The passives are computed and thrown away. Worse, the **base stat spreads are never
applied either** — `Player`'s constructor takes only `(inventorySet, level)`, and its
stats derive from `level × 5 + gear`. There is no path from `PlayerClass` into `Player`.

So the class screen presents three meaningfully different stat spreads and three passive
sets, and picking any of them produces an identical character. This is the first decision
a new player makes and it is currently cosmetic.

### 1.3 🟠 Combat has no failure state

Across every simulation seed from level 1 to 60, the win rate was **99.7–100%**. Monsters
scale with player level but the scaling never catches up to geared player output.

The consequence is that the entire defensive half of the stat sheet — armour, dodge,
damage reduction, EHP, max HP — is close to decorative. Guardian's Bulwark, Juggernaut,
Defensive Training and Shard of Shielding all invest in a resource that is never scarce.

Worth deciding whether fights are *meant* to be a threat, or whether the game is
explicitly a progress-bar-watcher and the defensive stats should be re-pointed at
something that matters (e.g. clear speed).

### 1.4 🟠 The "Auto" and "Auto-equip" toggles are mandatory, not optional

Same seed, one system disabled at a time:

| Variant | Peak level | Fights | Win rate | Final DPS |
|---|---|---|---|---|
| Everything on | 61 | 331 | 100.0% | 725 |
| No research | 61 | 406 | 100.0% | 1041 |
| No smithing | 63 | 332 | 100.0% | 567 |
| **No auto-equip** | **31** | **40,000** | **0.1%** | **32** |
| **No auto mode** | **9** | **11** | 90.9% | 18 |

Without auto-equip the player cannot keep pace with monster scaling and stalls at level 31
with a 0.1% win rate. Without auto mode the first death ends the run at level 9.

Both are presented in the header as unlabelled convenience checkboxes. A player who turns
either off has effectively broken their game with no warning.

---

## 2. Correctness and consistency

### 2.1 🟠 Boss cadence: code says every 50 levels, UI says every 25

```ts
export function isMilestoneBossLevel(level: number): boolean {
  return level > 0 && level % 50 === 0;
}
```

But `set-conversion.component.html` tells the player *"Earned from defeating milestone
bosses (every 25 levels)"*, `"Every 25 levels (25, 50, 75, etc.), you fight a boss that
drops a set item"*, and the doc comment above `getMilestoneBoss` says *"dynamically creates
for every 25 levels"*.

This was observable in play: at level 25 no boss appeared and no set item dropped, yet the
UI had promised both. It also means set tokens and set pieces arrive at **half** the
advertised rate.

`isRegularBossLevel` and `isBossLevel` are both aliases of `isMilestoneBossLevel`, so there
is currently no distinction between regular and milestone bosses despite three named
functions implying one.

### 2.2 🟠 Research level cap is advertised but not enforced, and a fuller implementation is dead

The Research Bank UI states *"All upgrades cap at level 10"*. The live purchase path does
not check:

```ts
purchaseResearchUpgrade(upgradeKey: string): boolean {
  const cost = this.getResearchUpgradeCost(upgradeKey);
  if (this.researchCredits < cost) return false;
  this.researchCredits -= cost;
  this.researchUpgrades[upgradeKey] = (this.researchUpgrades[upgradeKey] || 0) + 1;
  ...
}
```

Nothing stops level 11+. In practice `5 × 2^level` makes this self-limiting, but the stated
rule is not a rule.

Separately, `src/app/models/research-bank.model.ts` contains a much fuller system — five
upgrades with `maxLevel`, a `SPEND_COOLDOWN_MS`, a `DAILY_SPEND_LIMIT`, and proper cap
checks. **It is imported nowhere in production code** (only by its own spec). Either wire
it up or delete it; right now it is tested, maintained, and unreachable.

### 2.3 🟠 Prestige is a UI shell

The page spends XP and applies a stat effect, but:

- It never displays **what a tier grants** — before or after purchase. Unlocking Blademaster
  Tier 1 moved Strength 796→831 and DPS 1080→1100 with no on-screen explanation. Relics do
  this well and are the model to copy.
- The copy promises *"choose one per tier to specialize your build"*. No choice is ever offered.
- There is **no prestige reset action at all**, though that is the headline mechanic the
  name implies.

The tutorial has been rewritten to describe only what exists, so nothing is now *misleading* —
but the feature is visibly unfinished.

### 2.4 🟡 Two parallel feature-unlock systems

- `PlayerManagementService.checkUnlocks()` — covers smithing/relics/prestige only, drives
  the header icons, works.
- `FeatureUnlockService` — covers all six features with names, descriptions, icons and
  notification toasts. Better designed. Was completely dead until this session (see §6).

Now that the second one works, they should be collapsed into one source of truth. Right now
a feature can be "unlocked" in one and not the other.

### 2.5 🟡 `require()` calls inside ES modules

Six CommonJS `require()` calls sit in TypeScript ES-module files:

```
services/combat-manager.service.ts        ×4  (set-vault.model)
services/player-management.service.ts     ×1  (item-set.model)
components/loadout-manager/…component.ts  ×1  (item-set.model)
```

Webpack tolerates these, but they defeat tree-shaking and type-checking at the call site,
and will break under strict ESM or a Vite/esbuild migration. They look like circular-import
workarounds; if so, the dependency should be inverted instead (as was done for the
tutorial/combat cycle in §6).

---

## 3. Balance

> **Status (2026-10-18).** 3.1 to 3.4 describe the pre-overhaul game. Gold now scales with monster level (`baseGold`), smithing
> cost is linear in reinforcement level (`ceil(itemLevel x 20 x (n+1) x prestige multiplier)`, `engine/economy.ts`), reinforcement
> carries over on auto-equip replacement, and Smithing unlocks at level 50 (Research 100 since December 2026, 150 before; Prestige 200; `feature-unlock.service.ts`).
> Whether smithing and research pay for themselves (3.3) has since been measured: see the 3.3 row in the table above.
> The unlock ladder and costs are under review, so check the code before quoting numbers.

Measured via the simulation harness — see [SIMULATION.md](./SIMULATION.md) for full tables
and how to reproduce.

### 3.1 🟠 Gold is starved early and meaningless later

Flat **1 gold per kill** (`registerMonsterKill`), plus lumpy boss awards.

- (Historical: at the time Smithing unlocked at level 5; it now unlocks at 50.) At that point the player had **9 gold**; the cheapest
  reinforcement was far out of reach. The feature is introduced ~20 levels before it is usable.
- By level 25 after ~9 real-time minutes: **85 gold**.
- Under Fast Mode: **286 → 24,534 gold in 30 seconds**.

Because income is purely kill-rate-gated, the same system is unusable early and trivial
later. Scaling gold with monster level would flatten this.

**Variance is also extreme:** across five seeds, four finished with ~7,000 gold and one
with 304 — the difference being whether a milestone boss was reached. Two players with
identical playtime can differ 20×.

### 3.2 🟡 Smithing: linear benefit, exponential cost

*Update: the cost curve is now linear in reinforcement level, not exponential; carry-over on replacement is implemented.*

Reinforcement adds a flat +10% of base stats per level while cost doubles: 156g → 312g →
624g… Measured gains stayed constant (+22 Sta / +23 Str / +55 Armor per level) as cost
doubled. Practical ceiling is around +8.

Either flatten the cost curve or make the gains compound.

**Open question worth verifying:** with auto-equip on, gear is replaced constantly. Does an
item's reinforcement survive replacement? If not, all smithing spend on anything but a
terminal-tier item is wasted, and the UI should say so.

### 3.3 🟡 Research and smithing may not pay for themselves

Disabling research produced *higher* final DPS (1041 vs 725); disabling smithing produced a
*higher* peak level (63 vs 61). These are single-seed comparisons with high variance, so
this is a lead rather than a conclusion — but both gold/credit sinks are currently
plausible to skip entirely, which is worth a proper multi-seed sweep.

**Late-game run (B35 / PLAY-10).** To answer 3.1-3.3 past level 60, run `tools/sim/README.md`'s command
(`late-game.spec.ts`: target 150, seeds 1-10, variants both on / no smithing / no research / neither). Read the `[LATE]`
table: `reached` is seeds that hit the target, `peak`/`fights`/`dps` are medians per variant. Smithing pays if "both on"
or "no research" beats "no smithing"/"neither" on peak or fights-to-target; research likewise against "no research".
`1st-reinf`/`1st-research` showing `-` means the system was never reached. The sim still does not model prestige,
mastery, awakening or Paragon.

### 3.4 🟡 Set tokens are far out of reach

*(Dated finding: a roll cost 15 tokens when this was written; it now costs 8, with a pity pick. See the 3.4 row above.)*
Each missing piece costs **15 tokens**. Tokens come from milestone bosses — which, per §2.1,
appear every 50 levels rather than the advertised 25. With 7 sets × 6 pieces, buying a
meaningful number of pieces is a very long horizon.

---

## 4. UX and UI

### 4.1 🟠 The loot prompt shows an icon and nothing else

"NEW ITEM" plus a sprite, with Equip / Discard for skill point. The item's **name, rarity,
item level, stats and any comparison to the equipped item are hover-only** — and the hover
tooltip then covers the Equip button you are trying to press.

The tutorial refers to this element as `.comparison-container`, but nothing is compared.

**Suggested:** inline name + rarity colour + a stat delta versus equipped (`+12 Str, −3 Sta`),
and reposition the tooltip clear of the actions. Also explain what "Discard for skill point"
actually buys.

### 4.2 🟠 Research Bank and Bestiary have no real introduction

Both are meaningful permanent-progression systems. Neither has a tutorial. Their only
announcement is a 5-second toast — which was itself dead until this session.

I found the Research Bank at level 25 by clicking unlabelled icons, sitting on **85 unspent
credits**. Add a badge on the header icon whenever credits are spendable.

### 4.3 🟡 The item-filter weight panel is a debug panel on the main screen

Nine raw numeric inputs — `Weight for Strength: 500`, `Weight for MinDmg: 999`,
`Weight for AttSpd: 50` — sit permanently below the combat view. Collapse behind an
"Advanced" toggle with plain-language presets (DPS / Tank / Balanced).

### 4.4 🟡 Smaller items

- **No bulk smithing.** At 32k gold and 156g per level, meaningful investment is hundreds of
  clicks. Add ×10 / Max.
- **Empty equipment and smithing slots are unlabelled** — 14 identical dark squares with no
  indication of which slot is which.
- **The combat log is unlabelled** — bare `→ 118` / `← 18` with no legend for who hit whom.
- **`0 s Attack Speed`** on Keystone of Swiftness (+0.001s/level) displays a bonus that reads
  as zero at low levels.
- **Menu is light-themed, the game is dark-themed** — jarring on entry. The **Dev Tools**
  button is also exposed on the production main menu.
- **"Upgrade Weapon?" / "Undo Last Equip?"** share one slot in the stats panel with no
  explanation of either (see also §1.1).
- **Fast Mode silently does nothing unless Auto is on.** `defaultTick` is
  `is_testing_mode && !is_slow_test_mode ? 1 : 1000`, so toggling Fast Mode alone has no
  effect and no feedback. Either gate the control on Auto or make it independent.
- **The Bestiary header prints a meaningless number.** The template reads
  `Bestiary (unlocks at level {{bestiaryLevel}})`, but the getter returns the player's total
  bestiary **kill count**, not an unlock level:

  ```ts
  get bestiaryLevel(): number {
    return this.playerManagementService.bestiaryKillCount;
  }
  ```

  In play this rendered *"Bestiary (unlocks at level 18)"* on a level-25 character with 18
  recorded kills — a number that climbs as you play. The real unlock level is 15
  (`FeatureUnlockService`), and the icon is visible from level 1 regardless.

---

## 5. Code health

- **Silent `catch` blocks.** The two dead DI lookups in §6 failed invisibly because their
  `catch` returned `null` without logging. Two entire features were dead for an unknown
  length of time with no signal. Worth an audit of bare catches generally.
- **Timer ownership.** Several services started `setInterval`/`setTimeout` with no teardown
  (fixed in §6). `CombatManagerService` still starts an unbounded attack chain from its
  constructor, before any game is loaded — worth reconsidering.
- **Duplicated systems.** §2.2 (research) and §2.4 (unlocks) are the same pattern: a newer,
  better implementation sitting unused beside an older wired-up one.
- **`ClassTestResult.skillPoints` / `relicLevels`** are now populated with placeholder values
  in the dev harness; wire them to the simulation or drop them from the interface.

---

## 6. Already fixed this session

All verified against a green suite (**1190 tests**) and a passing build.

| # | Issue | Fix |
|---|---|---|
| 1 | **Two features dead from string DI tokens.** `injector.get('FeatureUnlockService')` and `injector.get('CombatManagerService')` throw and are swallowed, so feature-unlock notifications and tutorial fast-mode pausing never ran. `localStorage.featureUnlocks` was still `null` at level 143. | `FeatureUnlockService` injected normally. The tutorial/combat cycle was **inverted** rather than patched with `forwardRef` — `CombatManagerService` now subscribes to `getCurrentTutorial()` and owns its own pausing, so the dependency runs one way. |
| 2 | **11 of 19 tutorial highlight targets did not resolve.** Header selectors used `title=` but the buttons only have `aria-label=`; `.set-info`, `.set-grid` and all three `.prestige-*` classes never existed. The set and prestige tutorials had *zero* working highlights. | Retargeted to real elements that already existed (`.summary-section`, `.set-bonuses`, `.pieces-grid`, `.prestige-xp-display`, `.path-selection`, `.intro`) rather than adding markup. |
| 3 | **False reward announcement.** `triggerLevel` short-circuited `triggerFlag`, so level 25 announced *"You earned a SET ITEM!"* while the Sets page showed 0/7 collected. | Both conditions must now hold when both are declared. |
| 4 | **Item tutorial permanently disabled auto-filtering.** `wasFiltering` was captured and never restored, so every subsequent kill blocked on a manual click — the idle loop, gone. | Filtering is still suppressed *during* the tutorial (intended), then restored when that specific tutorial ends, with a fallback if it never runs. |
| 5 | **Tutorial and unlock state were global, not per-slot.** A second character started with every tutorial complete; starting a new game wiped other slots' state. | Both now travel in the per-slot save payload. |
| 6 | **`settings.fastMode` persisted the inverse of its name.** | Corrected at the boundary. ⚠️ Existing saves flip once on next load. |
| 7 | **`upgradeWeapon()` would downgrade a Mythic weapon five tiers** by falling through to the `"Uncommon"` default. Guarded only by its caller. | Early return makes the function safe on its own. |
| 8 | **Tutorial titles unreadable** — `var(--primary)` mid-blue on the dark tooltip. | Switched to a light foreground token. |
| 9 | **Tutorial copy contradicted the screen** — "Click the hammer icon" shown *after* navigating there; prestige described a reset that does not exist; 4 paths named but 5 exist. | Rewritten to describe what is actually implemented. |
| 10 | **Uncleaned timers** in `AppComponent` (autosave interval), `GameSaveService.startAutoSave`, and `FeatureUnlockService` notification timeouts — production leaks, not just test ones. | All now cleared on destroy. |

Tutorial pacing was also reduced (Combat Basics 4→2 steps, Items 3→2) with a 5-second gap
between queued tutorials, and a **Skip All** control added (button + Shift+Esc).

> **Explicitly not changed:** tutorials pausing combat and navigating to a sub-screen. This
> is intended design — the tutorials fire once and the features need interacting with.

### Test suite and tooling

- **Baseline:** 1162 tests passing, but Karma hung 30s and reported `DISCONNECTED` — a green
  suite that still failed CI. Cause: `CombatManagerService` starts an endless `setTimeout`
  chain in its constructor, leaked by every spec that injected it (often transitively).
- **Now:** **1190 tests, green, stable across repeated runs, ~11s.** Fixed via `ngOnDestroy`
  on the offending services plus the timer fixes above.
- **Determinism:** `Math.random` is seeded per-spec from a hash of the test name, which
  removed a genuinely flaky pre-existing test (`should generate items with variable quality`
  — 20 unseeded draws asserting variety).
- **Simulation harness rewritten.** The old one drove the live singleton in wall-clock time,
  ignored its own `rngSeed`, hardcoded `averageDPS: 0`, and made all three "classes"
  identical. The replacement is headless, seeded, runs the real game objects, and completes
  a 60-level run in **4–7ms**. Damage math is now shared with the live game via
  `utils/combat-math.ts` so the two cannot drift.

---

## 7. Suggested priorities

**Decide first** (these gate the rest):

1. **What is rebirth?** (§1.1) — it drives the whole early-game experience and currently
   reads as a bug.
2. **Should class choice matter?** (§1.2) — either wire up the stats and passives or drop
   the screen.
3. **Should combat be survivable-but-threatening, or a progress bar?** (§1.3) — the answer
   determines whether half the stat sheet needs re-pointing.

**Then fix**:

4. Boss cadence 25-vs-50 mismatch (§2.1) — cheap, and it currently halves set progression
   versus what the UI promises.
5. Loot prompt item details inline (§4.1) — the most-seen screen in the game.
6. Introduce Research and Bestiary properly (§4.2) — now that unlock toasts actually fire.
7. Either wire up or delete `research-bank.model.ts` (§2.2) and collapse the duplicate
   unlock systems (§2.4).
8. Early gold curve and smithing cost curve (§3.1, §3.2).
9. Finish or hide Prestige (§2.3).
10. Collapse the item-filter weight panel behind an "Advanced" toggle (§4.3).
