# Audit: persistence, app shell, code health (base 49636db, read-only)
Paths relative to src/app. Tags: [Sev][CONFIRMED|SUSPECTED].

## State table (saved / loaded / reset on new game / versioned)
| State | Saved | Loaded | Reset on new game | Notes |
|---|---|---|---|---|
| level/xp/skillPoints | y | y | y | |
| skills | name+level | by INDEX only (game-save:219) | via applySaveData | maxLevel hardcoded 5 |
| equipped items | y | y, but slots never cleared first (game-save:225-232) | cleared in resetToNewGame | LEAK on slot switch |
| gold/kills/unlock flags/bestiary | y | y | y | |
| relics, equipped relic | y | y (reset first) | y | |
| prestige | y | resetAll then load | y | |
| setTokens/researchCredits/researchUpgrades | y | only if !== undefined (:280-288), no else-reset | y | old-save leak |
| setVault | y | only if present (:291), no else-reset | y | old-save leak |
| tutorial/featureUnlocks/runHistory/encounter | y | y, reset when absent | y | good (commit 49636db) |
| playerClass (chosen class) | NO | NO | n/a | see bugs |
| loadouts | [] stub (:192) | never | - | TODO placeholder, loadouts lost |
| activeModifiers/modifierSnapshot | []/null stubs | never | - | schema v2 field with no behaviour |
| current HP/mana, monster, combat state | no | heal() to full | - | by design, mid-fight state lost |
| settings (showPercents/auto/fast/filter) | global key idleRpg_settings | global | not reset | not per-slot |
| item filter stat weights | global key `weights` | global | not reset | |
| timestamp | y | NEVER used (no offline progress) | - | |
Version: CURRENT_VERSION=2 with v0->v1->v2 migrations (save-load:82-149). Many fields added since (tutorialProgress, runHistory, encounter, reforgeRank) without a version bump; handled by per-field guards.

## Bugs
1. [High][CONFIRMED] No offline progress at all. `timestamp` is saved (game-save:150) but nothing reads it; grep for offline/lastSeen/visibilitychange finds nothing. Combat also pauses whenever a non-Combat tab is open (app.component:56). Failure: player closes tab 8h, returns to zero reward in an idle game.
2. [High][CONFIRMED] Class selection does nothing and is not persisted. app.component:226-232 calls selectClass on a component-local PlayerClass, "TODO: Apply passives to player"; not in SaveData. Failure: picks Mage, plays identically to any class; reload forgets it.
3. [Med][CONFIRMED] applySaveData never clears equipment slots before restoring (game-save:225-232; null items skipped). Failure: load slot A (has Head item), back to menu, load slot B saved without Head -> B inherits A's Head item (root singletons). New-game path clears (:100), load path does not.
4. [Med][CONFIRMED] importSave writes localStorage before validating (save-load:370-371); no shape check, so JSON without `player` throws at updateMetadata (:316) AFTER the bad blob is stored, overwriting the slot; next load crashes in applySaveData. Checksum not checked on import. Export/import have NO UI callers (grep) - unreachable feature.
5. [Med][CONFIRMED] Checksum mismatch only logs and continues loading (save-load:206-210); corrupted data is applied. No fallback to _temp key or backup; the "atomic" temp-key write (:166-180) is not atomic (writes twice, doubles quota use). Quota error: caught, returns false, player never told. Failure: full localStorage -> silent loss of progress since last good save.
6. [Med][CONFIRMED] Old saves missing setTokens/researchCredits/researchUpgrades/setVault keep the previous character's in-memory values (game-save:280-293) - same leak class 49636db fixed elsewhere.
7. [Med][CONFIRMED] Two autosaves: AppComponent 60s interval (app.component:100-104) AND GameSaveService.startAutoSave (:340) which hardcodes slot 0 (save(0)); currently never called, but if anyone calls it it overwrites slot 0 with the active character. Delete.
8. [Med][CONFIRMED] Save on every kill (app.component:82-87 onKillCallback) plus every page change/toggle: full stringify + 2 localStorage writes + metadata rewrite per kill in fast mode. Throttle.
9. [Med][SUSPECTED] Multi-tab: tabs autosave to the same keys; last writer wins, no storage-event lock or generation check.
10. [Med][CONFIRMED] item-filter.service constructor does unguarded JSON.parse of `weights` (:25-27); a corrupt value throws in a root service constructor and breaks boot.
11. [Low][CONFIRMED] Skills restored by array index not name (game-save:219-223); reorder/add shifts levels.
12. [Low][CONFIRMED] migrate() rollback returns un-migrated data typed as SaveData (save-load:300-304); checksum validation depends on key order (works today, fragile).
13. [Low][CONFIRMED] beforeunload handler is async (app.component:159); works only because saveCurrentSlot is synchronous inside a Promise executor.
14. [Low][CONFIRMED] Rebirth replaces Player (player-management ~290-297); single-threaded so a save cannot interleave mid-rebirth; cached bonus blocks recomputed in applySaveData:320-325 - good.
15. [Low][CONFIRMED] Backend load (game-save:413-441) applies a newer server save asynchronously mid-play without stopping combat. No auth; user hardcoded `guest` (backend-api:16,28). Dormant: environment.useBackend false, prod env file lacks the fields, accessed via `(environment as any)`.
16. [Low][CONFIRMED] Corrupt JSON on load returns null -> silent redirect to menu while metadata still lists the slot; no "corrupt save" message; starting a new game there overwrites it.

