# Code health audit: services, engine, models, utils, simulation, data (CORE)

- Scope: src/app/services, engine, models, utils, simulation, data (code, not art). Paths below are relative to src/app.
- Method: read-only review by reading and grep (no tests run). Re-checked docs/overhaul/audit/core.md, persistence.md and progression.md (base 49636db) item by item. Most of that audit is fixed (the combat loop was rewritten); only items still true are carried as findings, the rest are in "Old audit status".
- Base commit: 834a61f (wave/w4).
- Counts: P0 0, P1 1, P2 7, P3 10 (18 findings).

## Findings

### CORE-1 Menu slot cards never get class, reforge rank or weapon tier
- Severity: P1 (every save; menu feature silently dead)
- Category: functionality
- Evidence: `extraMetadata()` (services/save-load.service.ts:98) is only called by its own spec (save-load-metadata.spec.ts). `updateMetadata()` (:410-421) builds `{slot, timestamp, playerLevel, totalKills}` and never merges it. main-menu.component.html:23 shows the portrait only `*ngIf="slot.metadata?.classId"`, so it never renders. Reproduce: save, inspect `localStorage.idleRpg_metadata`; no classId.
- Suggestion: `const metadata = { slot, ..., ...extraMetadata(saveData) }` in updateMetadata; add a spec that a written slot's metadata has classId.
- Size: S
- Owner question: no

### CORE-2 applySaveData is not atomic and has no error handling on load
- Severity: P2
- Category: code (robustness)
- Evidence: game-save.service.ts applySaveData (~:260-400) mutates ~15 root singletons in sequence with no try/catch; app.component.ts:276 (loadGameFromUrl) calls it bare. validateSaveShape (save-load.service.ts:150) only checks player.level/skills; a file with a wrong-shaped `inventory.slots[i].item`, `relics` not an array, `bestiary` a string or `gold: "x"` throws in deserializeItem or yields NaN mid-apply, leaving the previous character half overwritten and the route broken. Checksum is optional (:147 `if (!data.checksum) return true`), so a hand-edited or stripped file always passes. importSave has no file size cap.
- Suggestion: wrap apply in try/catch; on failure show a "save damaged" message and return to the menu; extend validateSaveShape to numbers (finite gold/xp/totalKills), arrays (relics, slots) and plain objects (bestiary, researchUpgrades), and clamp; check file.size before file.text().
- Size: M
- Owner question: no

### CORE-3 Offline claim can double-pay for a hidden tab
- Severity: P2
- Category: functionality (economy)
- Evidence: offline-progress.service.ts:225-239 (handleVisibility) pays `rates * away * 0.5` for any hide longer than HIDDEN_CLAIM_MS (120s). The live loop keeps running while hidden (combat-manager.service.ts:272 catches up to 60s per tick, and browsers still fire timers at 1/s to 1/min), so the same wall-clock time is paid by the loop and again by the claim. Reproduce: hide the tab 10 min with Fast on, return, compare kills/xp with the summary.
- Suggestion: on hide call combat.stopLoop(); on return award once from the claim (or drop the claim and raise MAX_CATCHUP). One owner of hidden time.
- Size: M
- Owner question: yes: (a) pause the loop while hidden and pay only via offline rates (0.5 efficiency), (b) keep the loop running and drop the hidden claim, (c) keep both and accept the bonus.

### CORE-4 Loop catch-up silently drops time beyond 60s / 5000 steps
- Severity: P2
- Category: functionality
- Evidence: combat-manager.service.ts:272 caps one tick at MAX_CATCHUP_REAL_SECONDS=60; :280 ends after MAX_STEPS_PER_ADVANCE=5000 and the leftover `remaining` is discarded. A laptop sleep under 2 min, or Turbo (1000x, dev) with many short fights, loses time with no claim covering it.
- Suggestion: carry the unspent remainder into the next tick (cap total backlog) instead of dropping it; state the policy in docs/GAME_OVERVIEW.md section 14.
- Size: S
- Owner question: no

