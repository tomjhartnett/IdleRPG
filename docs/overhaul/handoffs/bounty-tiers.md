# Q2 bounty-tiers (branch lane/bounty-tiers)

## Built
- Bounties stack. Count kinds (kills, zoneKills, strongWins, affixKills, bossClear): progress keeps counting (cap 99 tiers), ready tiers = floor(progress/target). Claim pays reward x tiers (integers), then progress -= tiers*target; the remainder carries over.
- Threshold kinds (reachLevel step 5, reinforce step 2; reinforce is max-style so it cannot be count-style): tier k at target+(k-1)*step; `tiersClaimed` records paid tiers; next goal = target + tiersClaimed*step.
- After a claim the bounty stays (repeatable, daily too). Reroll (only when 0 tiers ready) swaps it and loses partial progress. `claimed` is a legacy field, always false now.
- Old saves: `normalizeBounty` on restore. Completed unclaimed = 1 ready tier; claimed count bounty restarts at 0; claimed threshold bounty gets tiersClaimed=1; missing step defaults per kind.
- UI: Journal card shows progress to next tier, "xN ready" chip, "Claim xN" button, reward preview = total for ready tiers (1 tier when none). Header badge/next-goal use claimableCount (any N>=1); next-goal text shows xN.
- Model helpers: completedTiers, readyTiers, nextTierGoal, tierProgress, rewardFor, normalizeBounty.

## Tests
bounty.service, journal, next-goal, header specs: 33 of 33 pass. `ng build` passes (budget warnings pre-existing; journal css grew a little).

## Files touched outside my paths
None (header needed no change).
