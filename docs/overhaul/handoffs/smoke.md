# Lane W3-E smoke

Built: `npm run smoke` (`tools/smoke/run.mjs`, README beside it). ng serve + headless Chrome over CDP, no deps.
Covers menu, new game, class, skip tutorials, 5x, 30 s play, level rose, 1400/400 overflow, nav pages, reload persist,
menu slot card (level + kills), console errors/exceptions. Screenshots in `tools/smoke/out/` (git-ignored).

Test state: `npx ng build` passes; `npm run smoke` passed 3 of 3 runs (about 2 min each; level 2 -> 6 at 5x in 30 s).

Gotchas found: Skip All uses `confirm()`, which blocks CDP unless the dialog is accepted (handled).
Combat pauses on each loot prize until Equip/Discard is clicked, so the play loop clicks Equip.
Mobile emulation inflates innerWidth, so measuring uses mobile:false.

App bugs found (not fixed, not my paths):
1. TODO: at 400 px wide the page overflows horizontally: scrollWidth 582 vs innerWidth 400 on the combat page
   (screenshot `06-combat-400.png`; at 400 px the combat panel is also pushed off below the stats). Reported as KNOWN;
   `--strict` makes it fail.
2. Header nav at 1400 px: the icon buttons and labels overlap ("Com Bestiar Sets Resea Journal" drawn on top of each
   other; `03-game-start.png`). Visual only, not asserted.
3. At 1400 px the enemy card in the combat display is clipped on the right edge (name and HP cut off). Visual only.

Allow-list: only `Failed to load resource` console messages. No console errors or exceptions seen in any run.
Files touched outside my paths: none.
Not done: Relics/Prestige/Smithing pages are only visited when unlocked (Smithing was, at level 5).