### CORE-5 Docs claim reinforcement carries over on auto-equip; code does not
- Severity: P2
- Category: docs / functionality
- Evidence: docs/GAME_OVERVIEW.md:117 "when auto-equip replaces an item in the same slot, the reinforcement level carries to the new item". combat-manager.service.ts:578-582 only borrows the old level to score, then restores `reward.reinforceLevel = ownReinforce`; models/inventory-set.model.ts:77-79 says a replacement keeps its own. Smithing gold on the replaced piece is lost (old audit progression #7 still true).
- Suggestion: decide, then fix the doc or the code.
- Size: S
- Owner question: yes: (a) carry +N to the new item, (b) refund gold spent, (c) keep as is and fix the doc.

### CORE-6 SaveData type is a leaky `any` bag; real fields are smuggled through casts
- Severity: P2
- Category: code (typing)
- Evidence: save-load.service.ts has 24 `any`s (SaveData lines 17-72: `skills: any[]`, `inventory: any`, `prestigePath: any`, `setVault: any`, `tutorialProgress: any`...). game-save.service.ts:249 returns `{...} as SaveData` with extra fields `bossFirstClears`, `bossesClearedThisRun`, `retention`, `offline` that are not in the interface, and :370 reads them back via `const extra = saveData as any`. A typo in these keys compiles silently.
- Suggestion: add the four fields to SaveData with real types; type the serialized item/vault/prestige shapes; delete the casts.
- Size: M
- Owner question: no

### CORE-7 CombatManagerService and PlayerManagementService are god services
- Severity: P2
- Category: code (structure)
- Evidence: combat-manager.service.ts (942 lines, 10 injected services) mixes loop/timing (:260-320), fight settle, XP/gold/boss payout (:365-460), loot routing and set-vault absorb (:528-690), tutorial/filter pausing (:695-720, :905-940), monster generation and rare spawns (:760-880). player-management.service.ts (921) mixes bonus aggregation, rebirth, set scaling and art normalisation (:505-560), research, class/skills, bestiary, unlock proxies (:64-75). Constructor default params (`= new GameEventsService()` combat:212; PMS :246-248 `new PrestigeService()`, `new FeatureUnlockService()`) silently create private instances if DI wiring changes.
- Suggestion: extract LootRouter (routeLoot/absorbIntoVault/rollSetDrop), MonsterSpawner (generateMonster/applyCorruption/applyRareSpawn/getRarity), a filter-pause gate for tutorials, and a BonusAggregator from PMS. Remove the default-constructed fallbacks and give specs mocks.
- Size: L
- Owner question: no

### CORE-8 Rebirth contract is split between performRebirth and its caller
- Severity: P2
- Category: code
- Evidence: combat-manager.service.ts:914-928 (performRebirth) swaps the Player (player-management.service.ts upgradeWeapon, `this.player = new Player(...)`) but does not reset the fight; rebirth-preview.component.ts:84-86 must call `resetCombatState(); generateMonster()` afterwards. Any other caller leaves the FightEngine holding the OLD Player while payVictory (:365) pays the NEW one. The sim mirrors rebirth separately (simulation/sim-engine.ts:536).
- Suggestion: make performRebirth call resetCombatState and generateMonster itself; the component then makes one call.
- Size: S
- Owner question: no

### CORE-9 Dead code: models and utils with no non-spec importer
- Severity: P3
- Category: code (dead)
- Evidence: no non-spec importer for utils/memoization.ts, utils/stat-curves.ts (399-line spec), models/tag-modifier.model.ts, models/loadout.model.ts, models/smithing.model.ts (temper/imbue). utils/modifier-system.ts is reached only from models/class.model.ts. Save stubs written but never used: `loadouts: []`, `activeModifiers: []`, `modifierSnapshot: null`, `skills: []` (game-save.service.ts:83,191,228-231; migrations in save-load.service.ts:176-186) and resetToNewGame's legacy vault shape `{collectedSets: [], setItems: {}}` (:115).
- Suggestion: delete the files and specs (or move stat-curves into simulation/), drop the stub fields at the next version bump.
- Size: S
- Owner question: no

### CORE-10 Weak save integrity checks and non-atomic metadata
- Severity: P2
- Category: code (persistence)
- Evidence: checksum is 32-bit djb2 over JSON key order (save-load.service.ts:55-72): fine against accidental damage, trivial to strip (:147). writeSlot (:272-309) stores two full copies plus metadata, so quota use is ~2x save size, and updateMetadata (:410-421) is outside its own try: a quota error after the main write returns false and fires "progress could not be saved" although the save landed. deleteSave -> removeMetadata (:423-426) throws if storage is disabled. migrateSave failure returns the unmigrated blob typed as SaveData (:240-245).
- Suggestion: wrap metadata writes in try/catch (metadata can be rebuilt from slots); on migration failure return an error and let load() fall back to the backup.
- Size: S
- Owner question: no

### CORE-11 Monster and reforge multipliers can reach Infinity at extreme depth
- Severity: P3
- Category: code (numbers)
- Evidence: models/entity.model.ts:34 `exp(level/50)` overflows to Infinity near level 35,500; reforge `Math.pow(1.25, rank)` (models/item.model.ts:43, player-management.service.ts:198) overflows near rank 3,180. Not reachable in normal play (level 500 gives ~e^10); XP and gold stay far below 2^53 for realistic runs.
- Suggestion: clamp level in monsterPowerCurve and rank in the reforge multiplier; guard isFinite in danger estimates.
- Size: S
- Owner question: no

### CORE-12 Remaining `any` and casts in hot paths
- Severity: P3
- Category: code (typing)
- Evidence: `any` counts: save-load 24, game-save 9, item-serialization 5 (`data.rarity as any`, :112-139), set-vault.model 5, prestige.service 3, audio 3. combat-manager.service.ts:621 `const e: any` for the loot event (use the GameEvent union); :298 `engine.outcome!`; offline-progress.service.ts:60 `timer?: any`; `(environment as any).useBackend` (game-save.service.ts:515,544). require() is gone from this scope (old audit item fixed).
- Suggestion: type the loot event, use `ReturnType<typeof setInterval>`, add `useBackend` to the environment type.
- Size: S
- Owner question: no

### CORE-13 Backend sync path is dormant but wired into every save
- Severity: P3
- Category: code
- Evidence: game-save.service.ts:515-541 builds createSaveData() a second time per save when `useBackend` is on; :544-575 applies a newer server save mid-play without stopping combat, with empty catches (:538-540, :572-574); user is hardcoded `guest` (services/backend-api.service.ts). `useBackend` is false in all environments.
- Suggestion: delete the backend path (and HttpClientModule) until a real backend exists, or isolate it.
- Size: S
- Owner question: yes: keep backend sync as a planned feature (needs auth and conflict rules) or remove.

### CORE-14 Stale or misleading comments and an orphaned doc block
- Severity: P3
- Category: docs
- Evidence: combat-manager.service.ts:695-699 a "A drop held for a manual decision..." doc comment sits above an unrelated block comment and field (:700-704) instead of above autoResolvePendingLoot. models/milestone-boss.model.ts:37 says "every 50 levels" but the code is `% 25` (:40). Deprecated shims remain: defaultTick (:149), combatStart, endCombat, pauseFastModeForTutorial/resume. generateOffset (:871) comment says +-20% but yields -19..+20.
- Suggestion: fix comments; remove deprecated shims after grepping callers.
- Size: S
- Owner question: no

### CORE-15 Math.random used directly in many places; only the boss is seeded
- Severity: P3
- Category: code (determinism)
- Evidence: 36 `Math.random` sites in services/engine/models/utils (combat-manager 5, combat-math 8, fight-engine 4...). Determinism relies on withSeededRandom swapping the global Math.random (utils/combat-math.ts:63-80). It restores on throw and is synchronous, so it is safe today, but any async code between swap and restore, or nested seeds, would interleave streams silently. combat-manager rollSetDrop/getRarity/generateOffset (:646,:871-876) bypass `rareRandom`, so specs cannot control them.
- Suggestion: inject `rng: () => number` (default Math.random) into CombatManagerService and use it for those helpers.
- Size: M
- Owner question: no

### CORE-16 Run history grows without bound and is stored twice
- Severity: P3
- Category: perf (storage)
- Evidence: services/run-history.service.ts:158 appends a RunRecord per rebirth forever; the whole history is in every save (:198-202), doubled by the backup copy. Other arrays are bounded: recentAttacks/recentAbilityEvents capped at 30 (combat-manager RECENT_ATTACKS_KEPT), boss lists and tutorial lists by content count.
- Suggestion: keep the last N (e.g. 100) runs plus aggregates (best peak, run count).
- Size: S
- Owner question: no

### CORE-17 Offline rates are skewed by rebirth, and offline kills skip the retention systems
- Severity: P3
- Category: functionality
- Evidence: offline-progress.service.ts:130-140 XP rate uses totalXp() deltas clamped at 0; right after a rebirth totalXp falls, so that sample reads 0 and pulls the EMA down (alpha 0.2). `claim()` returns null when `rates` is null (:195) even when rested XP was banked. `totalKills += fights` (:216) skips bestiary, bounties, achievements, records and boss tracking that a real kill triggers.
- Suggestion: skip the sample when level decreased or after a rebirth event; route offline kills through GameEvents as an aggregate if wanted.
- Size: S
- Owner question: yes: should offline kills count toward bounties, achievements and bestiary? (a) yes, replay as aggregate events, (b) no, keep as is.

### CORE-18 Misc nits
- Severity: P3
- Category: code
- Evidence: save-load.service.ts:446 revokes the blob URL synchronously after click (can cancel the download in some browsers). The `researchUpgrades` default object is duplicated in game-save.service.ts (:108 and :328). Item filter weights and settings use global localStorage keys (`weights`, `idleRpg_settings`, item-filter.service.ts:28,48,73), shared by all slots.
- Suggestion: `setTimeout(() => URL.revokeObjectURL(url), 0)`; share a `defaultResearch()` factory.
- Size: S
- Owner question: no

## Old audit status (docs/overhaul/audit, base 49636db)
- Fixed since: core 1 (bonus wipe on rebirth: updateAllBonuses now runs in upgradeWeapon, plus changed$ subscriptions at player-management.service.ts:255-258), 2 (a loss pays nothing, combat-manager settle), 3 and 5 (page switch double reward and free heal: the loop is page-independent, settle runs once per fight via settledSeq), 4 (difficulty by level curve, not lifetime kills), 6 (one timer list via later()), 7 (weapon generated before planNext), 9 (gold from baseGold with stochastic rounding), 10 and 11 (boss pay via bossFirstClears, set drop uses bossLevel), 14 (rollAttack inclusive), 16, 17. Progression 1-2 (relic and prestige bonuses recomputed), 12 (MAX_RESEARCH_LEVEL=10 enforced, :39,:851), 17 (require() gone in this scope), 18 (attack speed sign, item-filter.service.ts:96). Persistence 1 (offline progress added), 2 (class saved in classState), 3 (slots cleared before restore), 4 and 5 (import validates before writing; backup fallback; saveError$), 6 (reset on absent fields), 7 and 8 (startAutoSave removed; requestSave throttled to 5s), 9 (tabId plus storage-event conflict), 10 (item-filter parse guarded), 11, 13 (flush on unload), 16 (corrupt flag and backup restore); telemetry service removed.
- Known (overhaul audit), still true: reinforcement lost on auto-equip (CORE-5), dead models loadout/tag-modifier/smithing/stat-curves/memoization (CORE-9), dormant backend path (CORE-13), unbounded run history (CORE-16), unseeded Math.random (CORE-15), god services (CORE-7).
- Not rechecked: progression 3, 6, 8, 9, 10, 11, 13, 15, 19-21 (prestige options, set modifiers, upgradeSetItem, vault deserialize, vault swap, rebirth vault equip, relic and reinforcement caps).

## Not covered
- Nothing was run: no tsc, tests, sim, lint or bundle budgets. All findings are from reading.
- Read in full or near full: save-load, game-save (apply/create), combat-manager, offline-progress; parts of player-management (:176-330, :473-560, :676-700), item-filter constructor, run-history completeRun, wall-advisor onDeath, combat-math seeded RNG.
- Only grepped: fight-engine.ts, sim-engine.ts, item-generator.service.ts, prestige.service.ts, relic-manager.service.ts, tutorial.service.ts, encounter/bounty/achievement/records services, models (entity, item, item-set, set-vault, set-drop), utils/item-serialization.ts and modifier-system.ts, data/ (art tables).
- Not examined: sim vs live divergence after the engine rewrite (FightEngine is shared; regen and affix parity unverified), set-vault deserialize prototype loss (old progression 9), item-generator balance, audio.service, feature-unlock thresholds vs GAME_OVERVIEW tables, multi-tab behaviour beyond the code path in game-save.
