# polish2
- Combat page left panel (player-info-panel) now rendered only when a loot decision is pending (reward && !combatActive) or the player is dead; combat area reclaims the width (verified 1400px screenshot).
- Combat display HP/mana bar widths now computed from current/max (clamped 0-100) via getters, not the passed percentage inputs.
- Gate: ng test 1298 pass, ng build ok (budget warning only), npm run smoke passed.
