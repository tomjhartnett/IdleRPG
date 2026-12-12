# Walk fu-241: skill bar with 3+ skills (clipping)

Headless Chrome against the dev server on :4311, script `tmp/fu241.mjs`, late save (level 420, slot 0), tutorials skipped, mouse parked at 5,5.

## Setup fix
The earlier run landed on "Choose Your Class" because the script edited `classState` without removing the save's `checksum`; the loader rejected both slot keys (`save-load.service.ts` checksumOf) and fell through to the new-game flow. Fix: `delete o.checksum` on the main and backup saves (a save with no checksum is accepted). Also corrected the mage list to real ability ids (fireball, frost_nova, mana_surge, arcane_intellect, ice_barrier, healing_touch, smite). Warrior seed: heroic_strike, iron_defense, battle_shout (plus the rest of the late save's skills).

## Steps
1. For each of warrior (3 seeded skills) and mage (6 seeded), at 1366x768 and 1920x1080: seed localStorage, reload, click the slot, skip tutorials, wait 4 s.
2. Measure `.skill-bar`, each `.skill`, its `img` and `.cd` boxes plus scrollWidth/clientWidth; screenshot full size and at 0.5 scale (`.review.png`).

## States
| State | Shot | Bar box (x,y,w,h) | Skills shown | Skill box (w x h) | Clipping |
|---|---|---|---|---|---|
| warrior 1366 | shots/fu-241-w3-1366.png | 865,341,126.8x30 | 5 | 22.2 x 28 | none (sw=cw=20) |
| warrior 1920 | shots/fu-241-w3-1920.png | 865,360,294.7x30 | 5 | 28 x 28 | none (sw=cw=26) |
| mage 1366 | shots/fu-241-mage6-1366.png | 865,341,126.8x30 | 6 | 17.8 x 28 | none by scroll, but squeezed |
| mage 1920 | shots/fu-241-mage6-1920.png | 865,360,294.7x30 | 6 | 28 x 28 | none |

Notes: bar scrollWidth equals clientWidth in all four states; bar sits inside the player card (card 857..1000 at 1366) and does not overflow it. `.cd` overlays equal the img box in every cooling slot (no overlap with neighbours; neighbours are 26 to 32 px apart at 1920, 21.8 to 26 px at 1366).

## Verdicts
- warrior 1366, warrior 1920, mage 1920: OK.
- mage 1366: ISSUE, LOW. Six skills in a 127 px bar flex-shrink each slot to 17.8 px wide by 28 px tall; icons are 15.8 x 26 (non-square, tall slivers) and the cooldown number (`.cd`, full icon box) has only 15.8 px for two digits. Nothing is clipped or overlapping, but the buttons are narrow for a touch/click target. Proposed fix: give `.skill` a fixed `aspect-ratio: 1` with `flex: 0 0 auto` and let the bar wrap or scale font/size at narrow widths (or widen the bar via the player card), in `skill-bar.component.scss`.
- No overlap or clipped labels found. No code changed.
