# Lane P4 ui-cleanup (branch lane/ui-cleanup, base 282e345)
## Built
- Loot reveal moved from the combat card to an absolute overlay at the top of the prize column (combat-page), shown only while combat is active; log no longer covered.
- Prize placeholder already present; verified in screenshot (centred, italic, muted), column size fixed.
- Loot feed and jackpot icons go through assetUrl(); spec added (gen/ and legacy names).
- Achievement toast and feature-unlock notification moved to bottom-right (12px), over the encounter panel's lower edge.
- Long-bounty e2e: failure was a late tutorial overlay intercepting the Journal click (flaky), not header width; test now calls skipTutorials first.
- New e2e "images all load on the combat screen" (naturalWidth > 0).
## Test state (targeted only, per owner)
- ng build ok; unit specs for loot-feed, combat-page, combat-display, feature-unlock pass; e2e 1366: long bounty, images x2, layout shift, log height pass.
## Not run
- Full e2e (3 viewports), full ng test, npm run smoke. Toast position not checked at 1920/1280.
- After-shots: .claude/worktrees/p4-shots/after-1366x768-{incombat,outofcombat}.png
