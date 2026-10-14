# W4-A balance2 handoff (branch lane/balance2 = lane/balance + claude/overhaul e351382)

## Built
- Order bug root cause: `ItemFilterService` ctor loads `weights`/`idleRpg_settings` from localStorage; other specs
  left skewed values, so seeded sim runs changed with suite order. Sim now resets weights/autoUpgradeSetItems after
  construction. New regression spec pollutes localStorage and expects identical results.
- The seed-9 "past Mythic" probe was luck-based (a looted Mythic reaches 120 in 374 fights, 0 rebirths, once
  weights are clean). Rewritten: Mythic +1 starter, autoEquip off, expects ranks +1 then +2 at each reforge.
- `upgradeWeapon`: `oldWeapon.level = max(level, player.level)` before the reroll (sim calls it directly).
- `engine/economy.ts` (+spec): `reinforceCost(item, n, mult)` = ceil(itemLevel*20*(n+1)*mult) (keeps the overhaul's
  linear bulk-buy shape), `researchCost(n)` = 25*2^n. Used by smithing component, PMS research, sim (copy removed).
  Sim results gain `firstReinforceLevel`/`firstResearchLevel`; EARLY ECONOMY prints them.
- `XP_GAP_TUNING` in rewards.ts: catch-up cap 3, blast cap 8. Bosses 2.5/2.3, statPercentPerTier 0.6.
  Ability TUNING: backstab .75, poison 1.1, fireball 1.5, rogueCrit 5, rogueDodge 4, mageManaPct .25.

## Before -> after (Balanced, median seeds 1-5; "before" = balance handoff / first post-merge run)
- Walls rank 0..5: 75/100/125/150/175/175 -> 75/125/175/200/225/250.
- To old wall: 37/72/86/77/74% -> 56/46/58/68/62% (target <=60: ranks 4-5 miss by a little).
- Fights-to-60 W/R/M: 230/381/328 -> 331/225/138 (noise: per seed 95..908).
- First reinforce level: 15-21 -> 6-9. First research: ~5 kills (5*2^n) -> level 14-21.
- Risk lootRate Safe .119 / Bal .179 / Agg .181 / Reck .207.

## Issues / not done
- GATE PARTLY RED: fights-to-45 parity spec is still `xit` (reason updated). Per-seed fights swing 3-8x on boss
  luck; tried 8 tunings: with bosses 2/2 parity passes (f45 135/138/115) but the rank-0 wall is 125 (loop-shape
  spec wants 40-90); with 2.5/2.3 the loop passes but f45 spread is 1.3-3x. Needs a boss-luck-free parity measure
  (e.g. fights to 24, or mean of log fights over 9+ seeds) or a smaller boss luck factor - PM/owner call.
- mageSpellPct left at 0.1 to match class.model text (+10%); class.model was not in my paths.
- XP blast cap 8 also speeds a fresh run when a looted weapon sits far above a low monster (rare).

## Files touched outside my paths
- `src/app/engine/rewards.ts` and `rewards.spec.ts` (XP_GAP_TUNING; brief listed rewards.ts, so in scope).
- `src/app/services/item-filter.service.ts`: none. class.model: none.

## Test state
- Full `npx ng test --watch=false`: 1257 pass, 0 fail, 1 skipped (parity xit). `npx ng build`: exit 0.
