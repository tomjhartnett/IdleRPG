# W2-A classes handoff (branch lane/classes, base c885e52)

## Built
- `engine/abilities.ts`: 17 skills as data (5 per class at L1/5/10/20/30, plus Healing Touch L1 and Smite L5), icon `assets/gen/abilities/abl_<id>.webp`, `TUNING` table, `buildAbilitySpecs`, `passiveBonuses`, `manaRegenPerSecond` (Spirit). A skill is rank 1 free at its unlock level; points raise it to 10.
- FightEngine casts: damage, guaranteed crit, DoT (poison), shield, dodge buff, haste, slow, heal, mana restore. Priority AI checks every `CAST_INTERVAL` = 1.5 game s (first at 1.5 s): Second Wind trigger, heal or defend under 40% HP, Mana Surge under 30% mana, defend under 70%, buffs, then the strongest attack. While hurt, it keeps the mana a heal needs. Mana is never negative. Monsters do not cast. Fights without abilities behave as before.
- Player: `classId` (default warrior), `skillLevels`, per-level spread (`CLASS_SPREADS` in class.model, about 22 per level), class passives through a 6th `getBonus` channel, plus crit, dodge and max-mana bonuses. `Player.skills` is now a deprecated view over `skillLevels`, kept only so game-save still compiles.
- Skills page: class skills plus universal ones, unlock level, mana, cooldown, + button. **The free refund is gone**: "Reset skills" refunds every point for 100 x level gold.
- Main menu: shows each class's playstyle, growth, passive and five skills (icons) and emits `classSelected` (ClassId). The existing `?class=` navigation is kept.
- Combat manager passes `fightAbilitySetup()` to the engine, syncs `player.currentMana`, and keeps `recentAbilityEvents` (ability and status events, with timestamp) for the UI. It emits kill (zoneId from `engine/zones`), death, levelUp, bossClear and setPieceGained. PMS emits rebirth and researchPurchased.
- Sim: `playerClass` drives the class; the sim auto-spends skill points (`autoSpendSkillPoints`). New `skills` config flag (false gives the no-skill baseline) and `classParity()`. The balance report has a CLASS PARITY section. Deleted the unused `combat-skill.model.ts` and its spec (about 125 tests).

## API
- `PlayerManagementService.selectClass(id)`, `getClassState(): {classId, skillLevels}`, `restoreClassState(state | undefined)` (undefined gives a warrior with defaults), `spendSkillPoint(id)`, `canSpendSkillPoint`, `respecSkills()`, `skillRespecCost`, `fightAbilitySetup()`. Rebirth keeps the class, skill levels and unspent points.
- New FightEvents: `{type:'ability', id, name, damage, heal, mana, crit, tick?}` and `{type:'status', id, status:'shield'|'dodge'|'haste'|'slow'|'poison', target, state:'applied'|'expired', value?}`.

## Exact lines for other lanes
- game-save `buildSaveData` player block: `classState: this.playerService.getClassState(),`. Delete the `skills:` array.
- game-save `applySaveData` after line 229 (`player.skillPoints = ...`): `this.playerService.restoreClassState(saveData.player.classState);`. Delete the old skills restore loop. Optionally refund old spent points: `player.skillPoints += (saveData.player.skills ?? []).reduce((s: number, k: any) => s + Math.max(0, (k.level ?? 1) - 1), 0);`. Then remove `Player.skills` and the save-isolation "restores skills by name" spec.
- app.component `loadNewGame`: replace the `playerClass.selectClass` / passives / TODO lines with `this.playerManagerService.selectClass(classId);`.
- Hero portrait: `assets/gen/classes/cls_${playerManagerService.player.classId}.webp` (art map lane to confirm path).
- Combat display: read `combatService.recentAbilityEvents` for skill and status floaters.

## Not done
- **The rank-0 wall is above 75**: 150/150/175 with skills. Without skills (`skills:false`) it is 75/100/50. Cutting skill numbers by about 40% did not lower it (the sim is noisy), so 75 needs `MONSTER_CURVE_*` or boss tuning in the wave-3 pass. Fights-to-60 parity holds: 140-162, within 16%. The sim spec asserts within 25% (fights) and 50% (walls).
- Ability art does not exist yet (`assets/gen/abilities/`), so icons 404 until the art lane ships.

## CLASS PARITY (Balanced, rank 0, seeds 1-3)
```
class    wall(median)  per seed        fights-to-60(median)  per seed
warrior  150           175 / 100 / 150 162                   104 / 162 / 162
rogue    150           150 / 125 / 150 140                   144 / 140 / 138
mage     175           150 / 175 / 275 156                   171 / 156 / 142
```

## Test state
`npx ng test --watch=false`: 1150/1150 SUCCESS. `npx ng build`: OK (only the existing budget warning).
