# Lane P2 layout-combat handoff (branch lane/layout-combat, base 05f6423)

## Built
- App shell: `.game-container` is 100vh flex column (header, then `.columns` flex 1, min-height 0, overflow hidden). Stats (300w) and inventory (two slot columns, ~172w) fill the content height and scroll inside; `.rest` is 100% high, overflow hidden. Works whatever the header height is (64 or 66). Stacks and scrolls at <=1100px.
- Combat page: grid `320px | 1fr`. `.left-panel` (prize column) is always rendered: comparison or the "Item comparisons will appear here" placeholder (now also shown while a reward waits during combat), Recent drops underneath (fixed 240px, list scrolls, jackpot floats).
- Combat column: speed row (30px, vs-best chip inline) | combat card | encounter region (rest, scrolls inside). Wall advisor floats over the encounter region.
- Combat card: player | log | monster, fixed 214px (280px when viewport height >= 900). Portraits 100x100 `object-fit: contain` with rarity frame; names in a fixed 40px head block; log is column-reverse with internal scroll (newest pinned at bottom). Gate banner, loot reveal (over top of log column), fx banner and recovery overlay are absolute. Item filter compact in a fixed 140/150px region.
- Hit shake on portraits replaced by a brightness flash (translate moved the portrait 5px and failed the shift test).
- Specs: combat-display (log order, fixed name head), combat-page (prize column always present).

## Test state
- `npm run e2e`: 36/36 passed (all 3 viewports, includes P3's page tests on this branch). Re-run at 1366 after the last change: 12/12.
- Level-55k probe (huge exp via combatManagerService player.addExp): no page scroll on Combat, Journal, Bestiary, Skills, Sets, Research at 1366 and 1280; stats scroll inside.
- `npx ng test --watch=false`: 1301 SUCCESS. `npx ng build`: ok (CSS budget warnings only, as before).
- After-shots: `.claude/worktrees/p2-shots/after-{1366x768-incombat,1366x768-outofcombat,1920x1080-incombat}.png`.

## Issues
- Loot-feed and jackpot item icons render as broken images (iconPath points at missing files?); not layout, not fixed.
- The feature-unlock and achievement toasts overlap the monster card (not my paths).
- Prize column is tall and mostly empty when idle, as on master.

## Files touched outside my paths
- `combat-fx/floating-text` is inside combat-fx (allowed). None outside.

## Not done
- No spec for player-info-panel placeholder condition (no spec file exists).
