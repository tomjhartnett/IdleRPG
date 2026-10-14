# Meta-progression audit (base 49636db). Paths under src/app. Read-only; nothing run.

## A. Bugs (severity / status)
1. HIGH CONFIRMED - Rebirth wipes all cached bonus blocks. services/player-management.service.ts:291 builds `new Player(...)` in upgradeWeapon(); bestiary/relic/prestige/research/set bonuses (models/entity.model.ts:100-104) start empty and upgradeWeapon never calls updateAllBonuses()/relic recompute. Recovery is partial: updateAllBonuses runs only on next equip (research+set). Bestiary re-applies only on a kill above highestMonsterLevelKilled (:338, which survives rebirth) so it stays 0 for most of a run. Relics only on ascension (item 2). Prestige only when the prestige page opens (item 3). Rebirth preview (:147-153) promises these are "retained".
2. HIGH CONFIRMED - Relic stat bonuses refresh only on ascension. player-management.service.ts (~:196) subscribes only to relicService.ascended$; no hook on level-up, equip change, load (game-save.service.ts:316-325 zeroes relicBonuses then calls updateAllBonuses, which skips relics) or rebirth. r1-r4, r12-r15, r20 (9 of 16 relics) do nothing while equipped, and nothing after reload until a relic ascends. Non-stat relics (gold, exp, speed, critdmg, rare drop, phoenix) read live getters and work.
3. HIGH CONFIRMED - Prestige: (a) calculatePrestigeBonuses (prestige.service.ts:332-368) ignores chosen options; every tier is a flat +5% on two stats per path, so all 45 options are cosmetic; collector has no branch and grants zero. (b) bonuses applied only in PrestigePageComponent.ngOnInit (prestige-page.component.ts:43): not on load/rebirth until the page is opened. (c) resetPath (:262) refunds all spent XP free, unlimited respec (harmless only because choices do nothing). (d) tier costs 100/200/400 at 1 XP/kill (combat-manager:351): everything maxed in ~3500 kills; no sink after. (e) option text promises effects (smith cost, gold vs bosses, relic XP...) none implemented; smithing cost ignores prestige.
4. HIGH CONFIRMED - Class choice inert. app.component.ts:225-231 calls selectClass then "TODO: Apply passives to player". PlayerClass imported only by app.component and main-menu; modifier-system.ts imported only by class.model. getSetForDrop(playerClass) always called with undefined (combat-manager:482).
5. HIGH CONFIRMED - Skills/skill points have no effect. Skill (models/skill.model.ts) is name/level/isEnabled; nothing reads skill.level/isEnabled except save + loadout (grep). Boss rewards grant points, skills page spends them, effect zero. ctor maxLevel ignored (no cap); removePoint refunds freely.
6. MED CONFIRMED - Set bonuses: only `type:'stat'` modifiers apply (item-set.model.ts:80). 'damage' x6, 'special' x6, 'skill' x1 are shown in UI (set-conversion.component.ts:205) but never applied (~13 of ~22 modifiers display-only).
7. MED CONFIRMED - Reinforcement lost on every auto-equip replacement (inventory-set.model.ts addItem overwrites; new item reinforceLevel 0; combat-manager:669-705). scoreItem includes reinforce via getters so a reinforced old item resists replacement a bit, but ties replace (`<=`, combat-manager:647). Only the set-item upgrade path keeps the object.
8. MED CONFIRMED - upgradeSetItem (item-filter.service.ts:136-143) sets level to newItem.level but scales stats once by newLevel/(newLevel-1) (~+2.5% at L40): stats and level disagree. Vault copy not updated. Fractional levels blow the ratio up (1.5 -> x3).
9. MED CONFIRMED (by reading) - deserializeVault uses Object.create(Item.prototype) (set-vault.model.ts ~:190): Weapon/Armor/Shield subclass lost, so instanceof checks (InventorySet.totalArmor/attacks, scoreItem) ignore a loaded vault piece equipped via swapItem/equipPiece. Masked at rebirth because items are regenerated.
10. MED CONFIRMED - Vault swap: swapSetItem equips a COPY, leaving the original in the vault, and writes the old equipped item back only if strictly higher level, so reinforcement on an equipped set piece is lost on swap.
11. MED CONFIRMED - Rebirth auto-equip (player-management.service.ts:297-325) picks best vault item per slot across ALL sets, giving a mixed-set loadout that rarely completes any set bonus; always regenerated as 'Mythic' at start level regardless of set tier; updateSetBonuses not called afterwards (item 1).
12. MED CONFIRMED - Research: UI says "All upgrades cap at level 10" (research-bank.component.html:98); purchaseResearchUpgrade (player-management:505) enforces no cap. Cost 5*2^lvl vs 1 credit/kill self-limits (~lvl 10 = 5115 credits) but the copy is false. Treasure Hunter only multiplies boss gold (combat-manager:409); per-kill gold (registerMonsterKill, :332) ignores it. Combat Mastery gives Strength AND Intellect %.
13. MED CONFIRMED - Duplicate/dead models: research-bank.model.ts (different data, daily limits) and set-conversion.model.ts (cost table 1/2/5/10/25/100, WEEKLY_TOKEN_CAP=50, never enforced) vs live component table 1/5/10/15/25/50 (set-conversion.component.ts:119).
14. LOW CONFIRMED - smithing.model temper/imbue unused; imbue affixes Haste/Bear/Precision only rename items (no stat), so wiring it as-is would sell nothing.
15. LOW CONFIRMED - slot-unlock.model: every unlock level is 1; system inert though imported.
16. LOW CONFIRMED - Two unlock systems remain: PlayerManagementService.checkUnlocks (5/10/50) and FeatureUnlockService (5/10/15/20/25/50). Levels agree today; duplicated.
17. LOW CONFIRMED - require() remains at loadout-manager.component.ts:90, player-management.service.ts:219, combat-manager.service.ts:555,665,686,700.
18. LOW CONFIRMED - scoreItem adds raw attackSpeed (seconds) with positive weight (item-filter.service.ts:57): slower weapons score higher. Negligible at weight 1, wrong sign.
19. LOW CONFIRMED - Set drop gate gets vaultedSetIds.length (number of sets, not pieces; combat-manager:477), only unowned sets drop, cap floor(level/50): one piece per set; completing needs tokens (15/piece Epic).
20. LOW SUSPECTED - Relics have no level cap: ascended relics keep gaining XP (relic-manager addExp targets include ascended), XP curve plateaus at lvl 100, Phoenix Feather start level floor(sum/5) unbounded.
21. LOW SUSPECTED - Reinforcement unbounded: +10% base/level (item.model:25), linear cost item.level*(n+1) (smithing.component.ts:37). Weapon speed also divides by powerMultiplier (floor 0.05), so DPS per level is effectively quadratic; only gold limits it.

