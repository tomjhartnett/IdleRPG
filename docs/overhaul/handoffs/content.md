# Handoff: content (W4-C), branch lane/content

Built
- zones.ts: roster renames (Snow Leopard, Voidwalker) and extras (Dire Bear, Giant Toad, Sandworm, Mammoth, Vampire Bat, Bone Golem, Infernal); Crypts dropped Cultist to stay at 6. CORRUPTED_ZONES (4 zones, 5 regulars + boss each, 24 distinct extra creatures; bosses Wyvern, Chimera, Floating Eye, Vampire), ALL_ZONES. Levels 150+ use them; ZoneAtLevel.cycle is the Corruption tier (1 at 150-249, 2 at 250-349...). Names "Corrupted <name>", "Corrupted II <name>".
- Pure helpers: corruptionTierForLevel, corruptionLootMultiplier (+10%/tier), corruptionExtraAffixes (1 from tier 1, 2 from tier 4, cap 2), addCorruptionAffixes, rollRareSpawn(random) (<0.5% mimic, next 1.5% goblin), constants GOBLIN_ESCAPE_SECONDS=8, GOBLIN_GOLD_MULTIPLIER=10, MIMIC_LOOT_LEVEL_BONUS=5, RARE_SPAWN_NAMES.
- rollCreature no longer prefixes "Corrupted" (rosters are new); creature-art matches by word boundary, longest name first; allRosterNames covers all zones + Treasure Goblin/Mimic.
- combat-manager: rare roll per non-boss, no explicit rarity encounter (rareRandom, rareSpawnsEnabled for tests/sim). Goblin: 15% HP, 25% damage, escapes at 8 game s via engine.forfeit() with goblinEscaped (no death, no event, no pay). Kill: 10x gold plus a second loot roll (skipped if the first needs a manual decision). Mimic: 160% HP, 130% damage, min drop Rare, loot level +5. Corrupted encounters get extra affixes and lootMultiplier x tier step (applied to the plan after planNext, so encounter.model is untouched).
- encounter panel: gold RARE SPAWN tag with goblin countdown.

Issues / files touched outside my paths (need fixing by the owner of those specs; both fail now)
- src/app/engine/rewards.spec.ts:63 expects zoneForLevel(150).name 'Corrupted Greenwood Vale'; now 'Corrupted Sylvan Deep'.
- src/app/components/player-bestiary/player-bestiary.component.spec.ts:65 expects "/ 36 discovered"; ZONES rosters grew to 42 (6 zones x 7). The bestiary lists only ZONES, not CORRUPTED_ZONES (consider ALL_ZONES there).

Sim notes: call rollRareSpawn(rng) per non-boss encounter; goblin dies or escapes at 8 s (no death), pays baseGold*10 + extra item; mimic min Rare, item level lootLevel+5. Corruption: addCorruptionAffixes(plan.affixes, tier, ALL_AFFIX_IDS) and plan.lootMultiplier *= corruptionLootMultiplier(tier), tier = zoneForLevel(monsterLevel).cycle.

Test state: ng build passes; ng test 1264 pass, 2 fail (the two foreign specs above, expected until updated).
