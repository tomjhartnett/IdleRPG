# Audit round 2: crafting and meta pages (a2-4)
- Scope: Skills, Research Bank, Smithing, Prestige, Journal (bounties, achievements, records), Bestiary.
- Method: dev build of w17/a2-4 (wave/w17 at 2806bd2); headless Chrome via tools/audit/lib.mjs, `late` preset. drivers/a.mjs (layout probe of all six pages at 1280x720, 1366x768, 1920x1080, 2560x1440), drivers/b.mjs (smithing select, research buy, claim all, tabs, bestiary search), drivers/c.mjs (skills reset click with a confirm trap). 390x844 not tested: AUD-S1 gate (a2-1) covers it. Only the `late` preset was used (no `fresh`/`early` look at these pages).
- Counts: P0 0, P1 0, P2 1, P3 3 (4 findings). Console errors: none in any run. No horizontal overflow at any size (doc width equals viewport).

## Part 1: RANKED.md rows in this area
| Row | Verdict | Evidence |
|---|---|---|
| #7 META-3 prestige tier needs option, "none yet" | partly | page now says "9 unlocked tiers still need an option. Open the path and choose one." (shots/prestige-1366.png). The strip is a hint only; the options are still a scroll below the header block |
| #11 META-2 respec instant, no confirm | not verified | buttons "Respec Path (refunds 525 of 700 XP, 75%)" now state the refund; no confirm step was clicked (to avoid changing state), so confirm unknown |
| #21 CMB-1 stuck tooltips | covered by w16 (g-hover-focus) | |
| #27 CRAFT-1 research can't-afford style | fixed | all four buttons disabled, opacity 0.45, cursor not-allowed at 13 credits |
| #28 CRAFT-7 number formatting | partly | smithing uses "8.2M", "5,860 Gold", "322.3K Gold"; research still shows raw "Cost: 6400 research credits" and skills "42000 gold" (AUD-M2) |
| #29 CRAFT-11 skills Reset no confirm | fixed | first click turns the button to "Confirm: refund 315 points for 42000 gold"; no points refunded until the second click (drivers/c.mjs, shots/skills-after-reset-click-1366.png); tooltip "Refund every spent point for 42000 gold" |
| #31 META-8 bounty x99 unexplained | fixed | copy "Bounties repeat: each time you finish the goal you bank another tier, up to 99 unclaimed tiers"; card "99 tiers completed, ready to claim (max)" |
| #46 CRAFT-6 smithing preview below fold | partly | preview is on screen at 1366x768 after selecting a slot, but overlaps the slot grid (AUD-M1) |
| #48 META-5 prestige paths below fold | still open | at 1366x768 and 1280x720 the header block, note and banner fill the screen and only one path card start is visible; 3 buttons below the fold at 1280, 1366, 1920 |
| #49 META-9 bounty Claim/Reroll feedback | fixed | "Claimed 3 bounties: +42.0K gold, +300 research, +6204 relic XP" appears after Claim all (shots/journal-after-claim-1366.png); the "+6204" is the only unformatted figure |
| #50 META-13 bestiary no search | fixed | search box and zone select above the list (shots/bestiary-1280.png); the no-match case is a new finding (AUD-M3) |
| #61 PLAY-5/CRAFT-5 research copy | fixed | page copy now "All upgrades cap at level 10", "Upgrade costs rise steeply" |
| #68 CRAFT-3 research naming | partly | page says "Research credits"; header says "research"; both consistent now, nav label "Research Bank" |
| #73 META-1 prestige naming | fixed | page explains "spend-only shop ... nothing resets (that is Reforge, on the Smithing page)" |
| #74 META-4 "Click to switch" with none selected | still open | every option reads "Click to choose this option" even on tiers where one is already active could not be told apart; active marking not distinguishable in text (visual check not done) |
| #75 META-12 bestiary How it works size | fixed | collapsed by default ("How it works" disclosure) |
| #78 ART-3 bestiary alt text | fixed | 0 images without alt in the bestiary at all sizes |
| #85 META-10 achievements hide rewards | fixed | cards show "Reward: 50 gold Title: Novice"; filter "Show All / Locked / Unlocked" present |
| #115 A11Y-5 aria-pressed | partly | pressed state on smithing slots (14) and Journal tabs (3); prestige, bestiary and research none |
| #118 CRAFT-2 research purchase feedback | not verified | no affordable purchase possible with 13 credits |
| #119 CRAFT-4 research next-level preview | fixed | "+40% Strength & Intellect (next level: +45%)" |
| #120 CRAFT-8 smithing copy | fixed | "Upgrade to +1 (Cost: 5,860 Gold)", "Max (52 levels)", "How smithing works" collapsed |
| #121 CRAFT-10 smithing disabled reason | not checked | all buttons affordable at 8.2M gold |
| #122 CRAFT-12 skills page title and guidance | fixed | title "Skills", explainer paragraph, "available points: 115 - spent: 315" |
| #126 META-6 prestige icon | partly | a small dim laurel icon above "Total Prestige XP Earned" (prestige-1366.png) |
| #127 META-11 records fractional | fixed | "Highest level 447" |
| #137 CRAFT-9 smithing confirmation and item name | partly | preview names the item ("Faded Wizard Hat of the Darkforged (+0)"); no upgrade click was made so confirmation is unknown |

