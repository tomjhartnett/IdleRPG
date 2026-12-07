Archived 2026-12: superseded by docs/DEV_REVIEW.md.

> Historical: written before the overhaul (branch `claude/overhaul`). See `docs/GAME_OVERVIEW.md` for the current game.

> ⚠️ **Superseded by [DEV_REVIEW.md](../DEV_REVIEW.md).**
> This is the raw session log from the original playthrough, kept for its measurements and
> timings. Every finding has been carried forward, re-verified and re-prioritised in
> DEV_REVIEW. Read that instead unless you specifically want the session notes.

# IdleRPG — Playtest Findings & Suggestions

**Date:** 2026-08-15
**Build:** local dev server (`localhost:4200`), branch `master`
**Method:** Fresh character (Warrior) in an empty save slot, `tutorial-progress` cleared first to
reproduce a genuine first-run. Played real-time from level 1 to ~25, then fast mode to level 143.
Progression sampled every 5s via an in-page poller.

Severity key: **P0** breaks a feature outright · **P1** materially hurts the new-player run ·
**P2** polish / balance.

> **Status (2026-08-15, later that day):** §1.1, §1.2, §1.3, §1.4, §1.6, §1.7, §1.8, §2.4 and
> §3.1 are now fixed; see "Fixed" tags inline. §1.5 was **withdrawn** — pausing combat and
> pulling the player into a sub-screen is intended design, not a bug. A headless balance
> simulation was added; its findings are in [SIMULATION.md](../SIMULATION.md) and summarised
> in §4 below.

---

## 1. Confirmed bugs

### 1.1 — ✅ Fixed · Two services are wired with string DI tokens and silently resolve to `null`

```ts
// combat-manager.service.ts:77
this.featureUnlockService = this.injector.get('FeatureUnlockService' as any);
// tutorial.service.ts:253
this.combatManagerService = this.injector.get('CombatManagerService' as any);
```

Angular DI needs a class or `InjectionToken`, not a string. Both throw `NullInjectorError`, both are
caught by a bare `catch` that returns `null`, so **nothing logs and nothing runs**. Compare
`game-save.service.ts:324`, which does it correctly with `this.injector.get(BackendApiService)`.

Two whole features are dead as a result:

- **`FeatureUnlockService.checkAndUnlock()` never fires.** No "🔓 Feature unlocked" toast ever
  appeared across levels 5/10/15/20/25/50, and `localStorage.featureUnlocks` was still `null` at
  level 143. The entire `feature-unlock-notification` component is unreachable.
- **`pauseFastModeForTutorial()` / `resumeFastModeAfterTutorial()` never fire.** Tutorials are
  supposed to slow combat down while they're on screen; in fast mode the fight keeps racing behind
  the popup.

**Fix:** import the classes and use them as tokens. If the circular-dependency dodge is the reason
for the string, use `forwardRef` or an `InjectionToken` — but at minimum, log in the `catch` so a
failure this total can't stay invisible.

### 1.2 — ✅ Fixed · 11 of 19 tutorial highlight targets don't exist

Every miss logs `Tutorial target element not found: …` and renders a floating tooltip with no
spotlight. Two separate causes:

| Tutorial | Target | Why it fails |
|---|---|---|
| smithing-unlock | `app-header button[title="Smithing"]` | header buttons use `aria-label`, not `title` |
| relics-unlock | `app-header button[title="Relics"]` | same |
| set-items-first | `app-header button[title="Item Sets"]` | same |
| prestige-unlock | `app-header button[title="Prestige"]` | same |
| set-items-first | `.comparison-container` | exists only on the combat page; tutorial has already navigated to Sets |
| set-items-first | `.set-info`, `.set-grid` | no such class anywhere in the Sets template |
| prestige-unlock | `.prestige-warning`, `.prestige-paths`, `.prestige-info` | no such classes in the Prestige template |

**The set-items and prestige tutorials have zero working highlights — all 4 steps each.**

