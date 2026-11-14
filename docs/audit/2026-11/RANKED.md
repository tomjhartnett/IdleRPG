# Audit round 2: ranked findings, fix batches and owner questions (wave w17, lane a2-7)

- Scope: the six round-2 lane reports in docs/audit/2026-11/a2-1..a2-6 (README and HANDOFF), checked against the round-1 list docs/audit/2026-10/RANKED.md (141 rows) and QUESTIONS.md. Nothing was re-run. Triage only: no src change.
- Audited: a2-1 onboarding and shell, a2-2 combat and rewards, a2-3 items, sets and relics, a2-4 crafting and meta pages, a2-5 journeys, accessibility and art, a2-6 code, tests and performance delta. Browser lanes used a dev build of wave/w17, headless Chrome, 1280x720, 1366x768, 1920x1080, 2560x1440; a2-3 and a2-4 used the `late` preset only.
- Raw counts from the lanes: 33 findings (P0 0, P1 0, P2 12, P3 21). Ranked below as 41 rows after merging duplicates and adding round-1 rows that are still open or regressed: **P0 0, P1 1, P2 20, P3 20** (the one P1 is round-1 #16, dependency advisories). One finding is new from this triage (AUD-N1, see "a2-4 clicks").
- Round-1 carry-over (141 rows): 40 fixed, 32 partly, 14 still open, 2 regressed, 1 changed, 52 not checked (total 141).
- Severity of a merged row is the highest of its sources. Size S is under about 2 hours, M a half day, L multi-day. Q-n in the questions section refers to this file; "R1 Q-n" to docs/audit/2026-10/QUESTIONS.md.

## What none of the six covered

- **390x844 (any phone width): not audited by anyone.** The 900 px gate (AUD-S1, styles.css:437) replaces the whole app, menu included, so `openGame` in tools/audit/lib.mjs times out waiting for `.save-slot`. Every lane skipped it and pointed at AUD-S1. Nothing below 900 px has been seen except the gate message (TOOL-3 is the harness fix; the layout itself waits on Q-1).
- **a2-6 timing: measured on a busy machine** (CPU 71% before, 100% after the run), so the tick numbers below are upper bounds. Load time was not measured (the round-1 load driver is gone); the gate run time is not logged (AUD-K6). Filled by the PM from a2-6 (46abef0).
- Not reached by any lane: welcome-back modal (a2-1, source read only), feature-unlock toast, death and recovery screen, wall advisor, boss banner, skill bar in use, FX and floating text, damaged-save flow, banner stack, set-items tutorial step 3, "You Got an Item" tutorial, post-reforge toast.
- Never clicked (state changing): relic equip, unequip and Awaken, Vault Swap, set roll, Smithing Upgrade, research purchase (none affordable), prestige respec and option choice, bounty Reroll, auto-discard prize case. Prestige and respec confirmation text is therefore unverified.
- Presets: `fresh`, `early` and `unlocked` were looked at only for the menu, header and combat; pages of a2-3 and a2-4 only in `late`. No lane reported a class other than the preset's, and nothing was played in real time (real-save checks of slot metadata, rested XP and "Level 1" late artifacts remain open from round 1).
- Balance and sim rows (#8, #9, #12, #60, #62-#64), 200% zoom beyond combat at 960x540, sound output (headless), real devices and touch, full `npm audit` dev-only split, a2-6 "not verified" code rows (#58, #59, #79, #81-#83, #93-#95, #99, #133, #134).
- Seen once, not reproduced, not filed (a2-2): document scrollWidth 1412 > 1366 on the late preset right after load.

### Timing and build (a2-6)

| Measure | Baseline 2026-10 | Now |
|---|---|---|
| Main thread per 100 ms tick, 1x | 24 ms (242 ms/s) | 17.7 ms (upper bound, busy machine) |
| Main thread per 100 ms tick, 5x | 40 ms (400 ms/s) | 29.9 ms (upper bound, busy machine) |
| DOM nodes after 30 s, 5x | 2766 | 378 at 5x, 370 at 1x (combat screen; baseline was likely a busier screen, not comparable) |
| Load (slot screen / header after Enter) | 302 ms / 663 ms | not measured (load driver gone) |
| Gate run time | unmeasured | pending (AUD-K6: not logged) |
| Prod initial bundle | 894.5 kB main / 985 kB total | 886.82 kB main, 1003.64 kB initial total (about 45 kB under the 1 MB budget) |
| Lazy chunks / warnings | none / 19 CSS warnings | smithing 13.04 kB, relics 11.35 kB, research 9.68 kB, 2 shared chunks; 10 component CSS warnings, 0 errors, 2 NG8107 |

### a2-4 clicks: what the shots show

a2-4's Part 3 says no state-changing clicks (respec, upgrade, research buy, reroll). I opened the two shots the brief named, read drivers/b.mjs and c.mjs, and noticed a third.
- shots/research-after-buy-1366.png: b.mjs clicks the first enabled "Upgrade". All four Upgrade buttons are disabled (14 credits, costs 1600 and up), so the click did nothing. The shot shows levels 8/10 and 6/10 and costs unchanged. No purchase. (Credits read 14, a2-4's text says 13: kills added one.) Safe to cite for "can't afford is dimmed", not for purchase feedback.
- shots/skills-after-reset-click-1366.png: one click on "Reset skills". The reset is an inline two-step, not `confirm()`: points stay at 115 available and 315 spent, so nothing was refunded. Safe to cite for "first click only confirms". **But the shot shows a layout bug a2-4 did not report** (AUD-N1): the confirm text is crushed into a tiny box ("Conf... refund 315 points for 42000 gold") overlapping the title row, the Cancel button is clipped, and every "+1 / Rank (10" cell is cut at the right edge.
- shots/journal-after-claim-1366.png (not named in the brief, same driver): "Claim all" is a real state change (3 bounties banked) on the throwaway `late` preset. a2-4 reports it in Part 1; the Part 3 statement covers only the buttons it lists. Harmless to saves; the claim-banner evidence for #49 stands.

## 1. Ranked table: open, regressed and new

Kind: new = found this round; open = round-1 row still open; regressed = got worse. IDs in brackets are round-1 ranks (R1 #). Likely files are under src/app unless a path says otherwise.

| Rank | Id(s) | Kind | Area | Sev | Impact | Size | Likely files | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | R1 #16 CODEUI-1 | open | deps | P1 | Prod dependencies carry 10 advisories (6 moderate, 4 high); fix needs Angular 14 to 22 (`@angular/core ^14.2.0`, package.json:21) | L | package.json, angular.json, tsconfig*.json | a2-6 |
| 2 | AUD-S1, AUD-I9 (R1 #14) | new, changed | shell | P2 | Under 900 px the whole app, menu and export included, is replaced by a "needs a wider window" message; no phone use, no way to export a save | S (menu) / L (layout) | styles.css:435-440, app.component.html, main-menu | a2-1, a2-3 |
| 3 | AUD-C2 (R1 #4) | new | combat | P2 | At 1366x768 and 1280x720 the "Current item" box and "Stat Changes" sit behind the pinned Equip/Discard buttons: the comparison the player needs is cut off | M | components/player-info-panel (html, css) | a2-2 |
| 4 | AUD-J2 | new | onboarding | P2 | A full-width red "Reforge -> Legendary" bar shows at level 3 before any tutorial mentions it; its dialog is a reset, so a new player is one click from a rebirth; "Reforge", "reinforcements", "rebirth" mixed | S | components/player-stats (html), rebirth-preview (html), services/tutorial.service.ts | a2-5 |
| 5 | AUD-J1 (R1 #34, partly) | new | a11y | P2 | Reforge dialog does not take focus on open and Tab leaves it into the page behind; Esc works | S | components/rebirth-preview (ts, html) | a2-5 |
| 6 | AUD-N1 (R1 #29, fixed in logic) | new | skills | P2 | The Reset confirm is unreadable at 1366: text crushed over the title row, Cancel clipped, rank cells cut at the right edge (one shot, a2-7 review of a2-4; recheck in a browser) | S | components/skills (css:45 `.respec-btn`, html:6-8) | a2-4 shot, a2-7 |
| 7 | AUD-M1 (R1 #46, partly) | new | smithing | P2 | After selecting a slot at 1366x768 the "Upgrade Preview" covers the lower half of the second slot row | S | components/smithing | a2-4 |
| 8 | AUD-I1, AUD-C4 (R1 #24, partly) | new | combat | P2 | Player stats panel scrolls with no cue and ends mid-line (Defense/Stamina half visible) at 1280x720 and 1366x768 | S | components/player-stats (css, html) | a2-3, a2-2 |
| 9 | AUD-I5 | new | sets | P2 | Sets page scrolls inside a fixed card; about 450 px of header precede the first set, about two collapsed sets show at 1366x768, last one cut with no cue | M | components/set-conversion | a2-3 |
| 10 | AUD-I6 (R1 #123, #138) | new, open | sets | P2 | Collapsed set header hides progress, next bonus and completion; mastery shows "0 (+0%)"; six identical "?" tiles; bonus lines not marked active | M | components/set-conversion | a2-3 |
| 11 | AUD-I3 | new | sets | P2 | Open/close affordance is an 8 px caret about 1000 px from the title at 1920 and 2560 | S | components/set-conversion | a2-3 |
| 12 | AUD-I4 | new | sets | P2 | Sets page does not use the width at 1920 and 2560 and keeps 11-14 px text on a 2560 canvas | M | components/set-conversion (css) | a2-3 |
| 13 | R1 #45 ITEM-6 | open | items | P2 | Hover tooltip shows no comparison with the equipped item (not testable on an equipped item; confirm on a non-equipped one) | M | components/tooltip, inventory-slot | a2-3 |
| 14 | AUD-K1 (R1 #13) | new, partly | tests | P2 | encounter, game-events and loot-feed services, three components (encounter-panel, achievement-toast, tutorial-overlay) and utils/combat-math.ts have no spec | M | services/*.spec.ts, components/*/*.spec.ts, utils/combat-math.spec.ts (new) | a2-6 |
| 15 | AUD-K2 (R1 #40) | new, partly | tests | P2 | e2e fixed waits grew 17 to 23; `retries: 1` hides the flake | M | e2e/*.spec.ts, e2e/playwright.config.ts:16 | a2-6 |
| 16 | R1 #90 ITEM-2 | open | items | P2 | No save, rename or delete of loadouts; vault tab has only a sort; loadout.model.ts is dead (Q-8) | L | components/loadout-manager, models/loadout.model.ts | a2-3, a2-6 |
| 17 | R1 #74 META-4 | open | prestige | P2 | Every option reads "Click to choose this option"; the active one is not told apart in text (visual not checked) | S | components/prestige-page | a2-4 |
| 18 | AUD-M4 (R1 #48; #7 partly) | new, open | prestige | P2 | Path options below the fold at 1280, 1366 and 1920; header block, note and banner fill the screen (a2-4 rated P3; round 1 P2) | M | components/prestige-page | a2-4 |
| 19 | R1 #10 CORE-1 | open in part | save | P2 | Slot cards show level, kills, zone, age but no class name or gear (preset may lack metadata; verify on a real save) | S | services/save-load.service.ts (updateMetadata), components/main-menu | a2-1 |
| 20 | R1 #55 CORE-5 | open | docs | P2 | docs/GAME_OVERVIEW.md:142 still says the reinforcement level carries to the new item; code not re-read | S | docs/GAME_OVERVIEW.md, services/combat-manager.service.ts | a2-6 |
| 21 | R1 #36 CODEUI-3 (PERF-3) | open, partly | perf | P2 | OnPush in 5 of 32 components; 27 still Default under a 100 ms loop | L | components/** | a2-6 |
| 22 | AUD-C1, AUD-J4 (R1 #129 part, #128) | new, open | shell | P3 | Header goal chip truncated to "Clai..." / "Boss ..." / "Reach le..." below about 1500 px; full text only in the DOM | S | components/header, next-goal | a2-2, a2-5 |
| 23 | AUD-S2 (R1 #66 part) | new, open | shell | P3 | The "LEVEL N!" banner covers the item-filter "Prioritise" row for a few seconds | S | components/combat-fx/fx-banner, combat-display, app.component.css | a2-1, a2-2 |
| 24 | AUD-J6 | new | a11y | P3 | Red delta (3.32:1, 12 px) and "Discarded: worse" chip (4.13:1, 10 px) under 4.5:1 | S | components/loot-feed (css) | a2-5 |
| 25 | AUD-J5 (R1 #116; #76 partly) | new, open | a11y | P3 | h3 stat headings come before the h1 (no h2); the stat container and log are tab stops (the stat container has no action) | S | app.component.html:30, components/player-stats | a2-5 |
| 26 | AUD-M3 | new | bestiary | P3 | Searching "zzzz" shows nothing: no "no match" line, no clear control | S | components/player-bestiary | a2-4 |
| 27 | AUD-M2 (R1 #28 partly) | new, partly | copy | P3 | Raw numbers: research "6400 credits", skills "42000 gold", "+6204 relic XP"; relic stats mix precision ("0.46 s", "22.55 %") | S | pipes/compact-number, components/research-bank, skills, journal, relic-page | a2-4, a2-3 |
| 28 | AUD-I2 | new | combat | P3 | Empty "Item comparisons" box takes the middle of the combat screen while Recent drops is squeezed | S | components/player-info-panel | a2-3 |
| 29 | AUD-C3 | new | combat | P3 | Long monster names cut ("Frostbitten Manticore of...") in the card and the odds row; full name unavailable | S | components/combat-display, encounter-panel | a2-2 |
| 30 | AUD-S3 | new | menu | P3 | Import prompt and delete prompt can both show on one slot | S | components/main-menu | a2-1 |
| 31 | AUD-S4 | new | menu | P3 | Import asks to replace before validating the file (`{"x":1}` shows the prompt, no error) | S | components/main-menu, services/save-load.service.ts | a2-1 |
| 32 | AUD-I8 (R1 #125) | new, open | relics | P3 | Relic cards stretch to 440 px at 2560 (90% empty); list scrolls inside its host with no cue at 1280/1366; 15 buttons under 24 px | S | components/relic-page | a2-3 |
| 33 | AUD-I7 (R1 #114) | new, open | vault | P3 | Vault is 14 near-identical 190 px cards with default-styled tabs and sort | M | components/loadout-manager | a2-3 |
| 34 | AUD-J3 | new | a11y | P3 | `prefers-reduced-motion` changes only 1 of 6 animations and 3 of 16 transitions | S | styles.css, component css | a2-5 |
| 35 | AUD-K3 (R1 #132) | regressed | code | P3 | Direct `Math.random` 36 to 46 non-spec uses | M | services/**, engine/**, utils/** | a2-6 |
| 36 | AUD-K5 (R1 #135) | regressed | tests | P3 | `as any` in specs 62 to 113 | M | src/app/testing/, *.spec.ts | a2-6 |
| 37 | AUD-K4 | new | code | P3 | Lazy loader is stringly typed (`(m as any)[mk]`, 'PrestigeModule'); a rename fails at first visit | S | lazy/lazy-pages.ts:8-9 | a2-6 |
| 38 | R1 #100 CODEUI-9 | open | code | P3 | No linter in package.json | S | package.json, lint config | a2-6 |
| 39 | R1 #38 CODEUI-6 (part), #92 (part) | open, partly | build | P3 | 10 component CSS files over the 4 kB warn budget; 2 NG8107 (inventory-slot.html:2 `item?.`); set-power.ts and loadout.model.ts unused; game-save.service.ts:377 TODO stub | S | components/*/*.css, inventory-slot.html, set-conversion/set-power.ts | a2-6 |
| 40 | TOOL-1, TOOL-2, TOOL-3 | new | tooling | P3 | lib.mjs NAV `sets: 'Item Sets'` is stale (label is now "Item Sets and Set Item Vault", so `g.goto('sets')` throws); a2-5 d.mjs stops at its "Not yet" click after Esc closed the dialog; `openGame` cannot enter a slot below 900 px | S | tools/audit/lib.mjs:17-24, docs/audit/2026-11/a2-5/drivers/d.mjs:22 | a2-3, a2-5, a2-1 |
| 41 | AUD-K6 | new | tooling | P3 | .jarvis/gate-history.log lines carry no duration (two entries 1 h 33 min apart); the writer is not in the repo | S | .jarvis gate script (git-ignored, outside src; PM to place) | a2-6 |

Counts: P1 1, P2 20 (ranks 2-21), P3 20 (ranks 22-41). Fixed since round 1 and checked this round: 40 rows (section 2); they are not repeated here.

## 2. 2026-10 carry-over

Status as of round 2, from the lane reports. "not checked" covers rows no lane looked at (the default). Where lanes disagreed I took the one that tested it: #34 partly (a2-2 saw modal, Esc, pause; a2-5 saw no focus trap), #42 fixed (a2-2 partly only because of the AUD-S2 banner), #77 fixed (a2-3 had no empty slot), #113 fixed (a2-5; a2-3 partly), #76 partly (a2-5 heading order).

| R1 # | IDs | Title (round 1, shortened) | Round-2 status | Lane |
|---|---|---|---|---|
| 1 | JRN-1, ONB-10 | Tutorial overlay does not clamp to viewport: set-items step... | fixed | a2-1 |
| 2 | JRN-2 | Reforge preview says gold is lost; it is kept | fixed | a2-2 |
| 3 | TEST-1, TEST-11 | Coverage run disconnects at spec 51 (balance-report.spec... | not checked (gate time not logged, AUD-K6) | a2-6 |
| 4 | RWD-1 | Prize panel: Equip and Discard buttons below the fold at... | fixed (but see AUD-C2) | a2-2 |
| 5 | RWD-2, RWD-4 | Prize panel offers Equip/Discard for items already... | partly | a2-2 |
| 6 | ITEM-1, SETS-1 | Set Item Vault (loadout-manager) has no entry point | fixed | a2-3 |
| 7 | META-3, JRN-6 | Unlocking a prestige tier does not prompt for an option;... | partly (AUD-M4) | a2-4 |
| 8 | PLAY-1 | Reforge loop dead-ends or stalls (walls 50-75) below the... | not checked (needs sim) | a2-5 |
| 9 | PLAY-2, JRN-8 | No gold sink for the first ~100 levels; next unlock not... | not checked (needs sim) | a2-5 |
| 10 | CORE-1 | Menu slot cards never get class, reforge rank or weapon... | partly | a2-1 |
| 11 | META-2 | Prestige respec and option switching are instant with no... | not checked (confirm step not clicked) | a2-4 |
| 12 | PLAY-4 | Class parity far off, Rogue worst (median 7.7x warrior... | not checked | - |
| 13 | TEST-4 | save-load.service (480 lines), encounter, loot-feed,... | partly (AUD-K1) | a2-6 |
| 14 | SHELL-1, CMB-9, ITEM-7, SETS-12 | Narrow width (<900px): header collapses (Menu/Settings... | changed: gate (AUD-S1) | a2-1, a2-3 |
| 15 | TEST-8 | e2e covers layout only; no flow specs; smoke skips late... | partly | a2-6 |
| 16 | CODEUI-1 | Production deps carry high advisories (Angular 14 end of life) | still open | a2-6 |
| 17 | ONB-3 | Importing over an existing save overwrites with no... | fixed | a2-1 |
| 18 | CORE-2, CORE-10 | applySaveData not atomic, weak shape validation, no size... | partly | a2-6 |
| 19 | CORE-8 | Rebirth contract split: caller must reset combat after... | fixed | a2-6 |
| 20 | PLAY-8, PLAY-9, PLAY-11, JRN-3, JRN-12 | GAME_OVERVIEW and SIMULATION.md stale: unlock ladder, boss... | not checked | - |
| 21 | CMB-1, SHELL-3 | Wrong, lingering or double item tooltips (item tooltip over... | fixed (w16) | a2-3, a2-4 |
| 22 | CMB-4 | Tier description ("Almost always a win") contradicts the... | not checked | - |
| 23 | RWD-3 | Loot feed shows "Discarded: worse" beside a positive... | fixed | a2-2 |
| 24 | RWD-8, ITEM-5 | Undo Last Equip is an unstyled white default button over... | partly (AUD-I1) | a2-3 |
| 25 | SHELL-2 | Global tooltip has no edge handling (bottom/right clipped) | not checked | a2-3 |
| 26 | SHELL-5 | Nav labels vanish below 1600 px; 9 icon-only buttons at... | fixed | a2-1 |
| 27 | CRAFT-1 | Research buttons have no disabled style, so "can't afford"... | fixed | a2-4 |
| 28 | CRAFT-7, SETS-6, META-7, ITEM-9 | Number formatting: raw gold/EHP/costs on Smithing, raw... | partly (AUD-M2) | a2-3, a2-4 |
| 29 | CRAFT-11 | Skills "Reset" refunds at once with no confirm (42K gold at... | fixed (confirm layout bug AUD-N1) | a2-4 |
| 30 | SETS-2 | Relic cards show no state (equipped, ascended, idle look... | partly | a2-3 |
| 31 | META-8 | Bounty cards show 10/15 with "x1 ready"; repeating tiers... | fixed | a2-4 |
| 32 | A11Y-1 | Header nav buttons show no keyboard focus ring (outline:none) | fixed | a2-1, a2-5 |
| 33 | ONB-7 | Damaged save only detected after clicking the slot; backup... | not checked | a2-1 |
| 34 | ONB-8, RWD-9, A11Y-3 | Modals: no Esc, no role=dialog/focus trap; tooltip draws... | partly (AUD-J1) | a2-1, a2-2, a2-5 |
| 35 | CORE-3 | Offline hidden-tab claim can double-pay time the live loop... | not checked | - |
| 36 | CODEUI-3, PERF-3 | No OnPush anywhere; full-tree change detection on a 100 ms... | partly | a2-6 |
| 37 | CODEUI-4, CODEUI-5, META-15 | Function calls in bindings/ngFor, no trackBy on 48 loops,... | partly | a2-6 |
| 38 | CODEUI-6, PERF-1 | Initial bundle 985 kB (budget 500 kB, 15 kB from error), 19... | partly | a2-6 |
| 39 | PERF-2 | Main thread busy 24% (1x) to 40% (5x) while script is 3-4%:... | partly (tick time down, 17.7/29.9 ms, busy machine) | a2-6 |
| 40 | TEST-9 | e2e uses fixed waits (17, one 6 s) and zero retries | partly (AUD-K2) | a2-6 |
| 41 | CMB-2 | Skill bar tiny (28 px) and clipped in the player card; no... | not checked | - |
| 42 | CMB-5, RWD-7, ITEM-3 | Item filter panel clipped under the combat card... | fixed (banner overlap AUD-S2) | a2-2, a2-3 |
| 43 | CMB-6 | Encounter panel bottom clipped at 1366x768 (second affix,... | fixed at 1366 | a2-2 |
| 44 | CMB-7, JRN-14 | Death shows two competing messages ("Try Again" button vs... | not checked | a2-2 |
| 45 | ITEM-6 | Hover tooltip has no comparison with the equipped item | still open | a2-3 |
| 46 | CRAFT-6 | Smithing Upgrade buttons and full preview below the fold | partly (AUD-M1) | a2-4 |
| 47 | SETS-7 | Sets page is one very long scroll; help box fills the first... | partly (AUD-I3 to I6) | a2-3 |
| 48 | META-5 | Prestige paths sit below the fold under an 8-stat Paragon... | still open (AUD-M4) | a2-4 |
| 49 | META-9 | Bounty Claim and Reroll give no feedback; reroll reason... | fixed | a2-4 |
| 50 | META-13 | Bestiary has no search, filter or jump-to-zone (66 cards in... | fixed (AUD-M3 empty state) | a2-4 |
| 51 | JRN-4 | "Welcome to Combat" and "You Got an Item" tutorials never... | partly | a2-1 |
| 52 | JRN-5, JRN-13 | After a reforge the record toast contradicts the screen; no... | partly | a2-2 |
| 53 | JRN-11 | Combat screen carries ~12 panels at once, several clipped | not checked | - |
| 54 | CORE-4 | Loop catch-up silently drops time beyond 60 s / 5000 steps | not checked | - |
| 55 | CORE-5 | Docs say reinforcement carries over on auto-equip; code... | still open | a2-6 |
| 56 | CODEUI-2 | Material/CDK 13 vs Angular core 14.3 | fixed | a2-6 |
| 57 | TEST-2 | No coverage number or threshold exists | partly | a2-6 |
| 58 | TEST-6 | Time and randomness partly uncontrolled in specs (43 sites) | not checked | a2-6 |
| 59 | TEST-10 | Merge gate leaves out e2e and smoke | not checked | a2-6 |
| 60 | PLAY-3 | Balanced risk policy dominates; Safe and Aggressive stall;... | not checked | - |
| 61 | PLAY-5, CRAFT-5 | Research very long (25x2^level) and gated at 150; page copy... | fixed | a2-4 |
| 62 | PLAY-6 | Offline pays 50% for <=8 h; Fast mode makes online far... | not checked | - |
| 63 | PLAY-7 | Skill points only above lifetime peak; docs say every level | not checked | - |
| 64 | PLAY-13 | Prestige XP accrues from first kill; whole tree affordable... | not checked | - |
| 65 | RWD-6 | Auto-equip checkbox vanishes when Auto-discard is off | fixed | a2-3 |
| 66 | SHELL-11, ONB-11 | Banners cover header (9-line wrap at 400 px); unlock toast... | still open in part (AUD-S2) | a2-1 |
| 67 | ITEM-4 | Weight inputs accept out-of-range values and clear to null;... | not checked | - |
| 68 | CRAFT-3 | Research currency named three ways (header "research", page... | partly | a2-4 |
| 69 | SETS-3 | No way to unequip a relic; re-click does nothing; ascended... | partly | a2-3 |
| 70 | SETS-4 | Equipping a relic gives no confirmation; page never says... | partly | a2-3 |
| 71 | SETS-5 | Awakening spends materials in one click; no preview, no... | not checked (no click) | a2-3 |
| 72 | SETS-8 | Set roll: no shortfall text, generic result line, rolled... | not checked | - |
| 73 | META-1 | "Prestige" is a spend-only XP shop with no commit step;... | fixed | a2-4 |
| 74 | META-4 | Option cards say "Click to switch" when nothing is... | still open | a2-4 |
| 75 | META-12 | Bestiary "How it works" panel takes up to 40% of the screen... | fixed | a2-4 |
| 76 | A11Y-4 | No landmarks, few headings, constant document title | partly (heading order AUD-J5) | a2-1, a2-5 |
| 77 | ART-2 | Empty equipment slot uses a 43 px jpg stretched to 70 px | fixed | a2-5 |
| 78 | ART-3 | Bestiary portraits have empty alt text | fixed | a2-4, a2-5 |
| 79 | CORE-6 | SaveData is a leaky any bag; fields smuggled through casts | not checked | a2-6 |
| 80 | CODEUI-7 | 178 hard-coded colours, ad hoc z-index scale (up to... | partly | a2-6 |
| 81 | TEST-3 | Balance "report" specs print, they do not assert | not checked | a2-6 |
| 82 | TEST-5 | Prestige and inventory specs are one "should create";... | not checked | a2-6 |
| 83 | PLAY-10 | Sim cannot answer DEV_REVIEW 3.1-3.3 under the unlock... | not checked | a2-6 |
| 84 | RWD-5 | Little feedback after Equip/Discard (no slot flash, no... | not checked | - |
| 85 | META-10 | Achievement cards hide rewards; locked cards hard to read;... | fixed | a2-4 |
| 86 | JRN-7 | One concept, several names; confirm and feedback patterns... | not checked | - |
| 87 | A11Y-2 | No live regions for combat/loot/level-ups; HP/mana bars... | fixed | a2-5 |
| 88 | ART-8, CMB-10 | Sound: no cues for item drop/equip, bounty, purchases,... | partly (wiring read only) | a2-5 |
| 89 | CORE-7 | CombatManagerService (942 lines) and... | partly | a2-6 |
| 90 | ITEM-2 | No save/rename/delete loadouts, no sort (loadout model... | still open | a2-3 |
| 91 | ITEM-11 | Unclaimed manual drop vanishes when the next fight starts | not checked | - |
| 92 | CORE-9, CODEUI-10, PLAY-12, PERF-5 | Dead code: loadout/tag-modifier/smithing models,... | partly | a2-6 |
| 93 | CORE-11 | Monster and reforge multipliers can reach Infinity at... | not checked | a2-6 |
| 94 | CORE-12 | Remaining any and casts in hot paths (loot event, timer... | not checked | a2-6 |
| 95 | CORE-13 | Backend sync path is dormant but wired into every save | not checked | a2-6 |
| 96 | CORE-14 | Stale or misleading comments, orphaned doc block,... | not checked | - |
| 97 | CORE-16 | Run history grows without bound and is stored twice | partly | a2-6 |
| 98 | CORE-17 | Offline rates skewed by rebirth; offline kills skip... | not checked | - |
| 99 | CORE-18 | Misc nits: blob URL revoked early, duplicated research... | not checked | a2-6 |
| 100 | CODEUI-9 | Strict TS but no linter and no coverage gate | still open | a2-6 |
| 101 | CODEUI-11 | Click handlers on non-interactive elements; icon-only... | not checked | - |
| 102 | ONB-4 | Import/Export notices below the action row, no help text,... | partly | a2-1 |
| 103 | ONB-5 | Empty slot layout reads as two unrelated things; five slots... | fixed | a2-1 |
| 104 | ONB-6 | Dev Tools button unstyled and wedged under the tagline (dev... | not checked | a2-1 |
| 105 | ONB-9 | Welcome-back: items found while away not listed, rested XP... | source only (modal not shown) | a2-1 |
| 106 | CMB-3 | Skills have only a native title tooltip (no mana state text) | not checked | - |
| 107 | CMB-8 | Floating damage text covers the monster name | not checked | a2-2 |
| 108 | SHELL-6 | Locked nav items are hidden, so the nav gives no preview of... | fixed | a2-1 |
| 109 | SHELL-7 | Unlock flash is short and not applied to every page | not checked | a2-1 |
| 110 | SHELL-9 | Settings popover minimal (unlabelled slider, no... | fixed | a2-1 |
| 111 | SHELL-10 | Menu return gives no feedback | fixed | a2-1 |
| 112 | SHELL-12 | Dev page gating: prod `#/dev` unverified; any URL... | fixed | a2-1, a2-6 |
| 113 | ITEM-8, A11Y-6 | Rarity and set status are colour-first on slots (no... | fixed | a2-5 |
| 114 | ITEM-10 | Vault page: inline styles, hard-coded "6 pieces", no swap... | still open (AUD-I7) | a2-3 |
| 115 | A11Y-5 | Selected state is class-only on risk options, Journal tabs,... | partly | a2-4, a2-5 |
| 116 | A11Y-8 | XP bar is a focusable div with no action | still open (AUD-J5) | a2-5 |
| 117 | A11Y-9 | At 200% zoom the header is not sticky, so navigation... | fixed | a2-5 |
| 118 | CRAFT-2 | Research purchase gives no feedback; success is console.log | not checked (none affordable) | a2-4 |
| 119 | CRAFT-4 | Research shows no next-level preview; "How It Works" box... | fixed | a2-4 |
| 120 | CRAFT-8 | Smithing copy: "Gold (from kills)", "Max (1 levels)",... | fixed | a2-4 |
| 121 | CRAFT-10 | Smithing can-afford: x10/Max disabled with no reason; slots... | not checked | a2-4 |
| 122 | CRAFT-12 | Skills page: no title, no spent-points summary, no guidance | fixed | a2-4 |
| 123 | SETS-9 | Set mastery row shown at 0 while locked; "+x% set bonuses"... | still open (AUD-I6) | a2-3 |
| 124 | SETS-10 | Sets help text does not match display (green/red borders,... | not checked | - |
| 125 | SETS-13 | Relic page scrolls inside a fixed host with no cue; locked... | still open (AUD-I8) | a2-3 |
| 126 | META-6 | Prestige XP icon tiny/dim; emoji vs image icons across pages | partly | a2-4 |
| 127 | META-11 | Records "Highest level 447.7" fractional | fixed | a2-4 |
| 128 | JRN-10 | Header chip "Claim bounty x99" reads as a multiplier; two... | not checked | a2-1 |
| 129 | RWD-10 | Boss banner and advisor overlap panels; advisor names the... | still open in part (AUD-C1, AUD-J4) | a2-2 |
| 130 | ART-4 | Legacy jpg/jfif assets remain (some unreferenced); jpgs... | fixed on combat | a2-5 |
| 131 | PERF-4 | Fonts load from fonts.gstatic.com at runtime (needs network) | fixed | a2-6 |
| 132 | CORE-15 | Math.random used directly in 36 places; only the boss is... | regressed (AUD-K3) | a2-6 |
| 133 | CODEUI-8 | Heavy components and direct DOM access (tutorial-overlay,... | not checked | a2-6 |
| 134 | CODEUI-12 | Large templates; inline style in app shell; rarity pipes... | not checked | a2-6 |
| 135 | TEST-7 | Tests coupled to implementation (62 as any); duplicated... | regressed (AUD-K5) | a2-6 |
| 136 | A11Y-7 | Equipment slots are 14 tab stops with no action | fixed | a2-5 |
| 137 | CRAFT-9 | Smithing Upgrade gives no confirmation; cell shows no item... | partly | a2-4 |
| 138 | SETS-11 | Uncollected set tiles are identical "?" placeholders with... | still open (AUD-I6) | a2-3 |
| 139 | META-14 | Bestiary cards have no detail view; boss count inconsistent | not checked | - |
| 140 | ART-1 | Seven status-effect icons and off_tome.webp shipped but unused | not verified | a2-5 |
| 141 | ART-5 | Item icons repeat; rarity only a border colour | not verified | a2-5 |

## 3. Fix batches

Batches own disjoint paths. Sizes are for one Sonnet lane. "Order" is the earliest slot: batches with the same number may run in parallel (no shared path); a later number waits for the earlier one to merge. Specs live beside the component (`*.component.spec.ts`) and are owned with it. e2e specs that assert changed layout are updated by the batch that changes it.

| Batch | Title | Rows | Owns | Size | Order |
|---|---|---|---|---|---|
| B1 | Tooling and audit harness | TOOL-1, TOOL-2, TOOL-3, AUD-K6 | tools/audit/lib.mjs, docs/audit/2026-11/a2-5/drivers/d.mjs (K6: the gate script in .jarvis, PM decides, it is outside the repo) | S | 1 (before any re-audit). TOOL-1: `sets` label to "Item Sets and Set Item Vault" (or a prefix match). TOOL-2: click "Not yet" only while `[role=dialog]` exists. TOOL-3: let `openGame` enter at 1366 then resize, as the lane drivers do, or wait for the gate message |
| B2 | Prize panel and loot feed | AUD-C2, AUD-I2, AUD-J6 | components/player-info-panel/**, components/loot-feed/** | M | 1. C2 waits on Q-2, I2 on Q-7 |
| B3 | Stats panel, Reforge button and dialog | AUD-I1+C4, AUD-J1, AUD-J2, AUD-J5 (h3 to h2 and tabindex part) | components/player-stats/**, components/rebirth-preview/**, services/tutorial.service.ts | M | 1. J2 waits on Q-4, J1 default focus on Q-5 |
| B4 | Header chip, banners and combat card text | AUD-C1+J4, AUD-S2, AUD-C3 | components/header/**, components/next-goal/**, components/combat-fx/**, components/combat-display/**, components/encounter-panel/**, components/item-filter/** | M | 1 |
| B5 | App shell, main menu and slot data | AUD-S1 (S option), AUD-S3, AUD-S4, R1 #10, AUD-J3, AUD-J5 (h1 position) | components/main-menu/**, app.component.*, styles.css, services/save-load.service.ts (+spec) | M | 1. S1 waits on Q-1; the L option is B18, not here |
| B6 | Sets page | AUD-I3, AUD-I4, AUD-I5, AUD-I6 (R1 #123, #138); set-power.ts removal | components/set-conversion/** | M | 1, after Q-6 (I4 layout). Do I5 and I3 first (no question) |
| B7 | Vault and loadouts | AUD-I7 (R1 #114), R1 #90, loadout.model.ts decision | components/loadout-manager/**, models/loadout.model.ts, game-save.service.ts:377 stub | M | 2 (after B6, the vault tab sits on the Sets page). Waits on Q-8 |
| B8 | Relics page | AUD-I8 (R1 #125), relic precision part of AUD-M2 | components/relic-page/** | S | 1 |
| B9 | Skills, research, smithing, journal | AUD-N1, AUD-M1, AUD-M2 (rest) | components/skills/**, components/research-bank/**, components/smithing/**, components/journal/**, pipes/compact-number/** | M | 1. M1 waits on Q-3 |
| B10 | Bestiary and prestige | AUD-M3, AUD-M4 (R1 #48), R1 #74, #7 partly | components/player-bestiary/**, components/prestige-page/** | M | 1 |
| B11 | Tooltip comparison | R1 #45 | components/tooltip/**, components/inventory/** | M | 1. Check against R1 Q-7 answer (delta lines) |
| B12 | New specs | AUD-K1 | new `*.spec.ts` beside encounter, game-events and loot-feed services, encounter-panel, achievement-toast, tutorial-overlay, utils/combat-math.spec.ts | M | 1 (only new files; run after B2, B3, B4 if their specs would collide) |
| B13 | e2e waits | AUD-K2 | e2e/**, e2e/playwright.config.ts | M | 2 (after the UI batches settle layout) |
| B14 | Math.random through one rng | AUD-K3 (R1 #132) | services/**, engine/**, utils/** (non-spec; specs that stub it) | M | 2 (solo in services) |
| B15 | Lazy loader, build noise, docs | AUD-K4, R1 #38 part, #55, #92 part (inventory-slot.html:2 NG8107) | lazy/lazy-pages.ts, components/inventory-slot/**, docs/GAME_OVERVIEW.md | S | 1 |
| B16 | Mock factories | AUD-K5 (R1 #135) | src/app/testing/**, existing `*.spec.ts` | M | 3 (after every UI batch that edits specs) |
| B17 | OnPush and CSS budget sweep | R1 #36, #38 part (10 CSS files over 4 kB) | components/** (leaf first), not angular.json | L | 3 (solo; touches all components) |
| B18 | Narrow-width layout (only if Q-1 picks it) | AUD-S1 L option | header, combat-page, player-stats, set-conversion, relic-page css (media queries), styles.css gate | L | 4, solo, after B17 |
| B19 | Dependency upgrade and lint | R1 #16, #100 | package.json, angular.json, tsconfig*.json, lint config | L | 5, solo, last. Waits on Q-9 |

Suggested start: B1 first (it unblocks honest re-audits), then in parallel B2, B3, B4, B5, B8, B9, B10, B11, B12, B15 (no shared paths; a pool of 4-6 per the machine budget). Then B6, then B7, B13, B14. Then B16, B17, then B18 and B19 if chosen. Re-run the a2-1..a2-5 drivers after B1-B11, and fill the pending timing rows before and after B17.

## 4. Owner questions

Only calls that are the owner's. Each has a recommended answer and one alternative. Round-1 questions still open are in docs/audit/2026-10/QUESTIONS.md; they are not repeated.

**Q-1. AUD-S1 (waits B5, B18): the whole game, menu included, is gated below 900 px. Do we support phone widths?**
- Recommend: keep desktop-only, but show the main menu (slot list, export, import) below 900 px with the "needs a wider window" notice and a landscape hint. S, and the player can always reach a backup.
- Alternative: build the narrow layout (B18, L, touches most component CSS, makes 390x844 auditable and adds a test surface).

**Q-2. AUD-C2 (B2): the prize panel at 1366x768 hides the current item and stat changes behind the pinned buttons. Which layout?**
- Recommend: current and new item side by side, with a compact stat-change list under them, buttons pinned below; the whole comparison fits at 1280x720.
- Alternative: keep the stacked layout, collapse item art to a one-line row, and give the panel one scroll with a visible cue.

**Q-3. AUD-M1 (B9): the Smithing "Upgrade Preview" covers the second row of slots at 1366x768. Where does it go?**
- Recommend: a right-hand column beside the slot grid at 1280 px and wider.
- Alternative: below the grid, scrolled into view when a slot is selected.

**Q-4. AUD-J2 (B3): the red "Reforge -> Legendary" bar shows at level 3. When does it appear and how does it look?**
- Recommend: hidden until the first real Reforge milestone (or the tutorial step that explains it), in a neutral or gold style rather than red; keep the dialog's "Everything else starts over" wording.
- Alternative: always visible but dimmed, with a "Unlocks at level N" tooltip.

**Q-5. AUD-J1 (B3): where does focus go when the Reforge dialog opens?**
- Recommend: "Not yet" (the safe choice), Tab trapped inside, focus back on the Reforge button on close.
- Alternative: "Reforge" (one fewer key press for repeat players, easier to confirm by accident).

**Q-6. AUD-I3, I4, I5, I6 (B6): the Sets page layout at 1920 and 2560. Card grid or list rows?**
- Recommend: a 2-3 column grid of set cards at wide widths with a 6-pip progress strip in each header, a one-line toolbar for roll and help, and one scroll container. Caret next to the title, "Expand all / Collapse all".
- Alternative: compact list rows with a detail pane on the right (fewer cards on screen, more reading width).

**Q-7. AUD-I2 (B2): the empty "Item comparisons" box in the middle of the combat screen. Fixed slot or collapse?**
- Recommend: collapse to one line when empty and give the height to Recent drops.
- Alternative: keep a fixed slot so the layout never jumps, but make it a fixed short height.

**Q-8. AUD-I7 and R1 #90 (B7): the vault and named loadouts. Layout and fate?**
- Recommend: collapse empty slots into a summary or two-column grid, style tabs and sort like the other pages, and delete the dead loadout model, its save field and the game-save TODO (the Sets page Equip and vault Swap cover the use).
- Alternative: build save, rename and delete of loadouts in the vault (L).

**Q-9. R1 #16 (B19): production dependencies carry 4 high advisories; the fix is a major Angular upgrade (14 to 22, breaking). Do it, and when?**
- Recommend: schedule one solo lane after the UI batches, in steps (14 to 15 and so on), with the gate green at each step; until then record the advisories as accepted for a single-player static site.
- Alternative: stay on Angular 14 for now and treat advisories as accepted, revisiting at the next dependency review.
