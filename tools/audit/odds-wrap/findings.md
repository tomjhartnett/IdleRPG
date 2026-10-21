# Odds-wrap survey: before (findings)

Run: `node tools/audit/odds-wrap/survey.mjs --label before --fights 20 --port 4530 --max-minutes 70`
on wave/w12 code (branch base c601ef5), 2026-10-21, EXIT 0. Raw data: `before/results.json`; sample shots: `before/shots/`.
The shots are crops of the encounter header row only (about 390-780 px wide).

## Result per size

| Size | Encounters | Wrapped | Wrap rate | Stalls |
|---|---|---|---|---|
| 390x844 | 0 | - | - | unsupported (game blocks < 900px) |
| 900x700 | 20 | 0 | 0% | 0 |
| 1280x720 | 20 | 20 | 100% | 0 |
| 1366x768 | 20 | 20 | 100% | 0 |
| 1920x1080 | 20 | 0 | 0% | 0 |
| 2560x1440 | 20 | 0 | 0% | 1 (after 3 encounters; see below) |

## Parts present, and do they predict wrapping?

Name length 5-42 chars; tiers Weak/Standard/Strong/Elite/Nemesis; rare/goblin timer in 0-2 of 20 per size; loot chip 12-16 of 20; danger chip Favored/Even/Dangerous; danger icon 1-3; affixes 4-6 of 20.
No part predicts wrapping within a size: at 1280 and 1366 every record wrapped (incl. 15-char names, no loot chip, no rare), and at 900/1920/2560 none did (incl. 38-char names, rare spawns, affixes). Size alone decides it.

## Why: header width vs content width (px, min-max)

| Size | Header | Identity + rating needed | Result |
|---|---|---|---|
| 900 | 778 | 564-736 | fits |
| 1280 | 382 | 503-660 | never fits |
| 1366 | 468 | 572-709 | never fits (identity 3 rows at times) |
| 1920 | 1022 | 551-740 | fits |
| 2560 | 1662 | 546-762 | fits |

Cause: `.encounter-header` (encounter-panel.component.css line 11-17) is `display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px`, so when identity + rating (about 500-760 px) plus the gap exceeds the panel width, the rating ("Your odds" chip) drops to its own line. The panel width is the combat column: `.combat-page-layout` is `320px minmax(0,1fr)` (combat-page.component.css line 7) beside the stats and equipment columns. Between the 1100px stack breakpoint (app.component.css line 58, combat-page.component.css line 57) and roughly 1500px the combat column is only about 380-470 px wide, narrower than the content. At 900 the layout is stacked (full width, 778), at 1920+ the column is wide enough. So the wrap is a width problem in the 1101-~1500 px band, not a content problem. The header has no `min-width`/shrink rule and the name has no truncation, so it can never fit there.

## The stall (2560x1440, `2560x1440-stalled-01.jpg`)

Not a game hang and not a modal. The fight was won and the prize panel ("You win! Here's your prize", Equip / Discard buttons, Jackpot list) was waiting on the left; the next fight does not start until the prize is claimed. The survey did not claim it (overlayText empty), so it waited. Finding: survey does not handle an unclaimed prize at this size (and a prize needing a decision). Fix in survey.mjs: click Discard/Equip when the prize panel is visible. The current encounter shown is "Frostbitten Kobold Miner of the Mind" Lv 7 Weak, the header fits on one line there.

## Anything else visibly wrong (by eye, copied shots)

- 1280x720-09 (Treasure Goblin): besides the wrap, the order is odd: "RARE SPAWN - escapes in 7.4s" sits next to the tier chip, the name drops to a second row, and "Your odds" to a third. Label says "Lv 9 · Rare" while the spawn banner says RARE SPAWN (consistent, not an error).
- 900x700-03: single tidy row, nothing wrong.
- No clipped text, overlap or cut-off found in the other shots.