**Fix:** switch header selectors to `button[aria-label="…"]`, add the missing classes to the Sets and
Prestige templates, and add a dev-mode assertion that walks `TUTORIALS` and warns on any step whose
selector can't resolve on its own page.

### 1.3 — ✅ Fixed · `triggerLevel` alone fires a tutorial, ignoring `triggerFlag`

```ts
// tutorial.service.ts:312
if (t.triggerLevel && level >= t.triggerLevel) {
  return true;
}
```

The flag check below it is never reached for any tutorial that has both. Observed result: at level 25
the game announced **"🎯 Boss Defeated! You earned a SET ITEM!"** while the Sets page showed
`Sets Collected: 0/7`, `Set Tokens: 0`, and all seven sets at `Collected: 0/6`. The player is
congratulated for a reward they did not get.

**Fix:** require both when both are declared — `if (t.triggerLevel && level >= t.triggerLevel && (!t.triggerFlag || flag === t.triggerFlag))`.

Related: because `.find()` returns the first match, crossing several thresholds at once (easy in fast
mode) silently drops all but one tutorial.

### 1.4 — ✅ Fixed · The item tutorial permanently disables auto-filtering

```ts
// combat-manager.service.ts:425
const wasFiltering = this.itemFilterService.isFiltering;
this.itemFilterService.setFiltering(false);
// "After tutorial completes, restore filtering if it was on"  ← never happens
```

`wasFiltering` is captured and never used. After the first item tutorial, saved settings still said
`isFiltering: true` while the live checkbox was off — and **every single kill then blocks on a manual
Equip/Discard click.** In an idle game that's the whole loop gone. I had to find the checkbox myself
to keep playing.

**Fix:** restore `wasFiltering` in `completeTutorial()`/`skipTutorial()`, or don't touch the setting at
all and just let the tutorial point at whatever the player already has.

### 1.5 — WITHDRAWN · Tutorials pause combat and navigate to a sub-page

**This is intended design, not a bug.** These tutorials fire once, and the features they
introduce need to be interacted with; pausing combat while that happens is correct. The
measurement below is left in only as a record of what a first session actually costs, and
because it argues for *shortening* tutorial copy rather than changing the pause behaviour.

<details>
<summary>Original (withdrawn) finding</summary>

`startTutorial()` (tutorial.service.ts:387) navigates to smithing/relics/sets/prestige, and
`changePage()` sets `combatManagerService.isPaused = true` for any page except `home`. Nothing ever
navigates back.

Measured cost on a fresh run — of the first 205 seconds, **~110 seconds were forced idle**:

```
  0–80s   L5   stalled  ← smithing tutorial (80s)
 85–125s  L5→L10        ← actual play
125–155s  L10  stalled  ← relics tutorial (30s)
```

More than half the opening session was a paused game behind a popup, and an AFK player never comes
back at all — which is precisely the audience for this genre.

**Original proposed fix (not applied):** return to `home` when the tutorial ends.

</details>

**What was actually done:** nothing to the pause/navigation behaviour. Tutorial copy was
shortened instead (Combat Basics 4→2 steps, Items 3→2), and the contradictory smithing line
("Click the hammer icon" shown *after* navigating there) was rewritten — see §2.4.

### 1.6 — ✅ Fixed · Tutorial progress and feature unlocks are global, not per-save-slot

`tutorial-progress` and `featureUnlocks` are flat `localStorage` keys with no slot namespacing, while
saves are `idleRpg_save_0`, `idleRpg_save_1`, …

Two consequences, both real:
- A second character starts with every tutorial already marked complete.
- `resetToNewGame()` → `resetTutorials()` wipes the **global** key, so starting a new game in slot 3
  resets tutorial state belonging to slots 1 and 2.

**Fix:** namespace both by slot, and fold them into the save payload so they travel with export/import.

### 1.7 — ✅ Fixed · `settings.fastMode` persists the inverse of fast mode