## B. DEV_REVIEW status
- Class choice inert: STILL TRUE (4).
- Research cap unenforced: STILL TRUE; research-bank.model still dead (12/13).
- Prestige shell: partly filled (XP, tiers, 5 paths, option picker, save) but no reset action, choices ignored, collector zero (3).
- Two unlock systems: STILL TRUE (16). require(): STILL TRUE, 6 sites (17).
- Smithing cost: FIXED to linear (was doubling); now arguably too cheap (21).
- Reinforcement lost on auto-equip: STILL TRUE (7).
- Set token rate: not verifiable in my files (milestone-boss.model outside scope).
- Visible fixes: resetRelics/resetAll/resetPath for new-character leaks; save load recomputes research/set; nextRarity ladder + reforgeRank makes rebirth endless.

## C. Defined but unwired
Class + modifier-system; combat-skill.model (never imported); tag-modifier.model (never imported); loadout.model (never imported; loadout-manager only swaps vault set pieces); research-bank.model; set-conversion.model; slot-unlock levels; smithing temper/imbue; non-stat set modifiers; prestige options; skill points; getSetForDrop class arg.

## D. Design assessment
- Classes: no decision. Skills: no effect, free respec; pure shell.
- Smithing: which item to reinforce is a real decision but undermined by loss on replacement (7) and cheap uncapped linear cost (21).
- Relics: good loop (one equipped, XP, ascend at 50, auto-next) but 9/16 are dead (2). Equip choice is weak.
- Research: legible, 4 upgrades, doubling cost is a fair sink. Five additive % stat sources (bestiary, relic, prestige, research, set) summed in entity.model.ts getBonus:182-196: overlap, illegible; several never refresh.
- Prestige: legible skeleton, no decisions; the flat 5% overlaps research.
- Bestiary: anti-farm rule good; linear unbounded, wiped by rebirth (1).
- Sets/vault/tokens: best collection loop (level/50 gate, tokens as catch-up, vault persists) but half the bonuses text-only, swap duplicates, rebirth mixes sets.
- Item filter: stat weights are a real power-user decision; speed sign bug and no smithing awareness.

## E. Strengths
Endless reforgeRank loop (1.25^rank), rebirth preview retained/lost, bestiary anti-farm, vault persistence across rebirth, leak-safe resets, 0.05 speed floor against Infinity DPS, research doubling cost, single performRebirth funnel.

## F. Fix order
1) One recomputeAllBonuses (research, set, relic, prestige, bestiary) called after rebirth, load, relic level/equip. 2) Prestige reads selectedOptions; collector branch. 3) Wire or hide classes + skills. 4) Carry reinforceLevel or refund gold on replace. 5) Enforce research cap or fix copy. 6) Delete or wire dead models.
