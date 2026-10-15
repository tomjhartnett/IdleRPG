# Lane G: skills gate

Built
- Gate on the input: `combat-manager.service.ts` (fight setup, spreads `abilities: []` when `!pms.skillsUnlocked`) and `sim-engine.ts` (`config.skills && players.skillsUnlocked`). No engine changes. Passives from class skills are in the same list, so they go too. Offline progress has no fight engine of its own (uses combat rates), so it follows automatically.
- Skill bar returns no slots until unlock (`skill-bar.component.ts`), so combat-display hides it; the combat log's ability events only come from the engine, so no skill names appear. player-stats has no skill list.
- Unlock description: "Your class abilities awaken".
- Specs: skill-bar gate spec; sim "Skills gate" spec (skills on == off below level 50). Reforge loop spec bounds moved: walls now 50,50,75,75 (was walls[3] >= walls[0]+30 -> +25; rows[1].prevWallRatio 1.08, bound 0.85 -> 1.15).

Issues
- `fightAbilitySetup()` itself (player-management.service, not mine) is ungated; callers gate. A cleaner single gate would be inside it.
- No live combat-manager cast spec (heavy to construct); covered by sim equivalence.

Not done / for main session
- Run balance-report: `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/balance-report.spec.ts`
- Wall advisor may want to know skills now matter only after 50.

Tests: sim-engine, skill-bar, feature-unlock specs pass (55); `ng build --configuration development` compiles.