`is_slow_test_mode = settings.fastMode` (app.component.ts:131,139) — so the stored field named
`fastMode` is `true` when fast mode is **off**. It round-trips consistently, so there's no visible
desync, but anything reading the settings blob (save inspection, migration, a future settings UI, the
backend API) will read it backwards. Confirmed live: UI checkbox unchecked ⇄ `{"fastMode": true}`.

**Fix:** rename to `slowMode`, or invert at the boundary. Cheap now, nasty later.

### 1.8 — ✅ Fixed · `upgradeWeapon()` downgrades a Mythic weapon

```ts
// player-management.service.ts:167
let newRarity = "Uncommon";          // default
if (oldRarity == "Legendary") newRarity = "Mythic";
else if (oldRarity == "Epic") …      // no Mythic branch
```

A Mythic input falls through to the `"Uncommon"` default. Today `canUpgradeWeapon` guards it
(`rarity != 'Mythic'`), so it isn't reachable — but the guard is the only thing standing between the
player and losing five tiers of weapon. Make the function safe on its own: return early, or map
Mythic → Mythic.

---

## 2. Onboarding & pacing

### 2.1 — P1 · Rebirth reads as catastrophic data loss

The single most alarming moment of the run: at level 2 the character dropped to **level 1 with every
item gone**. It's intended — Auto mode rebirths you on death and bumps your weapon a rarity tier — but
nothing on screen says so. The only evidence is a `console.log`.

Compounding it, the button that does this is labelled **"Upgrade Weapon?"**. Nothing about that label
suggests "wipe my character back to level 1."

Observed early loop: reach ~L10 → die → rebirth (DPS 52→84) → reach L4 → die → rebirth (84→113) →
… until the weapon hits Mythic, after which progression finally sticks. That's a genuinely good ramp
that reads as a bug for the first several minutes.

**Suggest:** a one-time "You have been reborn" panel — what you lost, what you kept, what your weapon
became, and why this is progress. Rename the button to "Rebirth (weapon +1 rarity, reset to level 1)".
Show a rebirth counter and current weapon tier somewhere permanent.

### 2.2 — P1 · The first tutorial arrives after the first fight is already over

`combatStart()` delays the `firstCombat` trigger by 1000ms so "the player can see the combat UI
first" — but the opening fight resolves faster than that. "Welcome to Combat! Your character fights
automatically" appeared over a corpse, with the win banner and a loot prompt already up, and the
player at level 2.

**Suggest:** trigger on the first *attack event* rather than a wall-clock delay.

### 2.3 — P1 · Research Bank is a major system with no introduction

Kill credits accrue from level 1 and buy permanent, rebirth-surviving upgrades. There is no tutorial
for it, and its only announcement is a 5-second toast — which is dead (§1.1). I found it at level 25
by clicking unlabelled icons, sitting on **85 unspent credits**. Same for the Bestiary.

**Suggest:** a tutorial entry for Research and Bestiary, and a badge on the header icon whenever
credits are spendable. This is exactly the kind of currency a player is upset to learn they've been
sitting on.

### 2.4 — ✅ Fixed · Tutorial copy contradicts what's on screen

- Smithing: *"Click the hammer icon to access Smithing"* — shown after it already navigated you to Smithing.
- Prestige: three of four steps describe a reset ("resets your level and items", "What You Keep") that
  the page doesn't implement.
- Prestige: names four paths (Blademaster, Juggernaut, Arcanist, Stalker); the page has five (Collector).

---

## 3. UI / UX

### 3.1 — ✅ Fixed · Tutorial titles are unreadable

`.tooltip-title { color: var(--primary) }` (tutorial-overlay.component.css:150) — mid-blue on the dark
tooltip. Every title in the run ("Welcome to Combat!", "Health & Mana", "🔓 Smithing Unlocked!") was
effectively invisible; the body text below it was fine. Use a light foreground token, or a lighter
tint of primary.

### 3.2 — P1 · The loot prompt shows an icon and nothing else

