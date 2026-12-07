# w25 UI walk (fu-106): NOT STARTED

Blocked at the dev-server launch by the guard: "pool full, retry in ~30s: The desktop is lagging (station loop p99 164 ms over 100 ms) ... heavy lease waits for the hold to clear."

Nothing run: no dev server, no browser, no screenshots. BROWSER.md not written.

Findings from reading (for the re-brief):
- Item 1 of VERIFY "Needs browser" is already done (fu-101): 396 s, no disconnect, 1483 passed / 47 skipped, coverage 85.12 / 74.35 / 82.72 / 87.49.
- Research tutorial: triggerLevel 150; awakening: triggerLevel 350; both navigate via pageNavigationSubject. startTutorial(id) is callable via window.ng.getComponent(app-root).tutorialService.
- Equip cue: combat-page.component.ts:165 `audio.cue('equip')`; auto-equip via audio.service.ts lootCue (outcome 'equipped'). Spy by wrapping audio.cue / audio.play via ng.getComponent.
- Helpers: e2e/helpers.ts (newGame, skipTutorials, unlockAllFeatures, disableTutorials).
Resume: relaunch the lane once the lag hold clears.