## Part 2: Findings
### AUD-M1 Smithing preview panel covers the second row of slots
- Severity: P2
- Category: ui
- Evidence: shots/smithing-selected-1366.png at 1366x768: after selecting the Wizard Hat the "Upgrade Preview" panel starts at y 388 and hides the lower half of the second slot row (Chain/Pants/Shoes/Ring/...), which are the next things a player would click. At 1920x1080 and 2560x1440 the page has room; at 1280x720 not shot with a selection.
- Suggestion: put the panel beside or under the grid in flow, or scroll the grid and panel as one column.
- Size: S
- Owner question: no

### AUD-M2 Research and Skills costs are raw numbers
- Severity: P3
- Category: copy
- Evidence: "Cost: 6400 research credits" (research page text), "Reset skills (42000 gold)" (skills page), against "322.3K Gold" on Smithing and "42.0K gold" in the Journal claim banner. The Journal claim banner itself mixes "+42.0K gold" with "+6204 relic XP".
- Suggestion: pass them through the compact number pipe already used elsewhere.
- Size: S
- Owner question: no

### AUD-M3 Bestiary search with no match shows nothing
- Severity: P3
- Category: ux
- Evidence: shots/bestiary-nomatch-1366.png: searching "zzzz" leaves only the title, zone chips and "How it works", with no "no creatures match" message and no clear-search control.
- Suggestion: add an empty-state line with a Clear button.
- Size: S
- Owner question: no

### AUD-M4 Prestige page pushes the path options below the fold
- Severity: P3
- Category: ux
- Evidence: shots/prestige-1366.png (1366x768) and probe: the stat block, explainer, bonus line and banner use the whole height; of the open path only the first tier row is visible and 3 buttons are below the fold at 1280, 1366 and 1920. Records: still the same cause as META-5 (#48).
- Suggestion: collapse the explainer after the first visit and move the banner into the path cards.
- Size: M
- Owner question: no

## Part 3: Not covered
- 390x844 (AUD-S1 gate); `fresh`, `early` and `unlocked` presets on these pages.
- Prestige respec confirm, option choice feedback, active-option marking (no state change clicked).
- Smithing Upgrade click and its confirmation; research purchase feedback (needs credits); disabled-reason text.
- Bounty Reroll, reroll title, daily reset; Achievement title equip; Records fastest clears beyond level 150.
- Keyboard and screen-reader behaviour, contrast, perf (a2-5 and others). Tooltips: covered by w16 (g-hover-focus).
