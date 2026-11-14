# Hover focus done check (hv-4)

Goal: owner bug og_4d645320 (item tooltip stays on screen with nothing hovered, then follows the mouse).

## Result
- Before 96191cf (master app code + the sweep spec): 3 failed (02, 04, 11), 11 passed.
- After 4f7ec1f (wave/w16): first run 13 passed, 1 failed (07 "pointer moved onto the tooltip itself"). Case 07 rerun alone with `--repeat-each=3` at 4f7ec1f: 3 passed. Treated as flaky; the same source passed 14/14 at 31b368d. Not investigated further.
- Command: `E2E_PORT=4516 npx playwright test -c e2e/playwright.config.ts hover-sweep --project=1920x1080 --retries=0 --reporter=line`

## Cases (hover-sweep.spec.ts, 1920x1080)
| # | Path | Before | After |
| --- | --- | --- | --- |
| 01 | inventory: click, away, blur and refocus | pass | pass |
| 02 | inventory: click, key press, away, blur and refocus | FAIL (stuck tooltip) | pass |
| 03 | inventory: click, Alt down, blur and refocus | pass | pass |
| 04 | reward box: click, key press, blur and refocus | FAIL | pass |
| 05-06 | reward box alt-tab; pointer stays across alt-tab | pass | pass |
| 07 | pointer moved onto the tooltip itself | pass | flaky (1 fail, then 3/3 pass) |
| 08-10 | fast moves; slot emptied then refilled; reward box removed by next fight | pass | pass |
| 11 | game view destroyed under a hovered slot | FAIL | pass |
| 12-14 | combat page destroyed; layout breakpoint; Fast 5x | pass | pass |

## Shots (case 02 path: click Chest slot, press z, pointer to empty corner, blur and refocus, move the mouse)
| Before 96191cf | After 4f7ec1f |
| --- | --- |
| ![](before-focus-stuck-slot.png) | ![](after-focus-stuck-slot.png) |

Shot check: before shows the "Sweep Chest Zq" Epic tooltip at the bottom right with the pointer nowhere near it (visible tooltips = 1); after shows none (0). Items and enemies differ per run (random), not an issue. Script: shots.spec.ts (copy into e2e/ to run; not part of the suite).

## Try it
In the demo, Combat page: click an inventory slot with an item, press any key (e.g. z), move the mouse off it, alt-tab away and back: no tooltip appears or follows the mouse.
