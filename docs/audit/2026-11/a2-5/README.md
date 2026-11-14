# Audit round 2: journeys, accessibility and art (a2-5)
- Scope: first minutes (fresh), core fight-loot-equip-reforge loop, keyboard-only play, focus, ARIA, contrast, reduced motion, 200% zoom (960x540 stand-in), art fallbacks and crispness, sound cues.
- Method: dev build of w17/a2-5 (wave/w17 at f97353b); headless Chrome via tools/audit/lib.mjs. drivers/a.mjs (structure, ARIA, image and landmark probe; fresh/early/late at 1280x720, 1366x768, 1920x1080, 2560x1440), b.mjs (contrast, 24-step Tab walk, reduced motion, 960x540), c.mjs (fresh journey 25 s, Reforge click), d.mjs (Reforge dialog focus and Esc; its slot probe did not run, the script stopped at a bad selector for "Not yet" after the dialog had already closed on Esc).
- 390x844 not driven: AUD-S1 gate (a2-1) replaces the app below 900 px, so lib.mjs cannot enter a save slot. Not re-reported.
- Counts: P0 0, P1 0, P2 2, P3 4 (6 findings). Console errors: none in any run. No horizontal overflow at any size.

## Part 1: RANKED.md rows in this area
| Row | Verdict | Evidence |
|---|---|---|
| #32 A11Y-1 nav focus ring | fixed | Tab walk: every nav button gets a solid 2-3 px outline (drivers/b.mjs; shots/focus-after-24-tabs.png) |
| #34 ONB-8/RWD-9/A11Y-3 modals | partly | Reforge dialog now has role=dialog, aria-modal=true, aria-labelledby; Esc closes it. Still: focus stays on the page button behind it on open, and Tab leaves the dialog after "Reforge" (no trap) -> AUD-J1. Combat-behind-modal not shown either way |
| #76 A11Y-4 landmarks/title | partly | main, nav and header landmarks present, title "Combat - IdleRPG", h1 "Combat". Heading order is wrong (h3 stat headings come before the h1) -> AUD-J5. Title was only read on the combat page |
| #77 ART-2 empty slot art | fixed | empty slots are dashed plates with the slot name ("Finger", "Head"), no stretched jpg (shots/combat-early-1366.png); 0 jpg/jfif images on the combat page |
| #78 ART-3 bestiary alt | fixed (a2-4 also) | 0 images with no alt attribute on combat at all sizes; 1-9 decorative `alt=""` images |
| #87 A11Y-2 live regions/roles | fixed | 3 live/status/log regions and 4 role=progressbar on combat |
| #88 ART-8/CMB-10 sound cues | partly | audio.service now has cues for equip, bounty, purchase, relic equip, achievement, reforge; header has "Mute sound" (aria-label, aria-pressed=false). Not heard (headless), wiring read only |
| #113 ITEM-8/A11Y-6 rarity glyph | fixed | slots carry a corner glyph per rarity (diamond, triangle, star, dot) in shots/combat-early-1366.png |
| #115 A11Y-5 aria-pressed | partly | 9 aria-pressed on combat (priority, risk); a2-4 found none on prestige, research, bestiary |
| #116 A11Y-8 XP bar focusable | still open | tab walk lands on the "PROGRESS ... Level" stat container (DIV.stat-container) and the combat-log OL as tab stops with no action; 1 (early) to 6 (late) `tabindex=0` divs |
| #117 A11Y-9 sticky header at zoom | fixed | at 960x540 the header is position sticky, top 0 (shots/zoom200-960x540.png); nav collapses to icons |
| #136 A11Y-7 14 equipment tab stops | fixed | 24 Tab presses reach only one slot (roving), not 14 |
| #130 ART-4 legacy jpg | fixed on combat | 0 jpg/jfif in any combat probe; other pages not checked |
| #140/#141 ART-1/ART-5 | not verified | no new art generated; item icons still repeat across rarities (not counted) |
| #21 CMB-1 tooltips | covered by w16 (g-hover-focus) | |
| #8/#9 PLAY-1/PLAY-2 walls, gold sink | not verified | balance, needs the sim; first 25 s fresh shows 57 gold, level 3, 2 skill points |

