# Audit round 2: items, sets and relics (a2-3)
- Scope: player stats, inventory and equipment slots, item tooltip, item filter, Sets page accordions, Set Item Vault, Relics page.
- Method: dev build of w17/a2-3 (wave/w17 at 7ca81b8); headless Chrome via tools/audit/lib.mjs, `late` preset only. drivers/a.mjs (probe of stats, inventory, filter, hover tooltip, relics at 390, 1280, 1366, 1920, 2560), drivers/b.mjs (Sets page, expand first accordion, Vault tab). Clicks were UI-only (expand accordion, switch tab); no game state changed. Shots after a click: sets-open1-2560, vault-1366. Hover shot: tooltip-1366. 390x844: the game shows only "This game needs a wider window ... at least 900 px" (shots/combat-390.png, sets-390.png), so nothing could be audited there; drivers enter at 1366 then resize. Console errors: none at any size.
- Counts: P0 0, P1 0, P2 5, P3 4 (9 findings).
- Tooling note: tools/audit/lib.mjs NAV still maps sets to "Item Sets", but the header label is now "Item Sets and Set Item Vault", so `g.goto('sets')` throws. Driver b.mjs clicks the label directly. (tools is read-only for this lane.)

## Part 1: RANKED.md rows in this area
| Row | Verdict | Evidence |
|---|---|---|
| #6 ITEM-1/SETS-1 vault no entry | fixed | header "Sets & Vault" and a "Set Item Vault" tab on the Sets page (vault-1366.png) |
| #14 narrow width <900 | changed | below 900 px a blocking "needs a wider window" message replaces the game (combat-390.png). Not a layout fix; owner decision Q-1 |
| #21 stuck/double tooltips | fixed (w16) | single tooltip on hover (tooltip-1366.png); no regression seen |
| #24 RWD-8/ITEM-5 Undo button, stat scroll cue | partly | no unstyled button seen at 1366; stat list still scrolls at 1280/1366 (stat-container 549/732, 597/732), Defense cut mid-line (combat-1366.png), no cue (AUD-I1) |
| #25 tooltip edge handling | not verified | head-slot tooltip sits inside the viewport; edges not probed |
| #28 number formatting | partly | stats, gold, relic XP compact ("25.2K / 29.4K XP"); relic "0.46 s Attack Speed" and "22.55 % Rare Drop" mixed precision |
| #30 SETS-2 relic card state | partly | cards say "ASCENDED (ALWAYS ACTIVE)" with gold border; equipped/idle states not visible in the all-ascended preset |
| #42 item filter clipped | fixed | filter fully visible with Prioritise row at 1280, 1366, 1920 (combat-1366.png); weights behind "Advanced" |
| #45 ITEM-6 tooltip no comparison | still open | tooltip shows only the item (tooltip-1366.png); the hovered item was equipped so compare not testable; empty comparison panel see AUD-I2 |
| #47 SETS-7 Sets long scroll, help | partly | help collapsed, sets are collapsed accordions; but see AUD-I3 to I6 |
| #65 RWD-6 auto-equip hides | fixed | all three checkboxes always shown |
| #69/#70 relic unequip, equip feedback | partly | copy now says "click an equipped relic to unequip it, XP is kept" and "only equipped relics gain XP"; not clicked |
| #71 awaken confirm | not verified | "Awaken ★1 (5)" shows cost; no click made |
| #77 ART-2 empty slot jpg | not checked | no empty slot in late |
| #90 ITEM-2 loadouts save/rename | still open | vault tab has only "Sort vaulted sets" |
| #113 ITEM-8 rarity colour only | partly | each slot has a corner glyph (diamond, star, triangle) |
| #114 ITEM-10 vault inline style | still open | white default Sort and tab buttons, 14 near-identical cards (AUD-I7) |
| #123 SETS-9 mastery at 0 | still open | "Mastery 0 (+0% to this set's bonus effects)" on an empty set (sets-open1-2560.png) |
| #125 SETS-13 relic scroll cue | still open | relic-list 472/1100 at 1366 scrolls inside its host, last row cut (relics-1366.png) |
| #136 A11Y-7 14 slot tab stops | not checked | |
| #138 SETS-11 "?" placeholders | still open | six identical "?" tiles (sets-open1-2560.png) |

## Part 2: Findings
### AUD-I1 Stat panel scrolls with no cue and cuts a line in half
- Severity: P2
- Category: ui
- Evidence: shots/combat-1366.png (Defense block ends with a half-visible "Stamina" line). Probe: .stat-container 597/732 at 1366x768, 549/732 at 1280x720; no scroller at 1920+.
- Suggestion: compact the Attacks box or add a fade/scrollbar cue; the area under the list above Reforge has a spare gap.
- Size: S | Owner question: no

