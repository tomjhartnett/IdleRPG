# Handoff: lane/advisor (patches D, F, G), service side only

## Built
- `WallAdvisorService` (`wall-advisor.service.ts`): `advice$: BehaviorSubject<WallAdvice|null>` (+ `advice` getter, `clear()`).
  Fires on the 3rd consecutive death on one boss gate (`WALL_ATTEMPTS`); count restarts on a different gate; cleared on
  bossClear/rebirth. `WallAdvice = {gateLevel, bossName, attempts, cause:{monsterDps, playerEhp, counterAffixes[]}, options[]}`,
  option `{kind:'reforge'|'research'|'smithing'|'safer-policy', label, detail, score}` sorted by score. Unaffordable/locked
  options are omitted; Safe policy omits `safer-policy`. Pure `rankAdviceOptions(AdviceInputs)` exported.
  The card's one-click actions are the UI lane's: reforge = existing rebirth flow, research = `pms.purchaseResearchUpgrade(key)`
  (key is `defensiveTraining`, else `combatMastery`), smithing = smithing component, policy = `encounterService.setPolicy('Safe')`.
  The service must be injected somewhere at startup (e.g. the combat page or AppModule constructor) or it never subscribes.
- `RecordsService` (`records.service.ts`): fields `highestLevel, highestReforgeRank, bestBossSeconds{level:s},
  longestWinStreak, winStreak, totalKills, playSeconds`; `changed$`; `vsBest(level) -> {level, recordSeconds, currentSeconds,
  delta}` (delta = record - current, positive = ahead; null if either missing; current = this run's clear time, reset on
  rebirth); `serialize()/restore(data|undefined)/reset()`. Also needs one eager injection.
- `AchievementService`: `selectedTitle: string|null`, `setTitle(title|null): boolean` (false if locked), `availableTitles()`;
  persisted in existing serialize/restore (dropped on restore if no longer unlocked); cleared by reset().
- `RunHistoryService.totalSeconds` getter added (used for records play time).

## Game-save lines (game-save.service.ts is not mine)
- In the save build next to `achievements: this.achievementService.serialize()` (line ~232): add `records: this.recordsService.serialize(),`
  inside `retention` (same object as bounties/achievements). Inject `RecordsService` in the constructor.
- Restore, next to `this.achievementService.restore(extra.retention?.achievements)` (~356): `this.recordsService.restore(extra.retention?.records);`
- New game, next to `this.achievementService.reset()` (~143): `this.recordsService.reset();`
- Old saves restore to defaults (restore(undefined) resets).

## UI to build
Advisor card from `advice$`; Journal Records tab from RecordsService + `vsBest(bossLevel)` on boss clear banner; title picker
(`availableTitles()`, `setTitle`) and show `selectedTitle` in combat-display.

## Files touched outside my paths
None (only the allowed services/specs; run-history.service.ts got `totalSeconds`).

## Test state
`npx ng test --watch=false`: 1241 of 1241 SUCCESS. `npx ng build`: succeeds; only the existing bundle-budget warning.
