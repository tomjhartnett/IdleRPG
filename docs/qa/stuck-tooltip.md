# Stuck item tooltip: done check

Goal: [[IdleRPG:g-stuck-tooltip]]

## Cause
A mouse click leaves DOM focus on the reward item-box / inventory slot. On window blur and refocus the browser re-fires `focusin` there, and the tooltip reopened with no hover and followed the mouse. No blur handler existed, and earlier fixes (fu-46, fu-63, fu-64) only covered pointer leave and DOM changes.
Fix (tt-2..tt-5): show on focusin only when `:focus-visible`, clear on window blur, and clear when the reward box goes away (playerCurrentHP path).

## Result
- Base e29d9c5: 3 failed ((a) reward box, (b) inventory slot, (d) box removed under a still pointer), 1 passed ((c) pointer leaving window, guard).
- Head cc337e8 (wave/w12): 4 passed.
- Command: `E2E_PORT=4612 npx playwright test -c e2e/playwright.config.ts stuck-tooltip --project=1920x1080 --retries=0 --reporter=line`
- Full e2e at cc337e8: EXIT 0 (count not recorded; PM reruns at the final head).

## Shots (before e29d9c5 | after cc337e8), taken after refocus with the pointer on empty space
| Case | Before | After |
| --- | --- | --- |
| (a) reward box | ![](stuck-tooltip/before-reward-box.png) | ![](stuck-tooltip/after-reward-box.png) |
| (b) inventory slot | ![](stuck-tooltip/before-inventory-slot.png) | ![](stuck-tooltip/after-inventory-slot.png) |

Shots come from a scratch copy of the spec with a `page.screenshot` after the refocus step; the committed spec is unchanged.

## Shot check
- before-reward-box: stuck "Reward Blade Zq" tooltip at the bottom right with nothing hovered. Expected (the bug).
- before-inventory-slot: stuck "Second Item Zq" tooltip over the bottom right, covering the achievement toast. Expected (the bug); the overlap is the tooltip.
- after-reward-box: no tooltip; reward panel intact. Nothing wrong.
- after-inventory-slot: no tooltip. Nothing wrong. "Item comparisons will appear here after combat" is the normal empty state.
- Runs are random (different gear/levels per shot); not an issue.
