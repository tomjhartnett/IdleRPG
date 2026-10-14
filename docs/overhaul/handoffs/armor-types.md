# armor-types handoff (lane/armor-types, base a6214b2)

Built: `Mail` added to Armor.armorType (4 types, random pick now 1 in 4). `ARMOR_ICON_POOLS[type][slot]` in art.ts;
generation picks type, then icon from that pool, then names the item after the icon noun. Each ItemSet has `armorType`
(Berserker, Guardian: Plate; Shadow Dance, Assassin: Leather; Arcane: Cloth; Elementalist, Eternal Wanderer: Mail).
Set armour/weapons/accessories are named "<Set> <icon noun>" (stable icon via stableIndex(setId|slot)).
Load: `normaliseSetArt` now calls `fitSetItem` (set type, art, name; stats kept) or `fitItemArt` (normal armour/weapons:
icon outside type pool replaced by stable hash of name; name noun rewritten to icon noun; stats and armorType kept).

Type -> icon (slot: Plate / Mail / Leather / Cloth):
- Head: great_helm / coif / hood / circlet
- Shoulders: pauldron / shoulderguard (bone+leather, chosen as Mail) / spaulder / spaulder
- Chest: breastplate / hauberk / hauberk / robe
- Wrists: vambrace / vambrace / bracer / wristwrap
- Hands: gauntlet / gauntlet / glove / glove
- Waist: girdle / girdle / belt / sash
- Legs: legplates / kilt / leggings / leggings
- Feet: sabatons / sabatons / boots / sandals

Gaps (reused art, owner may want more): Leather chest (uses hauberk), Cloth shoulders (spaulder), Mail wrists/hands/
waist/feet (share Plate icons), Cloth hands/legs (glove, leggings shared with Leather).

Issues: slot-2 HEAD was not a descendant of a6214b2 (was on lane/ui-cleanup); branched from a6214b2 as briefed.
Touched outside paths: item.model.ts type union only (Armor.armorType gains "Mail"). item-set.model.ts spec not edited.
Test state: art, item-generator, item-set, player-management specs: all pass (129 + 114). `ng build` passes.
