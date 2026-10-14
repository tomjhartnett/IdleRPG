# L4 ui-hygiene handoff (branch lane/ui-hygiene, base f2054ff)

## Built
- `src/app/pipes/`: `compactNumber` pipe (+ `compactNumber()` fn), `rarity.ts` helpers, `rarityLabel`/`rarityColor` pipes; all declared in app.module. Specs in compact-number.pipe.spec.ts.
- styles.css: `--rarity-*` tokens; Set = teal `--rarity-set`/`--set`; Legendary = gold (no longer the warning orange). Global <900px stacking rules with 16px gutter.
- Tooltip and loot prompt print the rarity NAME in colour (Set items read "Set (Epic)" etc.), plus item level.
- Inventory: ngFor over slot names, ghost label on empty slots, alt text ("Empty Head slot"), tabindex=0, mouseenter + focusin/focusout everywhere.
- Loot prompt: name, rarity label, ilvl, stat deltas, discard sub-label; tooltip offset up-left so buttons stay clear.
- Item filter: DPS/Tank/Balanced presets (Custom is derived from the weights), weights in a collapsed Advanced `<details>`, clearer checkbox labels, stray br removed. Uses ItemFilterService.setWeights only.
- Player stats grouped Progress/Offense/Defense, XP bar, guarded attSpd/DPS, crit/dodge/DR to 1 decimal. Note: DPS is now (min+max)/attSpd as before (unchanged formula), only guarded.
- Header: text labels + title on every nav button, level / compact gold / research credits, research flash when credits >= cheapest `getResearchUpgradeCost`; removed Logout and "Welcome, Hero". Auto / Fast / Percents controls untouched.
- `/dev` route only exists when `!environment.production`. `tabs` component deleted and undeclared.

## Needed in files I do not own
- app.component.ts `handleRouteChange` still shows the dev page for any `/dev` URL: guard with `!environment.production`. main-menu.html:5-7 Dev Tools button should be `*ngIf="!environment.production"`.
- `Item.color` (item.model.ts:105) still returns hot pink for set items and old rarity hexes; inventory-slot border and other screens use it. Switch it to the `--rarity-*` tokens (or `rarityColor`) for consistency. combat-display, smithing, bestiary still print raw numbers: use `| compactNumber` (pipe is app-module-wide).
- Tooltip from keyboard focus uses the last known mouseX/Y (app.component owns the global tooltip); position it from the slot's bounding rect on focus.
- Add `CompactNumberPipe` to declarations in any other spec that renders player-stats, header, tooltip or rebirth-preview with real templates.

## Not done
- No contrast measurement; responsive rules are global and guessed class names (combat-page CSS untouched, as asked), so check combat-page at 800px in a browser.
- No specs for item-filter presets, player-stats grouping or the research badge (only header text/level/gold, inventory-slot ghost label, pipe, rarity helpers).

## Test state
Full `npx ng test --watch=false --browsers=ChromeHeadless`: 1274 of 1274 SUCCESS. `npx ng build`: see commit message / passes (no errors).
