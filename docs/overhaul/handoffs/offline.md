# W2-B offline handoff (branch lane/offline, base e556265)

## Built
- `services/offline-progress.service.ts` (D13): `start()/stop()`, 30s `sample()` of kills, gold, total XP (levels via `xpToNextLevelFor` + xp), research credits; deltas divided by real s x `combat.speed` (game-second rates, measured after multipliers), EMA alpha 0.2, sample skipped if speed changed mid-interval. `getSnapshot()/restore()/reset()`, `claim(now)`, `onWelcomeBack` callback.
- Formula: `away = min(now - lastSeen, 8h)`; nothing if away <= 60s or no rates. Award = rate x away x 0.5 each: fights (added to `totalKills`), gold (direct `playerService.gold +=`, no addGold), XP via `gatedXp` (stops 1 short of the next level at an uncleared boss gate) then `player.addExp`, credits via `awardResearchCredits`, prestige XP = fights, relic XP = XP awarded.
- Tab return: `visibilitychange` settles hidden periods over 2 min with the same award (summary via `onWelcomeBack`).
- game-save: saves/restores/resets `bossFirstClears`, `bossesClearedThisRun`, `retention` (bounties, achievements), `offline` snapshot. Old saves default to empty/null. Fields are extra on SaveData (cast, save-load.service untouched; migrateV2toV3 spreads unknown fields).
- app.component: kill/page-change/60s saves use `requestSaveCurrentSlot()`; beforeunload `flushCurrentSlot()` (sync); return to menu flushes. Banners for `saveError$` (dismissable) and `conflict$` (Keep playing here / Reload). Welcome-back modal (ui_offline.webp, time, fights, XP/levels, gold, credits, boss-gate note with zone boss name, Continue). `<app-journal>` page. Dev page only when `!environment.production`. Keyboard focusin positions the tooltip from the element rect (right/top).
- relic-manager: emits `relicAscended{id}` via optional `GameEventsService` ctor param (`@Optional`).
- Specs: offline-progress.service.spec (8), app.component.spec (4, new), save-isolation +2 (round-trip, old-save defaults).

## Notes / not done
- Claim happens only on load (`loadGameFromUrl`) and tab return; a new character has no rates so gets nothing.
- Boss name uses `currentBossLevel ?? player.level` via `bossZoneForMilestone`.
- Negative sample deltas (spending gold, rebirth) clamp to 0, which slightly under-reads gold rate; EMA smooths it.
- Tooltip focus rect is set on any document focusin; the next mousemove overrides it.
- No manual browser check of the modal visuals; app.module untouched (markup lives in app.component, uses DecimalPipe).
- The `lastSeen` in a save is the save time (Date.now at createSaveData).

## Test state
- `npx ng test --watch=false --browsers=ChromeHeadless`: 1173 of 1173 pass. `npx ng build`: see final report.
