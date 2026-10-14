# unlock-mechanics handoff (lane/unlock-mechanics)

Built
- Gate: PrestigeService (paragon), RelicManagerService (awakening), SetMasteryService (setMastery) read FeatureUnlockService
  via `inject()` in a try/catch field. Plain `new X()` outside DI (old specs) = no gate (unlocked). Real app uses DI.
- Paragon (800): `absorbOverflow` does nothing while locked, so pool XP stays; converts on the next addXp or after
  loadSaveData (which now calls absorbOverflow). Existing paragon level/xp/spent kept and applied. Getters
  `paragonUnlocked`, `paragonUnlockLevel`; prestige page shows "Paragon unlocks at level N" (data-testid paragon-locked).
- Awakening (400): `awaken`/`canAwaken` return false while locked; materials still accrue; stars kept. Relic page hides
  the awaken button and shows a note (data-testid awaken-locked). Getters `awakeningUnlocked`, `awakeningUnlockLevel`.
- Set mastery + Ancient (300): `SetMasteryService.onKill` returns early while locked (levels kept and still published).
  `chooseSetRoll(..., rng, allowAncient = true)`: with allowAncient false and every piece owned it returns null, so the
  roll button is disabled and no tokens are spent (fallback chosen: no roll, because no normal piece exists to give).
  While pieces are unowned the roll is unchanged. set-conversion passes `mastery.unlocked`; shows a note per set
  (data-testid mastery-locked). Getters `unlocked`, `unlockLevel` on SetMasteryService.
- Specs: new locked/unlocked/kept-progress tests in prestige, relic-manager, set-mastery (incl. chooseSetRoll) specs;
  DI-based prestige/relic specs call `unlockAll()` in beforeEach.

Tests: 6 targeted specs, 88 pass; `ng build --configuration development` compiles.
Files outside my paths: none. Not done: component-level specs for the locked notes; sim/header untouched.
