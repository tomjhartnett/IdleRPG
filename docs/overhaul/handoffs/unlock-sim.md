# unlock-sim handoff (lane/unlock-sim)

Built (src/app/simulation only)
- sim-engine.ts: spending/effects follow the real FeatureUnlockService flags (sim's PlayerManagementService owns a fresh
  service; checkUnlocks uses max(level, lifetime peakLevel), peak survives upgradeWeapon/rebirth as in the game).
  - smithing spend gated on smithingUnlocked (100), research spend on researchUnlocked (150).
  - skill points: autoSpendSkillPoints only once skillsUnlocked (50); points bank, then spend in one burst.
  - relics: relic exp/crit/speed/xp bonuses are 0 and relic exp does not accrue before relicsUnlocked (25).
  - "Smithing unlocks at level N" warning reads the level from FeatureUnlockService.
  - New SimResult.firstSkillSpendLevel (sim-types.ts).
- Not modelled in the sim (so nothing to gate): prestige spending, set mastery, awakening, paragon. prestige.addXp still
  accrues (it is only XP, no spend). Rebirth (weapon reforge) is not behind the prestige flag in the game, so ungated.
- sim-engine.spec.ts: research-credit test now asserts credits bank and nothing is bought in a short run; new
  'Unlock ladder' specs (no smithing/research/skill spend below unlock; first spends >= unlock levels); rank-0 wall
  comment updated.

Measured (reforgeLoop seeds 1-5, 4 ranks): walls 50/125/150/150 (before: ~75-100 rank 0). classParity walls 50/50/50.
Rank-0 wall = the level-50 boss gate: no skills/smithing/relic-power yet. Class parity looks flat because all stall at 50.

Test state: sim-engine.spec.ts 39/39 green (~40s); ng build --configuration development compiles.
Not run (long): balance-report.spec.ts. Command for main session (background):
  npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/balance-report.spec.ts > balance.log 2>&1
Read: REFORGE LOOP table (wall per rank, % of fights to old wall), CLASS PARITY (walls, fights to 60),
economy curve (smithing/gold spend now starts at 100), and warnings (expect no spurious "Gold sink unused" at low level).
Files touched outside my paths: none.