"NEW ITEM" + a sprite + Equip / Discard for skill point. **Name, rarity, item level, stats and any
comparison to the equipped item are hover-only** — and the hover tooltip then covers the Equip button
you're trying to press. The tutorial calls this `.comparison-container`, but nothing is compared.

**Suggest:** inline name + rarity colour + a stat delta vs. equipped (`+12 Str, −3 Sta`), and move the
tooltip so it never overlaps the actions. Also explain what "Discard for skill point" buys.

### 3.3 — P2 · The item-filter debug panel lives on the main combat screen

Nine raw `Weight for Strength / Stamina / … / AttSpd` number inputs (defaults 500, 1, 1, 1, 1, 1, 999,
999, 50) sit permanently below the combat view. It reads as a debug panel shipped by accident.
Collapse it behind an "Advanced" toggle with plain-language presets (DPS / Tank / Balanced).

### 3.4 — P2 · Smaller items

- **No bulk smithing.** At 32k gold and 156g per level, meaningful investment is hundreds of clicks. Add ×10 / Max.
- **Empty equipment and smithing slots are unlabelled** — 14 identical dark squares. Show the slot name or a ghost icon.
- **The combat log is unlabelled** — bare `→ 118` / `← 18`. Say who hit whom.
- **`0 s Attack Speed`** on Keystone of Swiftness (+0.001s/lvl) displays a bonus that reads as zero. Use more decimals or per-10-level framing.
- **Menu is light-themed, the game is dark-themed** — jarring on entry, and the **Dev Tools** button is exposed on the main menu.
- **"Upgrade Weapon?" and "Undo Last Equip?"** share one slot in the stats panel with no explanation of either.
- **Bestiary header says "unlocks at level 18"** but `checkUnlocks()` and `FeatureUnlockService` both say 15, and the icon is visible from level 1. Three sources disagree.

### 3.5 — P2 · Two parallel unlock systems

`PlayerManagementService.checkUnlocks()` (smithing/relics/prestige only) actually drives the header;
`FeatureUnlockService` (all six features, with names, descriptions, icons and notifications) is the
newer and better-designed one and is entirely dead (§1.1). Once the DI is fixed, delete the older path
so there's one source of truth.

---

## 4. Balance observations

### 4.0 — From the simulation (added after the playthrough)

The headless simulation ([SIMULATION.md](../SIMULATION.md)) confirmed and quantified three
things the manual playthrough could only hint at. Full tables there; the headlines:

1. **Win rate is ~100% across every seed.** With auto-equip on, the player essentially
   never loses a fight from level 1 to 60. Combat is a timer, not a threat — which makes
   HP, armour, dodge and damage reduction close to decorative.

2. **The two "convenience" toggles are load-bearing.** Same seed, one system off:
   - no auto-equip → peak level **31**, win rate **0.1%**, 40,000 fights
   - no auto mode → peak level **9**, run over after **11 fights**

   Both present in the UI as optional checkboxes. Without either, the game does not work.

3. **Rebirth thrash is worse than it looked.** Reaching level 60 takes **8–11 rebirths**,
   and the level curve goes backwards repeatedly (21 → 8 → 4 in ~75 fights). The cause:
   in auto mode `upgradeWeapon()` runs after **every kill** where `canUpgradeWeapon` holds,
   not only on death. Effective level is pinned near `weaponLevel / 2` until the weapon
   reaches Mythic. This is the single biggest driver of the confusing early game in §2.1.

Also worth a look: disabling research produced *higher* final DPS, and disabling smithing
produced a *higher* peak level. Single-seed with high variance, so a lead rather than a
conclusion — but both gold sinks are currently plausible to skip entirely.

### 4.1 — From the manual playthrough

Numbers below are measured from the run, not estimates.

