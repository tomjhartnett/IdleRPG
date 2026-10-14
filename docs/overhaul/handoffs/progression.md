# L3 progression handoff (branch lane/progression, base f2054ff)

## Built
- D9: `updateAllBonuses()` rebuilds research, set, relic (equipped + ascended, current levels), prestige (chosen options) and bestiary blocks. Called from upgradeWeapon, `RelicManagerService.changed$` (level-up/equip/ascend/reset) and `PrestigeService.changed$` (spend/choose/respec/load/reset). Research purchase already called it. Prestige page no longer applies bonuses.
- D6: `addGold(base)` = base x relic gold x Treasure Hunter x prestige gold, stochastic rounding; negative base is a plain subtraction. `registerMonsterKill` grants no gold. Research copy fixed (Combat Mastery = Strength+Intellect, Defensive = Armor+Stamina).
- D11: cap 10 in `purchaseResearchUpgrade` (`MAX_RESEARCH_LEVEL`, `isResearchMaxed`); UI shows MAX.
- D8: 45 options each carry a typed `effect`. Respec refunds 75% (`getRefundFor`). Page lists active bonuses, option state, tier costs.
- D10: `InventorySet.addItem` carries max reinforce. Smithing: x10, Max, carry note, prestige discount.
- Rebirth vault equip: biggest set first, then best piece per remaining slot, then updateAllBonuses + heal. Phoenix levels capped at 50% of the run's peak level (`rebirthBonusLevels`, peak = player.level at rebirth).
- D12: `smithingUnlocked/relicsUnlocked/prestigeUnlocked` are getters/setters over FeatureUnlockService; `checkUnlocks` delegates and still emits `unlock$`.
- Deleted research-bank and set-conversion models+specs; item-generator no longer imports slot-unlock; require() removed (player-management, loadout-manager). Bestiary header "Bestiary (N kills)", no "+0" parts. Set Conversion copy already said 25.

## API changes
- `RelicManagerService(prestige = new PrestigeService())`, `changed$`. `PlayerManagementService(..., prestige = new PrestigeService(), featureUnlock = new FeatureUnlockService())` (defaulted so sim-engine's positional `new` still compiles; the sim then uses private instances).
- `addGold` now includes research gold: callers must NOT pre-multiply by `getResearchGoldMultiplier()` (combat-manager:409, sim-engine:501 do).
- `getResearchExpMultiplier()` now also includes prestige XP % (combat unchanged). `totalRareDropBonus`/`totalCritDmgBonus` include prestige; `awardSetTokens` applies prestige set-token %.

## Prestige option -> channel
Stat % (Strength/Agility/Intellect/Spirit/Stamina=HP/Armor/Crit/Dodge): bm12,21,22,23,32,33 jg11,12,13,23,31,32,33 ar11,12,13,22,31,33 st all nine, via prestigeBonuses.
critDmg: bm11, bm31. smithCost: bm13, jg21, co32. gold%: jg22, co12, co33. XP%: ar23, co22. relicXP: ar21, ar32, co23. rareDrop: co11, co21. setTokens: co13, co31.

## Changes needed in files I don't own
- combat-manager / sim-engine: pass a level-scaled base to `addGold`; drop the pre-multiplication by the research gold multiplier. `combat-manager-rewards.service.spec.ts:263` ("extra gold from milestone bosses") now fails only because kills no longer pay 1 gold; it passes once boss/kill gold goes through addGold.
- Apply smith discount via `PrestigeService.smithCostMultiplier` anywhere else gold-for-reinforcement is computed (sim-engine:652).
- inventory.component.ts imports `slot-unlock.model` (isSlotUnlocked/getSlotUnlockLevel); I could not delete `slot-unlock.model.ts` + spec without breaking it. Remove that import (all slots unlock at 1), then delete both files.
- game-save: after loading prestige/relics/research call `updateAllBonuses()` (it does at :325; now covers all five blocks). Milestone-boss.model comments still say "every 50 levels".

## Not done
- slot-unlock model deletion (above). Smithing temper/imbue untouched. No relic level cap. Prestige "per kill" style options were rewritten to flat effects.

## Tests
Full `npx ng test --watch=false`: 1195 run, 1194 pass, 1 fail (combat-manager-rewards milestone gold, other lane). `npx ng build` passes (budget warning only). New: `player-management-progression.service.spec.ts` (19 tests).
