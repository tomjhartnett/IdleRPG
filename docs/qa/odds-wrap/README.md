# Odds-wrap done check: before vs after

## What the owner asked
The "Your odds" rating wrapped unpredictably in the combat encounter header. Owner layout: **"Always on its own row under the enemy line, in the same place every fight."**

## Fix
Commit `cf14d99` (od-2, with `fe33665` odds on its own row under the enemy line, fixed position; `cf14d99` keeps enemy meta visible at narrow widths, drops `!important`).

## Runs
Both: `node tools/audit/odds-wrap/survey.mjs --label <label> --fights 20 --port 4530 --max-minutes 70`, EXIT 0, 2026-10-21.
- before: `--label before` at code `0248bff` (od-1 results committed in `tools/audit/odds-wrap/before/`).
- after: `--label after` at `cf14d99` (`tools/audit/odds-wrap/out/after/`, git-ignored; shots copied here).
390x844: unsupported (game blocks widths under 900px), both runs.

## Per size
Rating-minus-identity top offset (px): 1 means beside the identity (same row), 32 means a row below, 38/66 means below with identity on 2-3 rows.

| Size | Before: rating below / encounters | Before offset | After: rating below / encounters | After offset |
|---|---|---|---|---|
| 900x700 | 0 / 20 (beside) | 1 | 20 / 20 | 32 |
| 1280x720 | 20 / 20 (below) | 66 | 20 / 20 | 32 |
| 1366x768 | 20 / 20 (below) | 38-66 | 20 / 20 | 32 |
| 1920x1080 | 0 / 20 (beside) | 1 | 20 / 20 | 32 |
| 2560x1440 | 0 / 20 (beside) | 1 | 20 / 20 | 32 |

Before: the position depended only on screen size (beside at 900/1920/2560, below at 1280/1366, with the identity itself on 2-3 rows at times). After: one layout, offset 32 px in every fight at every size. (The survey's "wrapped" field is true for all after records; it now means "rating on its own row", which is the goal.)

## Stalls
- Before: 1 at 2560x1440 (after 3 encounters). Unclaimed prize panel (survey did not claim it); not a game hang. Shot: `shots/before-2560x1440-stalled-01.jpg`.
- After: 1 at 1280x720 (fight 5): the prize panel ("You win! Here's your prize", Equip/Discard) is unclaimed, the same survey limitation, not an odds-layout fault. Shot: `shots/after-1280x720-stalled-01.jpg`.
- After: 1 at 900x700 (fight 20): shot `shots/after-900x700-stalled-01.jpg` is a tall full-page capture with no prize panel visible; the survey recorded empty overlay text. Cause not confirmed from the shot. The page there shows overlapping text (see Visible issues). Odds row itself is correct (own row under the enemy line).

## Side by side (before | after; different fights, same size)

**900x700**

| before (01) | after (01) |
|---|---|
| ![](shots/before-900x700-01.jpg) | ![](shots/after-900x700-01.jpg) |

**900x700**

| before (03) | after (03) |
|---|---|
| ![](shots/before-900x700-03.jpg) | ![](shots/after-900x700-03.jpg) |

**1280x720**

| before (01) | after (01) |
|---|---|
| ![](shots/before-1280x720-01.jpg) | ![](shots/after-1280x720-01.jpg) |

**1280x720**

| before (09) | after (09) |
|---|---|
| ![](shots/before-1280x720-09.jpg) | ![](shots/after-1280x720-09.jpg) |

**1366x768**

| before (01) | after (01) |
|---|---|
| ![](shots/before-1366x768-01.jpg) | ![](shots/after-1366x768-01.jpg) |

**1366x768**

| before (02) | after (03) |
|---|---|
| ![](shots/before-1366x768-02.jpg) | ![](shots/after-1366x768-03.jpg) |

**1920x1080**

| before (01) | after (01) |
|---|---|
| ![](shots/before-1920x1080-01.jpg) | ![](shots/after-1920x1080-01.jpg) |

**1920x1080**

| before (02) | after (03) |
|---|---|
| ![](shots/before-1920x1080-02.jpg) | ![](shots/after-1920x1080-03.jpg) |

**2560x1440**

| before (01) | after (01) |
|---|---|
| ![](shots/before-2560x1440-01.jpg) | ![](shots/after-2560x1440-01.jpg) |

**2560x1440**

| before (03) | after (03) |
|---|---|
| ![](shots/before-2560x1440-03.jpg) | ![](shots/after-2560x1440-03.jpg) |

## Real Chrome panel shots (PNG, not JPEG crops)
The JPEG element crops at 1280 and 1366 look clipped at the right edge ("Uncomm"). That is a crop artifact: the PM checked the DOM in Chrome and the meta ends at the header's right edge, fully visible.

![1280 panel](shots/1280-panel.png)

![1366 panel](shots/1366-panel.png)

## Visible issues in the after shots (all copied shots opened by eye)
- Crop artifact only: right edge of 1280x720-01 and 1366 crops cut the meta text (see above).
- 1280x720-01: an "ACHIEVEMENT UNLOCKED" toast covers the "Item quality" chip beside the odds chip, and 900x700-03 shows the toast at the right edge. Pre-existing (the achievement toast and LEVEL N! banner predate w12); transient, not an odds-layout fault.
- 1280x720 (all three shots): long enemy names are truncated with an ellipsis ("Cursed Kobold Miner t...", "Mad Dire Bear of the F...", "Ancient Highway ..."), so the rating row stays fixed but the name is cut fairly short in the narrow 1280 column. Intended trade-off of the one-row layout; flag if the owner wants more of the name.
- 900x700 stalled shot: Item Filter Settings panel overlaps the "Dmg: 18-32 at 1.38 Speed" stat text, and "Dodge Chance / Damage Reduction / Effective HP" lines spill below the risk policy panel. A stacked-layout overlap at 900 wide on a tall capture; not caused by the odds row, but worth a separate look.
- Nothing else wrong: no rating row covered by a toast in the other shots, no overlap at 1366, 1920, 2560.