## Part 2: Findings
### AUD-J1 Reforge dialog does not take focus or trap it
- Severity: P2
- Category: a11y
- Evidence: drivers/d.mjs: pressing Enter on "Reforge" opens the dialog (role=dialog, aria-modal, labelled) but document.activeElement remains the page button (inDialog false). Tab goes "Not yet", "Reforge", then out into the page behind (a DIV in the combat area). Esc does close it. shots/reforge-click-1.png.
- Suggestion: focus "Not yet" on open, wrap Tab inside, return focus to the trigger on close.
- Size: S
- Owner question: no

### AUD-J2 Reforge button is shown red and unexplained in the first minute
- Severity: P2
- Category: ux
- Evidence: shots/fresh-25s.png, level 3, 57 gold: a full-width red "Reforge -> Legendary" bar sits under the stats, before any tutorial step mentions it, next to a combat panel the tutorial overlay highlights. Red reads as danger/disabled. The dialog it opens (shots/reforge-click-1.png) is a reset ("Everything else starts over"), so a new player is one click from a rebirth. The dialog wording mixes "Reforge", "reinforcements" (smithing +N) and "rebirth" (element id) for related ideas; "Rare -> Epic" is the weapon tier, "Reforge -> Epic" the button.
- Suggestion: hide or dim the button until a level threshold or the first tutorial step on it, use a neutral or gold style, say "Smithing upgrades" instead of "reinforcements".
- Size: S
- Owner question: yes (when it should appear)

### AUD-J3 Reduced-motion preference barely changes animation
- Severity: P3
- Category: a11y
- Evidence: drivers/b.mjs: with prefers-reduced-motion: reduce emulated, running CSS animations fall from 6 to 5 and transitions from 16 to 13 on the late combat page.
- Suggestion: add a global `@media (prefers-reduced-motion: reduce)` that shortens or removes the remaining animations (damage floats, bars, tutorial glow).
- Size: S
- Owner question: no

### AUD-J4 Header goal chip is truncated at every size tested
- Severity: P3
- Category: ui
- Evidence: shots/combat-early-1366.png and fresh-25s.png: the next-goal chip reads "Clai..." and "Reach le..." (even at 1366). The full text ("Claim bounty (99 ready): Win 5 Strong...") only exists in the DOM.
- Suggestion: give the chip a flexible width or a tooltip/title with the full text.
- Size: S
- Owner question: no

### AUD-J5 Heading order starts at h3 and stat panels are tab stops
- Severity: P3
- Category: a11y
- Evidence: drivers/a.mjs headings list: H3 PROGRESS, OFFENSE, DEFENSE come before H1 "Combat", then H3 "Recent drops"; no h2. The Tab walk stops on the PROGRESS stat container and the combat log (OL) with nothing to activate (the log being focusable for scrolling is reasonable, the stat container is not).
- Suggestion: h1 first, section headings h2; drop tabindex from the stat container.
- Size: S
- Owner question: no

### AUD-J6 Small text under 4.5:1 contrast
- Severity: P3
- Category: a11y
- Evidence: drivers/b.mjs on late combat: 3.32:1 at 12 px (red "-3944" delta in the Recent drops row) and 4.13:1 at 10 px ("Discarded: worse" chip). Locked nav items (Research/Smithing/Relics/Prestige, shots/fresh-25s.png) are dimmed deliberately and were not counted.
- Suggestion: lighten the red delta and chip text, raise the chip font to 11-12 px.
- Size: S
- Owner question: no

## Part 3: Not covered
- 390x844 (AUD-S1 gate blocks the harness). Sound output (headless): only the wiring in audio.service.ts was read.
- Clicks per action: only the Reforge open was clicked. Equip click, loot flow, tooltips, and first prestige purchase not driven (a2-4 covered prestige copy). d.mjs item-slot probe did not run (stopped at an incorrect "Not yet" click after Esc had closed the dialog).
- Art: portrait centering and crispness checked by shot only (portraits look centred at 1366 and 960; probe found no sub-size images on combat); other pages' images and the "og_f6b71d2e" area not opened. 200% zoom done as 960x540 only on combat. Combat running behind the Reforge dialog was inconclusive (player dead, HP static).
- Contrast: combat page only, computed from plain text nodes, no gradients or images.
- Rerun: `node docs/audit/2026-11/a2-5/drivers/{a,b,c,d}.mjs` after the dev build (`npx ng build --configuration development --output-path tools/audit/out/dist`).