## Backend / telemetry
- BackendApiService: POST `${apiBaseUrl}/users/guest/saves`, GET `.../saves/{slot}`; apiBaseUrl '' => of(null). No keys. HttpClientModule imported (app.module:6,74) for a dormant feature. Failure handling: catchError -> console.error; local save primary. OK.
- TelemetryService (271 lines): in-memory only, no network, whitelist; not injected anywhere outside its spec => dead code. utils/memoization.ts also unused. seeded-random is used by simulation/sim-engine.ts (live).

## Code health
- 18 non-spec catch sites; mostly log. Notable: combat-manager:358 swallows feature-unlock errors with warn; game-save:392/419/432-437 empty catches (backend).
- `any` counts: save-load 15, player-info-panel 12, memoization 7, game-save 6, item-serialization 5. Moderate; strict TS on.
- require() in ESM TS: combat-manager:555,665,686,700 (hot kill paths), loadout-manager.component:90, plus specs. Bypasses typing; signals circular import with set-vault.model. AppComponent.onKillCallback is another circular-dependency workaround.
- combat-manager.service.ts 915 lines (loop, drops, XP, sets, tutorials, unlocks mixed); item-generator 654; tutorial.service 582.
- @angular/material and cdk ^13 vs Angular core 14.2 (package.json) mismatch; bump to ^14.2. Angular 14, TS 4.7 are EOL; expect npm audit findings (not run).
- dist/ and .angular/ NOT committed (0 tracked; /dist in .gitignore).
- Budgets: initial 500kb/1mb; anyComponentStyle 2kb/6kb is tight for Material-heavy components (SUSPECTED, not built).
- /dev route (balance tools) reachable in production by URL, unguarded.
- Root markdown clutter: README.md, README_FRONTEND.md, current_features.md, side_todo.md, todo.md, todo2.md, todo3.md, todo_api.md; consolidate into docs/.
- Dead code: startAutoSave/stopAutoSave, telemetry, memoization, loadouts/activeModifiers stubs, playerClass.

## Tutorial
- [High][CONFIRMED] `.smithing-container` (tutorial.service:110,117) matches no element in any template/css. Two smithing steps highlight nothing.
- Other selectors exist in templates: .combat-container, .player-section, .comparison-container, app-inventory, header aria-labels Smithing/Relics/Item Sets/Prestige (header.html:14,32,44,56), .relic-list, .summary-section, .set-bonuses, .pieces-grid, .prestige-xp-display, .path-selection, .intro. Whether each is rendered (ngIf/page gating) at trigger time not traced - SUSPECTED for set-conversion and prestige steps.
- Header buttons for Smithing/Relics/Prestige exist only after unlock; steps depend on unlock ordering. Tutorial progress is per-slot now (good).

## Strengths to keep
- Per-slot isolation of onboarding/run history/encounter with reset-or-restore comments (49636db); bonus caches recomputed after load.
- Versioned SaveData, migration chain, checksum, metadata index, settings merged onto defaults.
- Specs for serializer, seeded RNG, game-save; seeded RNG gives deterministic sim.
- strict TS + strictTemplates; build output not committed; autosave interval cleaned up on destroy.
