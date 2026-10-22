# Reforge star cap: before / after

Shots made with `node tools/audit/reforge-cap/shoot.mjs docs/qa/reforge-cap/after` (before: same script at the pre-cap commit).
Saves: over-cap = Mythic weapon, item level 3, 20 stars (cap floor(3/10)=0); at-cap = Mythic weapon, item level 30, 3 stars (cap 3).
Player level 420 ("late" audit state).

## Pairs

| Shot | Before | After |
|---|---|---|
| over-cap button 1280x720 | ![](before/over-cap-button-1280x720.png) | ![](after/over-cap-button-1280x720.png) |
| over-cap button 1920x1080 | ![](before/over-cap-button-1920x1080.png) | ![](after/over-cap-button-1920x1080.png) |
| over-cap button 390x844 | ![](before/over-cap-button-390x844.png) | ![](after/over-cap-button-390x844.png) |
| over-cap modal 1280x720 | ![](before/over-cap-modal-1280x720.png) | ![](after/over-cap-modal-1280x720.png) |
| over-cap modal 1920x1080 | ![](before/over-cap-modal-1920x1080.png) | ![](after/over-cap-modal-1920x1080.png) |
| over-cap modal 390x844 | ![](before/over-cap-modal-390x844.png) | ![](after/over-cap-modal-390x844.png) |
| at-cap button 1280x720 | ![](before/at-cap-button-1280x720.png) | ![](after/at-cap-button-1280x720.png) |
| at-cap button 1920x1080 | ![](before/at-cap-button-1920x1080.png) | ![](after/at-cap-button-1920x1080.png) |
| at-cap button 390x844 | ![](before/at-cap-button-390x844.png) | ![](after/at-cap-button-390x844.png) |
| at-cap modal 1280x720 | ![](before/at-cap-modal-1280x720.png) | ![](after/at-cap-modal-1280x720.png) |
| at-cap modal 1920x1080 | ![](before/at-cap-modal-1920x1080.png) | ![](after/at-cap-modal-1920x1080.png) |
| at-cap modal 390x844 | ![](before/at-cap-modal-390x844.png) | ![](after/at-cap-modal-390x844.png) |

## What changed

- The star cap is shown on the Reforge button area (disabled "Star cap reached (Mythic N stars)") and in the modal ("Star cap for this weapon: N (item level L / 10)").
- When capped, the modal shows a "NOT AVAILABLE YET" notice with the reason, and the confirm button is locked with the text "Locked: star cap reached".
- The over-cap save (level 3, 20 stars) keeps its 20 stars (grandfathered) and is blocked from further reforging.
- The legal at-cap save (level 30, 3 stars) is blocked too.
- The 390x844 shots show only the app's "This game needs a wider window ... at least 900 px" message, because the app refuses widths under 900 px. They carry no reforge UI, before or after.
- The button shots are crops of the stats panel (300 px wide), not full viewport.

## Observations (all 12 after PNGs opened)

- over-cap-button-1280x720: panel crop; button area reads "Star cap reached (Mythic 20 stars)" (dashed, disabled). Panel text is cut at the crop edge ("HP" row clipped under DEFENSE). No duplicate text, no overlap.
- over-cap-button-1920x1080: same disabled button, full panel visible. None.
- over-cap-modal-1280x720: warning notice, "Mythic *20 -> Mythic *20", "Star cap for this weapon: 0 (item level 3 / 10)", footer "Close" and "Locked: star cap reached". Body scrolls under the footer (Previous best level / Last run rows cut at footer edge), as before. No overlap or duplicate text otherwise.
- over-cap-modal-1920x1080: same content, fully visible, nothing cut. None. Note the line "(item level 3 / 10)" reads like a level cap of 10; the 10 is levels per star. Wording only.
- at-cap-button-1280x720: crop; "Star cap reached (Mythic 3 stars)"; HP row clipped at crop edge. None otherwise.
- at-cap-button-1920x1080: none.
- at-cap-modal-1280x720: "Mythic *3 -> Mythic *3", "Star cap for this weapon: 3 (item level 30 / 10)"; the "30 / 10" reads oddly (same wording point). Footer scroll cut as above. No overlap.
- at-cap-modal-1920x1080: none beyond the wording note above. Background combat panels dimmed behind the modal; no error text.
- All four 390x844 shots: only the "needs a wider window" message; no error, nothing else on screen.
- Console: the shoot script printed "Reforge button not visible at 390x844" for the two button shots at 390 (expected); no other errors.
