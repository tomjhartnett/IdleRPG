# unlock-core handoff (lane/unlock-core)

Built
- `FeatureUnlocks` = bestiary, relics, skills, smithing, research, prestige, setMastery, awakening, paragon (no `sets`).
- Levels: bestiary 10, relics 25, skills 50, smithing 100, research 150, prestige 200, setMastery 300 ("Set Mastery"),
  awakening 400 ("Relic Awakening"), paragon 800.
- API: `isUnlocked`, `getUnlockLevel`, `getFeatureInfo`, `checkAndUnlock(level)` (notifies), `syncToPeak(peak)` (silent,
  no recentlyUnlocked), `unlockAll`, `resetUnlocks`, `getSaveData`, `loadSaveData` (extra keys ignored, missing = false,
  true stays true).
- PlayerManagementService getters: smithing/relics/prestige (existing, with setters) + skillsUnlocked, bestiaryUnlocked,
  researchUnlocked, setMasteryUnlocked, awakeningUnlocked, paragonUnlocked. `unlock$` now emits any `keyof FeatureUnlocks`
  (no consumers outside specs). checkUnlocks passes max(level, peakLevel).
- Lifetime peak: `player.peakLevel` is lifetime (bumped in Player.addExp before onLevelUp; kept across rebirth).
  combat-manager onLevelUp passes max(newLevel, player.peakLevel).
- GameSaveService: after load (after records restore) `syncToPeak(max(player level/peak, runHistory.bestPeakLevel,
  runHistory.currentPeak, records.highestLevel))`. Silent. Peak 380 save -> through setMastery on; awakening/paragon locked.
- Tutorials: smithing 100, relics 25, prestige 200 (combat-manager onLevelUp + tutorial.service triggerLevel);
  class-skills event tutorial min level 50, bestiary-intro min 10. set-items-first (25) untouched (sets always on).
- No `sets` flag references remained in dev page (none existed).

Specs: feature-unlock rewritten (incl. migration: old `sets` key, smithing true, peak 380, no notification); tutorial,
player-management-progression updated. Targeted runs all green; `ng build --configuration development` compiles.

Left for other lanes: header gating (Skills/Bestiary/Research buttons), next-goal advisor (generic over keys, works as is),
mechanic gating, sim. Note header.component.html still has the Item Sets button ungated (correct).
Not done: a GameSaveService-level load spec for the migration (service-level only).
