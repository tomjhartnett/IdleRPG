# Handoff: L2 persistence (branch lane/persistence, base f2054ff)

## Built
- applySaveData: slots cleared before restore; setTokens/researchCredits/researchUpgrades/setVault reset when absent; skills restored by name (index only for nameless entries); still ends with updateAllBonuses then heal.
- Saves: version 3 (+ v2->v3 migration defaulting tutorialProgress, featureUnlocks, runHistory, encounter to null, reforgeRank 0 on items, currencies, vault). Rotating `<key>_backup`; checksum/parse/shape failure falls back to backup; both bad marks metadata `corrupt`. Temp-key double write removed.
- Throttle, import/export, multi-tab conflict, menu UI (dark tokens, button slots, damaged state, inline delete confirm, Dev Tools only when !production).
- item-filter: guarded weights parse, attack-speed sign (1/attackSpeed), upgradeSetItem ratio = new/old level. set-vault: serialize/deserialize via item-serialization (legacy raw vaults still read), swapSetItem keeps both pieces' reinforcement. tutorial: `.smithing-container` -> `.smithing-page`; all other selectors verified to exist.
- Deleted: startAutoSave/stopAutoSave, TelemetryService(+spec), utils/memoization.ts (all unused).

## API added
- SaveLoadService: `saveError$`, `importSaveText(text, slot): ImportResult`, `importSave(file, slot)`, `exportSave(slot): boolean`, `getExportText`, `hasBackup`, `isCorrupt`, `restoreBackup`; exports CURRENT_VERSION, migrateSave, validateSaveShape, TAB_ID.
- GameSaveService: `requestSave(slot?)` (leading write, then at most one per 5s, trailing), `flush()`, `setActiveSlot`, `getActiveSlot`, `conflict$`, `hasConflict()`, `resolveConflictOverwrite()`. save() returns false while conflicted.
- SaveSlotManagerService: `requestSaveCurrentSlot()`, `flushCurrentSlot()`, `restoreBackup`, `exportSlot`, `importSlot`; SaveSlot gains `corrupt`, `hasBackup`. setCurrentSlot now sets the active slot.

## Changes needed in files I do not own
- app.component: per-kill save (onKillCallback) and other frequent saves -> `saveSlotManager.requestSaveCurrentSlot()`; beforeunload -> `flushCurrentSlot()` (synchronous, drop the async wrapper). Subscribe to `gameSave.saveError$` and `gameSave.conflict$` and show a banner (conflict: offer `resolveConflictOverwrite()` or reload).
- player-management: `updateAllBonuses()` must recompute every bonus block (applySaveData relies on it; it still zeroes the blocks first).
- app.module: HttpClientModule/backend untouched.

## Not done
- Offline progress (timestamp still unused), playerClass persistence, loadouts/activeModifiers stubs, settings per slot, backend load applying mid-play (audit 15).
- No UI banner for saveError$/conflict$ (needs app.component). Load recovery from backup is silent (console.error only).

## Test state
- Full `npx ng test --watch=false --browsers=ChromeHeadless`: 1269 of 1269 pass. `npx ng build`: passes, only the existing component CSS budget warnings (main-menu.css now 4.95 kB vs 2 kB budget).
- Old tests changed: save-migration (temp-key, rollback, checksum-continue tests replaced by backup/damaged semantics), version expectations 2 -> 3.
