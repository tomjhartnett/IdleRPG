# Lane sets (W3-B)

Built: every set modifier is now type 'stat' mapped to a live channel; per-creature kills; notifyReinforced.
Found+fixed: old set stat keys were lowercase ('strength') but Player.getBonus reads 'Strength', and percents were whole numbers used as fractions, so even stat sets never applied. updateSetBonuses now maps names (SET_STAT_CHANNELS) and divides percent by 100.

Modifier -> effect (descriptions show the real numbers):
- berserker: 2pc +20 Str; 4pc +15% Str; 6pc +25% crit damage (was "dmg below 50% HP")
- guardian: 2pc +50 Armor; 4pc +15% Stamina (HP); 6pc +25% Armor (was "10% less dmg taken")
- shadow dance: 2pc +20 Agi; 4pc +10% Crit rating (Crit channel); 6pc +50% crit damage
- assassin: 2pc +10% Dodge rating; 4pc +1 skill level; 6pc +1 more skill level and +10% XP
- arcane: 2pc +20 Int; 4pc +15% Int; 6pc +1 skill level, +20% Spirit
- elementalist: 2pc +15% Spirit; 4pc +25% Int; 6pc +2 skill levels
- eternal: 2pc +10% Str and Agi; 4pc +20% gold, +20% XP, +10% Int/Spirit/Stamina; 6pc +1 skill level, +10% Stamina
Channels: stat -> player.setBonuses; critDamage -> fightAbilitySetup().classCritDmgBonus (/100); goldPercent -> addGold; xpPercent -> getResearchExpMultiplier; skillLevels -> pms.effectiveSkillLevels() (+N to every unlocked skill, capped at max) fed to buildAbilitySpecs. Rare-drop % not used (item-generator is outside the lane).
Note: skillLevels bonus only reaches the engine specs; player.skillRank()/skills page shows unboosted ranks. API: calculateSetEffects(), SET_EFFECT_STATS, pms.setEffects.

Bestiary: pms.creatureKills, getCreatureKills(name), static creatureFromName (longest roster name contained, so affixes/Corrupted stripped). Counted on every kill, before the anti-farm level gate; existing affix bestiary bonus unchanged.
game-save lines (main session): in save state add `bestiaryState: this.playerService.getBestiaryState(),` and on load `this.playerService.restoreBestiaryState(data.bestiaryState);` (old saves: undefined -> empty). It also carries highestMonsterLevelKilled, which restore ignores (existing save path keeps it).
Smithing line: after a successful reinforce call `this.playerService.notifyReinforced(item.reinforceLevel);` (new level).
Bestiary page swap: use `pms.getCreatureKills(name)` for discovered (>0) and the kill count.

Issues: none open. Files touched outside my paths: none. Not done: rare-drop bonus; 'damage'/'special'/'skill' types remain in the union (legacy, unused).
Tests: ng test 1207/1207 SUCCESS (new: 7 set-bonus, 3 creature/reinforce, 2 calculateSetEffects); ng build passes (existing budget warning only).
