# Lane P1 playwright handoff

## Run
- `npm run e2e` (starts `ng serve --port 4500` itself, headless installed Chrome, 3 viewports, ~3 min). Report: `e2e/report`, failure PNGs: `e2e/test-results` (both git-ignored).
- Filter: `npx playwright test -c e2e/playwright.config.ts -g "layout shift" --project=1366x768`.
- Re-capture master baseline: in slot-7 on master `npx ng serve --port 4501`, then `node e2e/capture-baseline.mjs`.
- Files: `e2e/{playwright.config.ts,helpers.ts,layout.spec.ts,capture-baseline.mjs,tsconfig.json}`, `e2e/baseline/*.png|json`.
- Gate: `ng build` ok, `ng test` 1298 SUCCESS (Karma only sees src/).

## Result on claude/overhaul: 27 failed, 9 passed (of 36)
| Test | 1920x1080 | 1366x768 | 1280x720 | Why |
|---|---|---|---|---|
| no page scroll, combat in combat | F | F | F | scrollHeight 1174 / 1142 / 1104 vs viewport |
| no page scroll, out of combat | F | F | F | 1240 / 1131 / 1294 |
| Bestiary, Sets | F | F | F | scrollHeight 2.5k-4.8k |
| Research | pass | F | F | 877 at 768/720 |
| Journal, Skills | pass | pass | F | 1280x720 only (752+) |
| images not cut off | pass | F | F | hero portrait y -127..66 (above viewport); not at 1080 |
| layout shift | F | F | F | prize panel (.left-panel) appears/disappears; stats/inventory/combatArea shift by 10-270px (x of combat area 598 vs 864) and h 979..1006 |
| combat log fixed height | F | F | F | `.combat-log` overflow-y is visible (no internal scroll) |
| placement vs master | F | F | F | stats h 1006 vs 608-656 (y -237 = scrolled up); inventory 234w vs 164; combat area wider; portraits 200px vs 100; log 616x24 vs 155x264 |
| quest/goal text readable | pass | pass | pass | passes on a fresh game (next-goal text present); not stressed with long bounty text |

Screenshots for the main session: `C:/Users/tomjh/WebstormProjects/IdleRPG/.claude/worktrees/p1-shots/` (noscroll-incombat-1366, shift-1366, images-cutoff-1366, placement-1366, master-1366-incombat).

## Master region rects (1366x768, in combat)
header 0,0 1366x66; stats 16,82 300x656; inventory 332,82 164x656; prize(.left-panel) 528,98 320x616; combatArea 864,98 500x438; player portrait 893,153 100x100; monster portrait 1235,193 100x100; combat log (.attack-section) 1037,100 155x276. All viewports in `e2e/baseline/master-rects.json` (keys 1920x1080, 1366x768, 1280x720; `rects` and `rectsOutOfCombat`). Master layout is 3 columns that fill the viewport, no page scroll. Master has no next-goal or encounter panel.

## Tolerances
- Page scroll: +1px. Layout shift: 2px on x/y/w/h, and a region must be present in every sample. Placement: 15% of viewport width for x/w, 15% of height for y/h; prize skipped if absent in-combat.
- Contrast 4.5:1, font >= 12px, text inside viewport or titled if clipped. Image: within viewport and clipping ancestors, object-fit contain/scale-down or aspect within 2%.

## Notes
- Placement test uses the combat log `.combat-log` (new) vs `.attack-section` (master): they differ in shape on purpose; consider relaxing log once the design is set.
- Out-of-combat state in tests is reached at 5x (`won`/`awaitingLoot`); class is index 0.
- Issues: none. Outside my paths: package.json/package-lock.json/.gitignore edits (devDependency, `e2e` script).
