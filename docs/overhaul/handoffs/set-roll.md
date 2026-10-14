# Lane S2 set-roll

Built: Sets page now has "Roll a set piece (15 tokens)" (random among all unowned pieces, vault or worn count as owned), "N pieces left to find", a result line with icon. Per-piece buy buttons and canConvert removed; set overview, Equip buttons kept. Cost is `SET_ROLL_COST` in set-vault.model.ts (also `listUnownedSetPieces`). Item made like a boss drop: generateSetItem(player.level, set, slot, set.tier) then addOrUpgradeSetItem.
Balance: `set-conversion/set-power.ts` scores each set's full 6pc on a level-50 Player (real stat code), best of warrior (physical) and mage (spell) builds. DPS gain = hit x crit factor x skill levels (4%/level); EHP gain = Player.EHP (+2%/skill level); score = sqrt((1+dps)(1+ehp))-1 + 0.3 x (gold%+xp%). Spec prints the table and asserts +-20% of median.

Before (score; dps/ehp): Berserker 3.0 (6.2/0), Guardian 3.0 (0/6.0), Shadow 3.0 (5.0/1.0), Assassin 9.3, Arcane 8.8, Elementalist 12.1 (16.3/7.9), Eternal 21.1 (6.8/11.4, util 12).
After: Berserker 8.7 (18.2/0), Guardian 8.0 (0/16.7), Shadow 9.0 (16.4/2.0), Assassin 9.3 (unchanged), Arcane 8.8 (unchanged), Elementalist 10.2 (13.9/6.6), Eternal 10.2 (6.2/7.0, util 3.6). Median 9.0, all within -11%..+14%.
New numbers (descriptions updated): Berserker 2pc +50 Str, 4pc +40% Str, 6pc +100% crit dmg. Guardian 2pc +150 Armor, 4pc +40% Stamina, 6pc +70% Armor. Shadow 2pc +40 Agi, 4pc +60% Crit rating, 6pc +100% crit dmg. Elementalist 2pc +10% Spirit, 4pc +18% Int (6pc +2 skill levels). Eternal 2pc +8% Str/Agi, 4pc +6% gold, +6% XP, +5% Int/Spi/Sta, 6pc +1 skill level, +5% Sta.
Issues: score weights (skill level worth, gold/xp weight 0.3, level 50) are my judgement; crit sets score low at level 50 because crit chance is only ~4.5%, so they were boosted a lot; they will scale better later. docs/overhaul/handoffs/sets.md bonus numbers are now stale for these sets.
Files touched outside my paths: none.
Not done: toast on roll (inline result line only); game-save needs no change.
Tests: ng test of set-conversion + *set* model specs 150/150 SUCCESS; ng build passes.
