# relic-locked-card
Built: visible dashed-gold card above the relic list while Relic Awakening is locked. Text "All relics ascended. Relic Awakening unlocks at level N" (short form otherwise), lifetime peak (max of player.peakLevel and level), relic materials, "+X% per star". Level from relicService.awakeningUnlockLevel (getUnlockLevel). Inline span removed from intro. Component now injects PlayerManagementService optionally.
Specs: locked+all ascended, locked short form, hidden when unlocked (5 pass in relic-page). Dev build compiles.
Outside paths: none. Not done: no visual check at phone width (flex-wrap, max-width 100%).
