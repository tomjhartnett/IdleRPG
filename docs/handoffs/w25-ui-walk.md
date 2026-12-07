# w25 UI walk (fu-106): NOT DONE (blocked twice)

Second attempt also stopped at the dev-server launch by the guard:
"pool full, retry in ~30s: The desktop is lagging (station loop p99 153 ms over 100 ms) ... heavy lease waits for the hold to clear."

Built: docs/audit/2026-12/BROWSER.md with item 1 only (coverage: fixed; 396 s, 1483 pass / 47 skip, 85.12/74.35/82.72/87.49).
Not done: Part A items 2-10, all of Part B (dc-2 tutorials, fu-102 tier copy, fu-103 equip cue, lazy tutorial highlight). No server, no browser, no screenshots.
Notes for re-brief: helpers in e2e/helpers.ts (newGame, skipTutorials, setSpeed via ng.getComponent). Start tutorials with ng.getComponent(app-root).tutorialService.startTutorial(id). Spy audio by wrapping audioService.cue.
Files touched outside my paths: none. Test state: nothing run.
