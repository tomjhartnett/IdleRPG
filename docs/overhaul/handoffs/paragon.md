# Lane E1 paragon
- Curve: cost(n) = round(500 * 1.15^n) prestige XP from Paragon n to n+1 (`paragonCost`). 1 kill = 1 XP.
- Cumulative: Paragon 10 = ~10.1k XP, 20 = ~51k, 30 = ~200k, 50 = ~3.6M. Tiers (3,500 XP) come first.
- Trigger: only once all 15 tiers are bought; pool XP (incl. leftover when the last tier is bought) moves to Paragon.
  Overflow loops, so one big grant gives several levels with exact remainder.
- Stats: Strength/Agility/Intellect/Stamina/Spirit +0.5%/pt into `calculatePrestigeBonuses`; CritDmg +1%, Gold +1%,
  XP +1% into `getTotals` (critDmg/gold/xp). No player-management edit needed.
- Respec: free in gold, returns all points, forfeits partial XP toward next level (levels kept).
- Save: `paragon: {level, xp, spent}` inside existing `prestigePath` blob (getSaveData/loadSaveData); old saves -> 0.
  No game-save edit needed. resetAll clears it.
- UI: Paragon panel on the prestige page (max-height 40vh, internal scroll).
- Spec for prestige-page mock got paragon fields. Gate: service + page specs pass, ng build passes.
