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

- The star cap is shown on the Reforge button area (disabled "Star cap reached (Mythic N stars)") and in the modal ("Star cap for this weapon: N (item level L, one star per 10 levels)").
- When capped, the modal shows a "NOT AVAILABLE YET" notice with the reason, and the confirm button is locked with the text "Locked: star cap reached".
- The over-cap save (level 3, 20 stars) keeps its 20 stars (grandfathered) and is blocked from further reforging.
- The legal at-cap save (level 30, 3 stars) is blocked too.
- The 390x844 shots show only the app's "This game needs a wider window ... at least 900 px" message, because the app refuses widths under 900 px. They carry no reforge UI, before or after.
- The button shots are crops of the stats panel (300 px wide), not full viewport.

## Observations (re-shot after the modal wording fix; all 8 non-390 after PNGs opened)

- Fixes visible in the capped modals: at-cap-modal-1280x720, at-cap-modal-1920x1080 and over-cap-modal-1920x1080 show the "NOT AVAILABLE YET" notice with only the star-cap sentence (the "Without that, you could reforge over and over..." paragraph is gone), and the cap note reads "Star cap for this weapon: 3 (item level 30, one star per 10 levels)" (over-cap: "0 (item level 3, one star per 10 levels)"). No overlap or duplicate text.
- Body scrolls under the footer at 1280x720 (Previous best / Estimated recovery rows are cut at the footer edge), as before.
- Button shots: at-cap-button-1280x720 and at-cap-button-1920x1080 show the disabled "Star cap reached (Mythic 3 stars)"; over-cap-button-1920x1080 shows "Star cap reached (Mythic 20 stars)". The 1280x720 crops cut the panel text at the crop edge (HP row clipped), as before.
- STALE: over-cap-modal-1280x720 and over-cap-button-1280x720 are kept from the previous shoot (old wording, pre-fix). Three re-runs of the script produced a different save at that size (the game auto-equipped a drop: an uncapped Epic weapon, Reforge enabled), so those shots did not show the over-cap state. The script is unchanged; re-run it until the over-cap 1280 pair shows "Star cap reached (Mythic 20 stars)" to refresh them.
- All four 390x844 shots: only the "needs a wider window" message; no error, nothing else on screen. The script prints "Reforge button not visible at 390x844" for the two button shots (expected).