### AUD-I2 Empty "Item comparisons" panel wastes the centre of the combat screen
- Severity: P3
- Category: clutter
- Evidence: shots/combat-1366.png: a large box showing only "Item comparisons will appear here after combat" while Recent drops is squeezed below.
- Suggestion: collapse the empty state to one line and give height to Recent drops.
- Size: S | Owner question: yes: fixed slot, or collapse when empty

### AUD-I3 Sets accordions: the open/close affordance is a tiny caret at the far right edge
- Severity: P2 (owner goal og_c01032ef)
- Category: ux
- Evidence: shots/sets-1920.png, sets-open1-2560.png: each set header is a 90 px row spanning the full card (1300 px at 1920, 2000 at 2560), title at the left, an 8 px caret at the far right, about 1000 px from the title. Header has role=button and aria-expanded (good).
- Suggestion: caret beside the title, hover state, "Expand all / Collapse all".
- Size: S | Owner question: no

### AUD-I4 Sets page does not use the width at 1920 and 2560 and keeps 11-14 px text
- Severity: P2 (owner "1k" goal)
- Category: ui
- Evidence: sets-1920.png, sets-open1-2560.png: one column of full-width rows, large dead space; token line, roll button, tabs and bonus text are 11-13 px on a 2560 canvas; an expanded set is six 125x144 tiles in a 2000 px row plus a 2000 px bonus box.
- Suggestion: 2-3 column grid of set cards at wide widths, or compact list rows with a detail pane; scale type with viewport.
- Size: M | Owner question: yes: card grid or list rows

### AUD-I5 Sets page scrolls inside a fixed card, hiding most of the collection
- Severity: P2
- Category: ux
- Evidence: .card-body 888/1318 at 1920x1080, 576/1318 at 1366x768, 1248/1318 at 2560x1440 (drivers/b.mjs). About 450 px of header (tokens, roll, help, tabs) precede the first set; at 1366x768 about two collapsed sets show. The last visible set is cut at the card edge (sets-1920.png) with no cue. One opened set grows content to 1782 px.
- Suggestion: one-line toolbar for roll and help, sticky summary, a single scroll container.
- Size: M | Owner question: no

### AUD-I6 Collapsed set header hides what matters
- Severity: P2
- Category: clarity
- Evidence: sets-1920.png: headers show description and "Collected 0 / 6 Equipped 0 / 6" text only; no progress bar, piece icons, next-bonus hint or complete marker; "Drops from set bosses (every 25 levels) or roll for it" repeats the token line. Opened: mastery at 0 (+0%), six "?" tiles, bonus lines with no active/inactive marking.
- Suggestion: 6-pip strip in header, show next unmet bonus, hide mastery until a piece is collected.
- Size: M | Owner question: no

### AUD-I7 Vault is 14 tall near-identical cards with default-styled controls
- Severity: P3
- Category: ui
- Evidence: shots/vault-1366.png: one 190 px card per slot ("Vaulted Sets: No set items stored" x14), white default sort and tab buttons; no save/rename loadout.
- Suggestion: collapse empty slots into a summary or two-column grid; style tabs and sort like other pages.
- Size: M | Owner question: yes: per-slot cards or a table

### AUD-I8 Relic cards stretch to 440 px tall at 2560 (90% empty); relic list scrolls inside the page at 1280/1366; small buttons
- Severity: P3
- Category: ui
- Evidence: shots/relics-2560.png (text in the top 190 px of each card); relics-1366.png and probe relic-list 472/1100; 15 buttons under 24 px tall.
- Suggestion: cap card height, enlarge Awaken.
- Size: S | Owner question: no

### AUD-I9 Below 900 px the game is replaced by a message
- Severity: P3 (known design, RANKED #14 / Q-1)
- Category: ux
- Evidence: shots/combat-390.png, sets-390.png. All 390x844 checks here are blocked.
- Suggestion: confirm this is the intended mobile answer.
- Size: L | Owner question: yes: keep message or build a narrow layout

## Not covered
- 390x844 (blocked, AUD-I9); `fresh`, `early`, `unlocked` presets; tooltip comparison with a non-equipped item and bottom/right edge clipping; Equip/Discard clicks; item filter weight inputs; relic equip, unequip and Awaken clicks (state changing); Vault Swap; set roll; complete-set states and bonus display; locked relic slot 2 and equipped-relic card states (all relics ascended in `late`); keyboard and screen reader flow; hover/stuck tooltip regressions (none seen, not dug).
