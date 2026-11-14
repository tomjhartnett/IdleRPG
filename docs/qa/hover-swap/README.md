# Hover swap done check (hs-1)

An item swapped or dropped under the pointer clears the tooltip.

## Result
- Before 96191cf: `hover-tooltip inventory-tooltip` 2 passed; sweep cases 09, 10, 14: 3 passed.
- After 4f7ec1f: `hover-tooltip inventory-tooltip` 2 passed; sweep cases 09, 10, 14: 3 passed.
- Commands: `E2E_PORT=4516 npx playwright test -c e2e/playwright.config.ts hover-tooltip inventory-tooltip --project=1920x1080 --retries=0 --reporter=line` and `... hover-sweep -g "(09|10|14) " ...`
- Note: these cases already passed at the before commit, so they guard the behaviour (no regression) rather than show a fix.

## Shots (hovered Chest slot emptied under the pointer, 1920x1080)
| Before 96191cf | After 4f7ec1f |
| --- | --- |
| ![](../hover-focus/before-swap-slot-emptied.png) | ![](../hover-focus/after-swap-slot-emptied.png) |

Shot check: both show the Chest slot empty and no tooltip (visible tooltips = 0 in both). The pair is identical in outcome, as expected from the results above. Shots live in ../hover-focus/ with the script shots.spec.ts.
