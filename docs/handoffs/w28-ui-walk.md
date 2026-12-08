# w28 UI walk (fu-127, fu-128, fu-129), Chrome headless, dev server :4302
Scripts (ignored): tmp/w28walk/walk.mjs (modes a/b/c). Console/page errors over all runs: none.

## Verdicts
- fu-128 WORKS. Research, Bestiary, Relics step 1 at 1366x768 and 1920x1080: card top 73 (header bottom 64), overlaps no header button and not its spotlight (1366 research card [287,73,707,285], target [452,9,542,53]). Non-header steps (Research s1, Bestiary s1, Relics s2) sit beside the target. Relics s1 card overlaps its spotlight at both sizes (known, fu-130). Shots fu128-<tutorial>-s0|s1-<1366|1920>.png.
- fu-129 PARTLY. Banner (opacity 1) clears names, bars, portraits and filter controls at 1280x1024, 1366x768, 1440x900, 1920x1080, but it sits at the top of the combat log column (x~1007-1112 at 1280, y122-152) and covers the first log line, see fu129-banner-1366x768.png. No tutorial overlay present.
- fu-127 WORKS with gaps. Cursor: outer .relic-card/.path-card auto, inner .relic-select/.path-select pointer, tabindex only on inner. Relics: no hover effect at all (card or inner). Prestige: card lifts and recolours when the pointer is over the inner element, not at the card edge. Focus ring: relics white 2px (ok); prestige rgb(30,58,138) 2px on a dark card, very low contrast. Rebirth preview: Escape closes, backdrop click closes, backdrop has no tabindex (aria-hidden). Tab: 12 presses all landed on "Close" (focus trapped on one button; other buttons, if any, not reached; not verified further). Shots w28-relics-1366, w28-prestige-1366, w28-rebirth-1366.

## Critique (ranked)
1. Rebirth preview: Tab never leaves "Close"; if a second action exists it is not keyboard-reachable. Fix: trap cycles over all buttons.
2. Prestige focus ring dark blue on dark card (about 1.5:1); use the white ring as on relics (fu-130 focus rings).
3. Level-up banner covers the first combat log line; anchor above the log panel or in the arena header (fu-131 covers banner vs boss-gate banner, not the log).
4. Relics cards give no hover feedback while prestige does; add hover on the relic card.
5. Relics tutorial step 2 card overlaps its spotlight (fu-130).
6. Prestige hover triggers only over the inner element; apply hover to the whole card consistently.
