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
- When capped, the modal shows a "NOT AVAILABLE YET" notice with the reason, the weapon once ("Mythic ★N", "No change: star cap reached", no projected gain and no Starting DPS comparison), and the confirm button is locked with the text "Locked: star cap reached".
- The over-cap save (level 3, 20 stars) keeps its 20 stars (grandfathered) and is blocked from further reforging; its notice reads "This weapon is above its star cap (stars kept), equip a higher-level weapon to reforge it further."
- The legal at-cap save (level 30, 3 stars) is blocked too; its notice keeps "This weapon is at its star cap. Equip a higher-level weapon to reforge it further; gaining more levels will not help."
- The 390x844 shots show only the app's "This game needs a wider window ... at least 900 px" message, because the app refuses widths under 900 px. They carry no reforge UI, before or after.
- The button shots are crops of the stats panel (300 px wide), not full viewport.

## Observations (re-shot after the rc-4c modal fixes at the wave head; all 8 non-390 after PNGs opened)

- Over-cap (level 3, 20 stars): button area reads "Star cap reached (Mythic 20 stars)". Modal (1280x720 and 1920x1080): "NOT AVAILABLE YET" notice with the above-cap wording, a single Weapon block "Mythic ★20 / No change: star cap reached", "Star cap for this weapon: 0 (item level 3, one star per 10 levels)", and the locked "Locked: star cap reached" button. No "->" projection and no Starting DPS block.
- At-cap (level 30, 3 stars): button "Star cap reached (Mythic 3 stars)". Modal: at-cap wording, single Weapon block "Mythic ★3 / No change: star cap reached", cap note "3 (item level 30, one star per 10 levels)", same locked button, at both sizes.
- At 1280x720 the modal body is cut by the viewport on the over-cap shot (the YOU KEEP / YOU LOSE lists are below the fold; the modal scrolls). At 1920x1080 the whole modal fits. The 1280x720 button crops cut the panel text at the crop edge (HP row clipped).
- No errors, overlaps or broken layout seen in any of the 8 shots. Text behind the modal (combat log, drops) varies between runs; it is live game state, not part of the change.
- Script: pauses combat and turns auto-equip off before injecting the weapon, and throws if the main hand is not the injected Mythic weapon before any shot.
- All four 390x844 shots: only the "needs a wider window" message; no error, nothing else on screen. The script prints "Reforge button not visible at 390x844" for the two button shots (expected).
