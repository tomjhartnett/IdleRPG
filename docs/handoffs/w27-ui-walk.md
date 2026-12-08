# w27 UI walk + critique (1366x768 and 1920x1080), real Chrome headless, dev server :4301

Branch w27/walk. Scripts: Temp/w27walk/walk.mjs (tutorials, combat, run at both sizes) and a11y.mjs (DOM-based a11y, 1366). Shots: docs/audit/2026-12/shots/w27-*-<1366|1920>.png (+ .review.png half scale). Console and page errors over all runs: none.

## Verdicts
- fu-113 (tutorial starts on its page): WORKS at 1366 and 1920. All seven tutorials (research, bestiary, relics, prestige, set-items, smithing, awakening) made the matching header button active.
- fu-114 (card clear of target): WORKS. Research steps 1-2, Bestiary steps 1-2 and prestige/smithing/awakening steps at both sizes: card never overlaps its target, except Relics step 1 at 1366 (card 185-605 x 329-551 inside target 536-1326? the target rect starts at x536, card ends x605: overlaps 69 px, "Equip a Relic"; partly). Step-0 cards sit over the header and cover 2-5 neighbouring header buttons (known fu-128). Shots: w27-tut-research-unlock-s0/s1, w27-tut-bestiary-intro-s0/s1 at both sizes.
- fu-115 (toast + banner): WORKS for the listed panels. Toast (bottom right) and forced fx banner overlap no player-stats, drops, log or monster box at either size (overlap probe hits: none). Partly otherwise: at 1366 the banner sits over the filter row label ("Auto-..." hidden, fu-129 known) and the toast covers the lower-right of the risk/enemy panel text (not a listed panel). At 1920 the banner spans the whole combat-display width and hides the filter row (Prioritise/DPS/Tank). Shots: w27-combat-banner, -toast, -toast-banner.
- dc-10/fu-120 at 1366 (Playwright 1.48 has no ariaSnapshot, so role/name/state were read from the DOM):
  - Relic cards: div role=button tabindex=0, name = full text ("Equipped, slot 1Totem of Precision Lvl 10/10"), no nested interactive, each a Tab stop. Enter changes state; Space does not scroll (scrollTop 0). WORKS.
  - Prestige path cards: 5 role=button tabindex=0 tab stops, then "Show stats". Space on a card opens the path (9 option cards appear). Tab order fine. Cards contain no nested button (the "Unlock Next" button is a sibling). WORKS. Options all locked in the fresh save (aria-disabled set in template, 9/9 .option.locked); key test on a locked or unlocked option card not run (Playwright focus on the card timed out in the second run; verified by direct dispatch only for the path card). PARTLY for option cards.
  - Set-conversion: tablist with two role=tab buttons; set headers role=button; Enter expands, Space collapses, no scroll. WORKS.
  - Rebirth preview: role=dialog, aria-modal=true, labelled rebirth-title; backdrop aria-hidden=true, no tabindex; Tab cycles Not yet / Reforge only; Esc closes. WORKS.

## Critique, ranked
1. fx banner covers the filter-row controls at 1366 and 1920 (fu-129 known): anchor it to the top of the monster/log row or reserve a banner strip above the filter row; at 1920 it also stretches the full width, give it max-width.
2. Unlock toast overlaps the bottom-right of the risk/enemy panel (1366) and stays until dismissed: lift it above the panel row or let it auto-dismiss at ~6 s; make its close X a visible dark-on-light glyph (low-contrast white square).
3. Header tutorial cards cover 2-5 header buttons (fu-128 known): place the card below the header (top ~64 px) pointing up at the target instead of at top 8.
4. Relics tutorial step 1 at 1366 overlaps its own target by 69 px: nudge the card left or set side to left with a smaller width.
5. Disabled Research "Upgrade" buttons and credits text read as near-invisible (grey on dark, step 2 of the research tutorial): raise disabled contrast to >= 3:1.
6. Tutorial footer at 1920: Finish wraps onto its own line under Skip All; give the action row flex-wrap with a fixed order so Primary is on the right of the same row.
7. Role=button cards have no visible focus ring in screenshots of the tab test (not checked pixel-wise): add :focus-visible outlines on .relic-select, .path-select, .option, .set-toggle.
8. Card split pointer cursor (fu-127 known): set cursor:pointer only on the interactive half, or make the whole card the button.
9. Page tab order starts through 11 header stops plus the paper-doll slots (div.slot role=img, tab stop) on every page: skip-link to main, and drop tabindex from non-interactive slots.
10. "Fast (dev)" checkbox and "Lv N gold" strings show in the production header at 1366-1920: hide dev controls behind a flag.

## Not done / notes
- Option card Enter/Space (locked and unlocked) not exercised by Playwright (needs XP; focus timed out).
- Banner critique relies on forced show(); real level-up timing not observed.
Files touched outside my paths: none. Server stopped by pid. Test state: gate and Karma not run.
