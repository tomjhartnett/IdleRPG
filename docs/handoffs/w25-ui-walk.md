# w25 UI walk (fu-106): NOT DONE (blocked four times; fourth refusal 2026-12-07: "pool full, retry in ~30s: The desktop is lagging (CPU 100% over 90%)", same launch command, no retry)

Third attempt stopped at the dev-server launch by the guard (hook on the Bash tool):
"pool full, retry in ~40s: this project's share is 1 of 4 (priority 18)"
Command: node "C:/Users/tomjh/AppData/Local/jarvis/app/scripts/hidden-launch.mjs" -- npx.cmd ng serve --port 4300
(Earlier attempts: "pool full ... desktop is lagging (station loop p99 153 ms over 100 ms)".)

Built: docs/audit/2026-12/BROWSER.md with item 1 only (coverage: fixed; 396 s, 1483 pass / 47 skip, 85.12/74.35/82.72/87.49).
Not done: Part A items 2-10, all of Part B (dc-2 tutorials, fu-102 tier copy, fu-103 equip cue, lazy tutorial highlight). No server, no browser, no screenshots, no console errors seen.
Notes for re-brief: helpers in e2e/helpers.ts (newGame, skipTutorials, setSpeed, unlockAllFeatures). Start a tutorial with ng.getComponent(app-root).tutorialService.startTutorial(id); ids in tutorial.service.ts: research-unlock, bestiary-intro, awakening-unlock, sets-1. Spy audio by wrapping audioService.cue (combat-page.component.ts:165 calls cue('equip')) and the event path audio.service.ts:117. Re-brief when the pool has a free slot.
Files touched outside my paths: none. Test state: nothing run.
Note: the lane's shell started in slot-6, not slot-4; all writes used absolute slot-4 paths.
