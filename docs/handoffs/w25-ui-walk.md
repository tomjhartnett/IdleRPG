# w25 UI walk (fu-106): mostly done; one rerun refused by the guard

Headless chromium, dev server :4300, fresh saves, features unlocked via FeatureUnlockService. No console or page errors in any run. Shots: docs/audit/2026-12/shots/.

## fu-103 equip cue: worked
Spied AudioService.play/cue. Auto-equip: `play:equip` fired once on an "Equipped" feed row (no loot cue for it). Manual Equip: `cue:equip` then `play:equip`. Same at 1366 and 1920.

## fu-102 tier copy: worked
Badge STANDARD, tooltip "About your level." (strength only). Seen at both sizes. Shot: fu102-encounter-1920.png (not opened; at 1366 the odds chip "Favored" sat beside it).

## dc-2 tutorials: worked (1920), 1366 partly
1920: research-unlock 2 steps (header button, then `[data-tutorial=research-upgrades]` on the Research page): spotlight rect matched the target. Shot: w25-research-unlock-2-1920.png (opened, correct). Awakening-unlock 2 steps work; 1366 shot w25-awakening-unlock-2-1366.png (opened): spotlight frames the relic grid, tooltip left. At 1366 the first three tutorials returned no overlay (timing after skipAll; not a proven bug). sets-1 needs a boss summary and was not reachable.
## Lazy page highlight: worked
bestiary-intro step 2 targets `[data-tutorial=bestiary-help]` on the lazily loaded Bestiary page: spotlight (537,166,1350x42) exactly on "How it works". Shot: w25-bestiary-intro-2-1920.png (opened).

## Bugs and critique, ranked
1. Header shows Combat as the active page while a tutorial has navigated to Research, Bestiary or Relics (seen in all three cited shots). Set the active nav state when the tutorial navigates.
2. Combat screen overlaps at 1366x768: toast over enemy level/odds, advisor over Risk policy, boss banner over monster name (i141-items.png). Stack toasts above the right column or move the advisor into the flow.
3. Tutorial tooltips use the same 420 px box on a 1920 wide page and cover the content they describe (Research step 1 sits over the "How it works" text); place them beside the target.
4. Tier copy: tooltip only on hover, not on keyboard focus (title attribute). Use the tooltip component.
5. Sets help is collapsed by default; the missing-tile and rarity help are not seen unless expanded.
6. Accessibility: Skip All, Skip Tutorial and Next have low contrast grey text on dark panel; Enter/Esc hint badges are good.

## Not done / refused
A rerun at 1366 (research, bestiary, sets-1 tutorials, skill bar with 3 ranks bought, 4 skills) was refused by the guard: "File guard: The lane may not run a command that reads C:/Users/tomjh/AppData/Local/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell.exe (a script too large to check for database access). These paths are protected for every station session". The same executable path had worked in earlier calls (chromium-1140 required by Playwright is not installed; used 1255 via executablePath). Script copies in %TEMP%/fu106.
Test state: no repo tests run; no source changed. Files touched outside my paths: none.
