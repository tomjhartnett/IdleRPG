# Lane E2 relic-awakening

Built:
- Awakening: `awaken(id)` on RelicManagerService (ascended + affordable, spends relic materials). +20% bonus per star (`awakenMultiplier`) applied in all relic getters and in player-management `applyRelicBonus`.
- Cost curve `awakenCost(n) = ceil(5 * 1.5^n)`: ★1=5, ★2=8, ★3=12, ★4=17, ★5=38 (n=5), ★6=57, ★7=86, ★8=128, ★9=193, ★10=288 (cumulative to ★10 ~ 850). Boss payout of relic materials comes from `bossPayout` (unchanged); tune by editing `awakenCost` or the payout amounts.
- Materials live on RelicManagerService (`relicMaterials`, `addMaterials`); combat-manager `payBoss` pays `payout.relicMaterials`.
- Second slot: unlocks when the highest main-hand reforge rank seen reaches 3 (`noteReforgeRank`, called from `updatePlayerRelicBonuses`). `equipRelic(id, 2)`; both slots earn XP and apply bonuses; `getActiveRelics()`.
- Saves: `awakening` per relic, `equippedRelicId2`, `relicMaterials`, `highestReforgeRank`; old saves default to 0/null.
- Relic page: materials count, slot bar (slot 2 shows "Unlocks at reforge rank 3"), Awaken ★N (cost) button, "Slot 2" button, shorter description to avoid scroll.

Files touched outside my paths: `src/app/services/save-load.service.ts` (SaveData: optional awakening, equippedRelicId2, relicMaterials, highestReforgeRank).
Not done: loadouts do not capture slot 2; the 20-line curve has the ★4 cost = ceil(16.9)=17 and ★5 = ceil(5*1.5^5=37.97)=38.
Tests: relic-manager, combat-manager-rewards, game-save, relic-page specs pass; `ng build` run.