| Observation | Detail |
|---|---|
| **Gold is flat 1/kill** (`player-management.service.ts:225`) | Level 25 after ~9 real-time minutes → **85 gold**. Smithing unlocks at level 5 with ~9 gold. The feature is introduced ~20 levels before it's usable. |
| **Then gold explodes** | Fast mode: 286 → 24,534 gold in ~30s. The economy is purely kill-rate-gated, so it's starved early and meaningless later. Consider scaling gold with monster level. |
| **Smithing: linear gain, exponential cost** | +1 costs 156g, +2 costs 312g, doubling — while the stat gain stays flat (+22 Sta / +23 Str / +55 Armor per level). Hard wall around +8. Either flatten the cost curve or compound the gains. |
| **Set tokens are far out of reach** | Each piece needs **15 tokens**; one token per milestone boss (every 25 levels), 6 pieces per set, 7 sets. |
| **Prestige gives no feedback** | Unlocking Blademaster Tier 1 for 100 XP moved Strength 796→831 and DPS 1080→1100, but the card never says what the tier grants — before or after. Relics do this well; copy that treatment. |
| **"Choose one per tier"** | The Prestige copy promises a choice that the UI never offers. |

**Worth checking (not verified):** with auto-equip on, gear is replaced constantly — does an item's
reinforcement level survive replacement? If not, smithing spend is wasted on anything but a
terminal-tier item, and that should be said out loud in the UI.

---

## 5. What already works well

Worth protecting during any refactor:

- **The Smithing upgrade preview** is the best panel in the game — exact stat deltas, EHP change, and
  cost before you commit. Every other spender should look like this.
- **"How Set Collection Works"** and the **Research "How It Works"** panels are clear, honest and
  well-placed.
- **The Bestiary** — clean table, obvious rules, visible progress.
- **The Relics page** explains ascension well and shows exact per-level values.
- **Rebirth-as-weapon-ramp** is a genuinely interesting core loop. It only needs to be *explained*.

---

## 6. Suggested order of work

**Done** (2026-08-15): §1.1 DI tokens · §1.2 selectors · §1.3 trigger condition · §1.4 filter
restore · §1.6 per-slot state · §1.7 fastMode naming · §1.8 Mythic guard · §2.4 tutorial copy ·
§3.1 contrast. Plus the balance simulation and a stable test suite.

**Remaining, highest value first:**

1. **Decide what rebirth is.** The simulation shows it firing after every kill, not on death
   (§4.0). Either make it death-only, or keep it and explain it (§2.1) — but the current
   "Upgrade Weapon?" button that silently resets you to level 1 is the worst of both.
2. **Give combat a failure state.** ~100% win rate means the defensive half of the stat
   sheet does nothing (§4.0).
3. **Decide whether auto-equip and auto mode are optional.** Right now they are mandatory
   but presented as preferences (§4.0).
4. Explain rebirth to the player (§2.1) — highest-value copy change in the game.
5. Surface the loot prompt's item details inline (§3.2).
6. Introduce Research and Bestiary properly (§2.3) — now that unlock toasts actually fire,
   they need more than a 5-second toast.
7. Revisit the early gold curve and the smithing cost curve (§4.1).
8. Collapse the item-filter weight panel behind an "Advanced" toggle (§3.3).

---

## Appendix — measured progression

Real-time (fast mode off), one sample per 5s, `L`=level `g`=gold:

```
  5s L5  g9    dps49    ← stalled: smithing tutorial
 80s L5  g9    dps49
 85s L7  g10   dps51    ← combat resumed
125s L10 g14   dps53    ← stalled: relics tutorial
155s L10 g14   dps53
160s L1  g16   dps84    ← rebirth 1
180s L1  g22   dps113   ← rebirth 2
230s L2  g39   dps186   ← rebirth 3–4
330s L13 g63   dps201   ← weapon at terminal tier, progression sticks
540s L25 g85   dps224   ← level 25 milestone boss
```

Fast mode on: L25 → L50 in ~10s, → L143 and 32k gold within ~2 minutes.
Total rebirths observed: 10.
