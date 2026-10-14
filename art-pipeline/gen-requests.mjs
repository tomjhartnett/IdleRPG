// Writes IdleRPG's art requests, glossary and presets for the runescape-simulated art tool.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { itemSheets } from './gen-items3.mjs';

const root = process.argv[2];
mkdirSync(join(root, 'art', 'sheets'), { recursive: true });

const ICON =
  'Hand-painted high-fantasy online role-playing game inventory icon in a bold, stylised, saturated painterly style like classic 2000s MMORPG item icons. One object seen whole at a slight three-quarter angle, large in its cell, with a chunky, heroic, slightly exaggerated silhouette that still reads when shrunk to 40 pixels on a dark interface panel; thin parts such as hilts, hafts, straps, chains, bands and cords are drawn thicker than life. Rich saturated colour with strong value contrast, warm key light from the upper left with crisp bright highlights on metal and gems and a cool rim light on the far edge, visible confident brush texture, and a crisp, even, dark outline in a deep shadow colour (not pure black) around the whole object. The object floats on its own: no ground shadow, contact shadow, puddle, pool, halo, glow, smoke or patch of colour under or around it. Any carved, inscribed, engraved, stamped or embroidered surface is blank, with no markings. No photorealism, no plastic 3D-render look, no text, letters, numerals, runes, glyphs, logos, religious symbols or heraldry anywhere';
const PORTRAIT =
  'Hand-painted high-fantasy online role-playing game creature portrait in a bold, stylised, saturated painterly style like classic 2000s MMORPG character art. One creature or character shown whole, full body from the top of the head to the feet or tail, in a dynamic three-quarter view, drawn at about two thirds of the width and height of its cell, posed compactly so that the whole figure, including every tail, wing, leg, tentacle and weapon, sits well inside its own square cell with a wide empty margin on all four sides (long or wide creatures are coiled, rearing or turned toward the viewer rather than stretched sideways), with chunky heroic exaggerated proportions (big head, big hands, big weapon) and a strong readable silhouette that still reads when shrunk to 72 pixels on a dark interface panel. Rich saturated colour with strong value contrast, warm key light from the upper left and a cool rim light on the far edge, visible confident brush texture, and a crisp, even, dark outline in a deep shadow colour (not pure black) around the whole figure. The figure floats on its own: no ground, floor, rocks, grass, scenery, ground shadow, contact shadow, halo, aura or patch of colour under or around it. No photorealism, no plastic 3D-render look, no text, letters, numerals, runes, glyphs, logos, religious symbols or heraldry anywhere';
const ABILITY =
  'Hand-painted high-fantasy online role-playing game ability icon in a bold, stylised, saturated painterly style like classic 2000s MMORPG spell and ability icons. Every icon is a complete square painting that fills its own tile edge to edge: one bold central motif large in the tile, dramatic lighting, energetic swirling energy and motion, rich saturated colour with one dominant hue per icon, and a dark atmospheric painted background inside the tile that darkens toward the tile edges so the motif stands out. The gutters between the tiles are one plain flat pure white, never a checkerboard, grid or pattern. Strong value contrast so it reads when shrunk to 40 pixels. No text, letters, numerals, runes, glyphs, logos, religious symbols or heraldry anywhere. No frame, border, bevel, rounded corner or drop shadow painted around the tile';

writeFileSync(join(root, 'art', 'style_presets.json'), JSON.stringify({
  schema_version: 1,
  _comment: 'IdleRPG presets. idlerpg_icon is the locked default for items and interface objects; portrait and ability need style_override with a reason.',
  default: 'idlerpg_icon',
  presets: [
    { id: 'idlerpg_icon', layout: 'object', background: 'opaque', label: 'Painted MMO item icon, dark outline, keyed', retired: false, text: ICON },
    { id: 'idlerpg_portrait', layout: 'object', background: 'opaque', label: 'Painted MMO full-body creature portrait, keyed', retired: false, text: PORTRAIT },
    { id: 'idlerpg_ability', layout: 'tile', background: 'opaque', label: 'Painted MMO square ability tile', retired: false, text: ABILITY },
  ],
}, null, 2) + '\n');

const L = 'facing toward the viewer\'s left';
const R = 'facing toward the viewer\'s right';
const sheets = {
  items_weapons_01: { category: 'items', runtime_dir: 'items/weapons', cells: [
    ['wpn_longsword', 'longsword', 'a knightly longsword: a long straight double-edged steel blade, a straight cross-guard and a leather-wrapped grip with a round pommel, on a diagonal point up; not a dagger, not a sabre'],
    ['wpn_broadsword', 'broadsword', 'a heavy broadsword: a very wide straight steel blade, a basket-shaped gold hand guard and a short grip, on a diagonal point up; wider than a longsword'],
    ['wpn_scimitar', 'scimitar', 'a scimitar: a single-edged steel blade that curves strongly backward and widens near the tip, a small gold guard and a wrapped grip, on a diagonal'],
    ['wpn_claymore', 'claymore', 'a huge two-handed claymore: a very long steel blade, a cross-guard whose arms slope down toward the blade ending in rings, and a long two-hand grip, on a diagonal point up'],
    ['wpn_rapier', 'rapier', 'a rapier: a very thin straight steel blade, an elaborate swept gold hilt of curling bars around the hand, on a diagonal point up'],
    ['wpn_cutlass', 'cutlass', 'a pirate cutlass: a short, broad, slightly curved steel blade and a solid cup-shaped brass hand guard, on a diagonal'],
    ['wpn_falchion', 'falchion', 'a falchion: a broad single-edged steel blade that flares wide toward a clipped point, a simple iron cross-guard and wooden grip, on a diagonal'],
    ['wpn_khopesh', 'khopesh', 'a khopesh: a bronze sickle-shaped sword whose blade hooks outward in a deep crescent from a straight bronze handle, on a diagonal'],
    ['wpn_dagger', 'dagger', 'a plain dagger: a short straight double-edged steel blade, a small cross-guard and a leather grip, on a diagonal point up; short, not a sword'],
    ['wpn_kris', 'kris', 'a kris dagger: a short steel blade that waves in tight snake-like curves, with a carved dark wooden handle, on a diagonal point up'],
    ['wpn_stiletto', 'stiletto', 'a stiletto: a needle-thin steel spike blade with a black handle and a tiny cross-guard, on a diagonal point up'],
    ['wpn_dirk', 'dirk', 'a dirk: a long narrow single-edged dagger with a carved antler handle and no guard, on a diagonal point up'],
    ['wpn_kukri', 'kukri', 'a kukri: a short heavy knife whose steel blade bends forward sharply in the middle, with a horn handle, on a diagonal'],
    ['wpn_main_gauche', 'parrying dagger', 'a main-gauche parrying dagger: a short straight blade with a large curved steel shell guard covering the hand and long side quillons, on a diagonal point up'],
    ['wpn_mace', 'flanged mace', 'a flanged mace: a short wooden haft topped by a heavy steel head of six raised flanges, on a diagonal; not a hammer, no spikes'],
    ['wpn_warhammer', 'warhammer', 'a warhammer: a long haft topped by a block-shaped steel hammer head with a flat striking face on one side and a curved spike on the other, on a diagonal'],
    ['wpn_morningstar', 'morningstar', 'a morningstar: a wooden haft topped by a round steel ball covered in sharp spikes, fixed directly to the haft, on a diagonal; not on a chain'],
    ['wpn_flail', 'flail', 'a flail: a short wooden handle with a heavy iron chain ending in a spiked iron ball swinging out to the side'],
    ['wpn_war_club', 'war club', 'a crude war club: a thick knotted wooden cudgel studded with iron nails near the fat end, on a diagonal'],
    ['wpn_scepter', 'scepter', 'a royal scepter mace: a gold shaft topped by an ornate gold head set with a large glowing blue gem, on a diagonal'],
    ['wpn_maul', 'maul', 'a great maul: a long thick haft topped by a massive blocky stone-and-iron hammer head bound with straps, on a diagonal'],
    ['shd_heater_shield', 'heater shield', 'a heater shield: a steel-rimmed shield shaped like the bottom of a flat iron, flat top and a pointed bottom, painted deep blue with a plain gold border, seen from the front, blank with no emblem'],
    ['shd_round_shield', 'round shield', 'a round wooden shield: a perfect circle of brown wooden planks with an iron rim and a domed iron boss in the centre, seen from the front'],
    ['shd_buckler', 'buckler', 'a small buckler: a tiny round all-steel shield with a big pointed central boss and a riveted rim, at a slight angle'],
  ]},
  items_armor_01: { category: 'items', runtime_dir: 'items/armor', cells: [
    ['arm_great_helm', 'great helm', 'a knight\'s great helm: a flat-topped cylindrical steel bucket helmet covering the whole head with a narrow eye slit and breathing holes, gold trim, seen from the front-left'],
    ['arm_hood', 'hood', 'a leather hood: a deep dark brown leather cowl with a pointed tip and shadowed empty opening, seen from the front-left, nobody wearing it'],
    ['arm_circlet', 'circlet', 'a mage circlet: a thin gold band worn around the brow with a single teardrop violet gem in front, seen from the front'],
    ['arm_coif', 'coif', 'a chainmail coif: a hood of fine steel chain links covering head and neck with a face opening, seen from the front-left, nobody wearing it'],
    ['arm_pauldron', 'pauldron', 'a single plate pauldron: a large curved steel shoulder plate made of three overlapping rounded lames with gold edges'],
    ['arm_spaulder', 'spaulder', 'a single leather spaulder: a brown hardened-leather shoulder guard with three short iron spikes'],
    ['arm_shoulderguard', 'shoulderguard', 'a single bone shoulderguard: a shoulder piece made of a big animal skull plate and tusks lashed to leather'],
    ['arm_breastplate', 'breastplate', 'a steel breastplate: a sculpted plate cuirass covering the chest and belly with gold trim and shoulder straps, seen from the front, nobody wearing it'],
    ['arm_hauberk', 'hauberk', 'a chainmail hauberk: a long-sleeved tunic of steel chain links reaching the thighs, laid out flat from the front'],
    ['arm_robe', 'robe', 'a wizard robe: a long flowing deep purple cloth robe with wide sleeves and gold trim, laid out flat from the front, nobody wearing it'],
    ['arm_bracer', 'bracer', 'a single leather bracer: a laced brown leather forearm guard with two buckled straps'],
    ['arm_vambrace', 'vambrace', 'a single plate vambrace: a tubular steel forearm armour piece with a flared gold-rimmed edge'],
    ['arm_wristwrap', 'wristwrap', 'a cloth wristwrap: a band of wrapped blue silk cloth with a small silver clasp'],
    ['arm_gauntlet', 'gauntlet', 'a single plate gauntlet: an articulated steel armoured glove with jointed fingers and a flared cuff'],
    ['arm_glove', 'glove', 'a single leather glove: a supple brown leather glove with a stitched cuff and fingers'],
    ['arm_belt', 'belt', 'a leather belt: a coiled brown leather belt with a big square gold buckle'],
    ['arm_girdle', 'girdle', 'a plate girdle: a waist belt made of overlapping steel plates with a round central steel boss'],
    ['arm_sash', 'sash', 'a cloth sash: a red silk waist sash tied in a knot with two hanging ends'],
    ['arm_legplates', 'legplates', 'plate leg armour: a pair of steel cuisses and greaves joined at kneecaps, seen from the front, nobody wearing them'],
    ['arm_leggings', 'leggings', 'leather leggings: a pair of dark brown leather trousers with stitched knee patches, laid out flat'],
    ['arm_kilt', 'kilt', 'a warrior kilt: a short skirt of hanging leather strips riveted with iron studs on a belt'],
    ['arm_boots', 'boots', 'a pair of tall brown leather boots with folded cuffs and laces, side by side'],
    ['arm_sabatons', 'sabatons', 'a pair of plate sabatons: armoured steel boots made of overlapping plates with pointed toes, side by side'],
    ['arm_sandals', 'sandals', 'a pair of cloth-and-leather sandals with wrapping straps, side by side'],
  ]},
  items_accessories_01: { category: 'items', runtime_dir: 'items/accessories', cells: [
    ['acc_amulet', 'amulet', 'a gold amulet: a round gold medallion set with a large red gem hanging on a gold chain, the chain loosely coiled'],
    ['acc_pendant', 'pendant', 'a silver pendant: a teardrop-shaped green emerald in a silver claw setting on a thin silver chain'],
    ['acc_torc', 'torc', 'a bronze torc: a thick open twisted bronze neck ring with knobbed ends, seen from above'],
    ['acc_choker', 'choker', 'a choker: a black velvet band with a small cameo of a blank pale stone, laid in a circle'],
    ['acc_ring', 'ring', 'a gold ring with a single large faceted blue sapphire, at a slight angle'],
    ['acc_signet', 'signet', 'a heavy silver signet ring with a flat blank oval face, at a slight angle, no markings'],
    ['acc_band', 'band', 'a plain twisted ring of three intertwined bronze, silver and gold wires, at a slight angle'],
    ['acc_idol', 'idol', 'a small squat carved jade idol of a seated round-bellied figure, blank face, no symbols'],
    ['acc_orb', 'orb', 'a glass orb held in a small bronze claw stand, swirling blue mist inside'],
    ['acc_talisman', 'talisman', 'a talisman: a bundle of a wolf fang, a small bone and red beads tied together with leather cord'],
    ['acc_totem', 'totem', 'a small carved wooden totem pole of three stacked animal heads, painted red, blue and green'],
    ['acc_bell', 'bell', 'a small bronze hand bell with a wooden handle'],
    ['acc_gemstone', 'gemstone', 'a large raw purple amethyst crystal cluster'],
    ['acc_horn', 'horn', 'a curved ivory drinking horn banded with silver at the rim and tip'],
    ['acc_skull', 'skull', 'a small polished skull of a horned beast with glowing green gems in the eye sockets'],
    ['acc_crystal_shard', 'crystal shard', 'a long jagged glowing ice-blue crystal shard'],
    ['acc_medal', 'medal', 'a round gold medal hanging from a short red and white ribbon, blank face, no markings'],
    ['back_cloak', 'cloak', 'a hooded traveller\'s cloak of dark green wool with a bronze clasp, hanging open, seen from the back, nobody wearing it'],
    ['back_cape', 'cape', 'a short crimson cape with a gold-trimmed hem and a gold chain clasp, draped and flowing, nobody wearing it'],
    ['back_mantle', 'mantle', 'a feathered mantle: a cape covered in layered black and white feathers, draped, nobody wearing it'],
    ['shd_kite_shield', 'kite shield', 'a kite shield: a tall shield shaped like an upside-down teardrop, rounded top tapering to a long point, painted red with a silver rim, seen from the front, blank with no emblem'],
    ['shd_tower_shield', 'tower shield', 'a tower shield: a very tall rectangular steel shield as tall as a man with a slightly curved face and heavy rivets, seen from the front-left'],
    ['shd_targe', 'targe', 'a targe: a round shield of studded leather over wood with a single long steel spike in the centre, seen from the front'],
    ['off_tome', 'tome', 'an off-hand spell tome: a thick closed book bound in blue leather with gold corner caps and a clasp, blank cover with no markings'],
  ]},
  creatures_01: { category: 'interface', runtime_dir: 'creatures', style_preset: 'idlerpg_portrait', style_override: 'creature portraits for the combat view; the item preset forbids a full figure', cells: [
    ['crt_timber_wolf', 'timber wolf', `a snarling grey timber wolf with bared fangs and raised hackles, on all fours, ${L}`],
    ['crt_wild_boar', 'wild boar', `a huge bristly brown wild boar with curved white tusks, charging, ${L}`],
    ['crt_kobold', 'kobold', `a small rat-faced kobold miner with a lit candle on its head and a rusty pickaxe, hunched, ${L}`],
    ['crt_forest_spider', 'forest spider', `a giant hairy green-and-black forest spider with many red eyes, legs spread, ${L}`],
    ['crt_bandit', 'bandit', `a highway bandit: a human thug with a red cloth mask over his lower face, leather armour and a short sword, ${L}`],
    ['crt_fishman', 'fishman', `a fishman raider: a squat green frog-and-fish humanoid with big round eyes, fins on its head and a crude spear, ${L}`],
    ['crt_bog_beast', 'bog beast', `a bog beast: a hulking giant made of mud, roots and hanging moss with glowing yellow eyes, ${L}`],
    ['crt_crocolisk', 'crocolisk', `a crocolisk: a six-legged crocodile with jagged teeth and green scales, jaws open, ${L}`],
    ['crt_hag', 'hag', `a swamp hag: a hunched old witch with green skin, long nose, tattered rags and a gnarled staff, ${L}`],
    ['crt_plague_rat', 'plague rat', `a giant plague rat with mangy fur, sores and long yellow teeth, on all fours, ${L}`],
    ['crt_scorpion', 'scorpion', `a giant sand-coloured scorpion with huge pincers and a raised stinger tail, ${L}`],
    ['crt_harpy', 'harpy', `a harpy: a winged woman with brown feathered wings for arms, bird talons for feet and wild hair, fully clothed in a feathered tunic, ${L}`],
    ['crt_centaur', 'centaur', `a centaur raider: a horse body with a muscular human torso wearing leather armour, holding a bow, ${L}`],
    ['crt_dust_elemental', 'dust elemental', `a dust elemental: a swirling tornado of sand and rocks with two glowing eyes and rocky fists, ${L}`],
    ['crt_hyena', 'hyena', `a spotted hyena with a hunched back, laughing open jaws, on all fours, ${L}`],
    ['crt_yeti', 'yeti', `a yeti: a huge white-furred ape-like beast with blue face, big fists raised, ${L}`],
    ['crt_ice_troll', 'ice troll', `an ice troll: a tall lanky blue-skinned troll with long tusks, a fur loincloth and a bone axe, ${L}`],
    ['crt_snow_leopard', 'snow leopard', `a snow leopard: a sleek white big cat with black rosette spots, crouched to pounce, ${L}`],
    ['crt_ice_elemental', 'ice elemental', `an ice elemental: a humanoid made of jagged pale blue ice crystals with a glowing core, ${L}`],
    ['crt_mountain_giant', 'mountain giant', `a mountain giant: a colossal humanoid of grey stone with moss and a pine tree club, ${L}`],
    ['crt_gnoll_chieftain', 'gnoll', `a gnoll chieftain boss: a hyena-headed warrior wearing a bone headdress, spiked shoulder armour and wielding a huge two-handed axe, menacing, ${L}`],
    ['crt_swamp_horror', 'swamp horror', `the Bog Mother boss: a towering swamp horror of rotting plants with many writhing tentacle vines and a gaping maw full of thorns, ${L}`],
    ['crt_dragonkin', 'dragonkin', `a dragonkin warlord boss: a muscular red-scaled dragon-headed humanoid with wings, golden armour and a flaming greatsword, ${L}`],
    ['crt_frost_wyrm', 'wyrm', `a frost wyrm boss: a skeletal undead dragon of bones and ice with glowing blue eyes and tattered wings, ${L}`],
  ]},
  creatures_02: { category: 'interface', runtime_dir: 'creatures', style_preset: 'idlerpg_portrait', style_override: 'creature and hero portraits for the combat view; the item preset forbids a full figure', cells: [
    ['crt_skeleton', 'skeleton', `a skeleton warrior with a rusty sword and a cracked round shield, glowing eye sockets, ${L}`],
    ['crt_banshee', 'banshee', `a banshee: a floating ghostly woman in a long tattered gown, pale blue translucent, mouth open in a wail, ${L}`],
    ['crt_ghoul', 'ghoul', `a ghoul: a hunched emaciated grey undead with long claws and exposed ribs, ${L}`],
    ['crt_cultist', 'cultist', `a cultist: a human in a long hooded dark red robe hiding the face, holding a curved dagger, no symbols, ${L}`],
    ['crt_gargoyle', 'gargoyle', `a gargoyle: a winged stone demon statue come alive, crouched, horns and claws, grey stone skin, ${L}`],
    ['crt_bat', 'bat', `a giant vampire bat with leathery wings spread wide and red eyes, ${L}`],
    ['crt_imp', 'imp', `an imp: a tiny mischievous red demon with small horns, bat wings and a fireball in its hand, ${L}`],
    ['crt_felhound', 'felhound', `a felhound: a demonic hound with green-black scales, spikes along its back and two long feelers on its head, ${L}`],
    ['crt_fire_elemental', 'fire elemental', `a fire elemental: a humanoid of roaring orange flame with a molten core, ${L}`],
    ['crt_doomguard', 'doomguard', `a doomguard: a towering winged demon warrior with curved horns, dark armour and a huge jagged blade, ${L}`],
    ['crt_voidwalker', 'voidwalker', `a voidwalker: a hulking purple smoky spirit with no legs, glowing eyes and metal bracers on its huge arms, ${L}`],
    ['crt_lich', 'lich', `the Lich Lord boss: a skeletal undead sorcerer king in a tall spiked crown and flowing dark robes, holding a staff topped with a glowing blue skull, ${L}`],
    ['crt_pit_lord', 'pit lord', `the Pit Lord boss: a colossal horned demon with a scaly lower body like a centipede, huge arms and a giant glaive, ${L}`],
    ['crt_dire_bear', 'dire bear', `a dire bear: a huge brown bear in iron-studded armour plates, roaring on its hind legs, ${L}`],
    ['crt_giant_toad', 'giant toad', `a giant warty green toad with a huge mouth and a long tongue, squatting, ${L}`],
    ['crt_sandworm', 'sandworm', `a sandworm: a giant segmented worm rising up with a round mouth ringed with teeth, ${L}`],
    ['crt_mammoth', 'mammoth', `a woolly mammoth with long curved tusks and shaggy brown fur, ${L}`],
    ['crt_golem', 'golem', `a bone golem: a hulking construct of stitched bones and skulls with a glowing green heart, ${L}`],
    ['crt_infernal', 'infernal', `an infernal: a giant golem of black rock with green fire bursting from cracks and its head, ${L}`],
    ['crt_treasure_goblin', 'treasure goblin', `a treasure goblin: a small green goblin running with a huge bulging sack of gold coins on its back, ${L}`],
    ['crt_mimic', 'mimic', `a mimic: a wooden treasure chest monster with its lid open as jaws, sharp teeth and a long tongue, ${L}`],
    ['hero_warrior', 'warrior', `a heroic human warrior in heavy steel plate armour with a sword and a blank round shield, battle-ready, ${R}`],
    ['hero_rogue', 'rogue', `a heroic rogue in dark hooded leather armour with a face mask, holding two daggers, crouched and ready, ${R}`],
    ['hero_mage', 'mage', `a heroic mage in long blue robes holding a tall staff with a glowing crystal, a ball of arcane light in the other hand, ${R}`],
  ]},
  abilities_01: { category: 'skills', runtime_dir: 'abilities', style_preset: 'idlerpg_ability', style_override: 'ability icons are full-bleed painted tiles in the genre convention', cells: [
    ['abl_heroic_strike', 'slash', 'Heroic Strike: a gleaming sword cutting a blazing red-orange arc across the tile'],
    ['abl_iron_defense', 'shield wall', 'Iron Defense: a heavy steel shield seen head-on, glowing with a silver-white protective light'],
    ['abl_masterful_strikes', 'crossed swords', 'Masterful Strikes: two crossed swords throwing bright golden sparks where the blades meet'],
    ['abl_battle_shout', 'war horn', 'Battle Shout: a curved war horn blasting a visible red shockwave of sound'],
    ['abl_second_wind', 'gust', 'Second Wind: a swirling green gust of wind spiralling upward around a clenched armoured fist'],
    ['abl_backstab', 'dagger strike', 'Backstab: a dagger plunging downward out of deep purple shadow, a glint on the blade'],
    ['abl_poison_blade', 'poisoned blade', 'Poison Blade: a curved blade dripping bright green venom, drops falling'],
    ['abl_evasive_maneuvers', 'blur', 'Evasive Maneuvers: a dark figure dodging sideways, leaving three fading afterimages'],
    ['abl_keen_eye', 'eye', 'Keen Eye: a single fierce golden eye with a sharp narrow pupil, glowing'],
    ['abl_shadowstep', 'footprints', 'Shadowstep: glowing violet footprints fading into swirling black smoke'],
    ['abl_fireball', 'fireball', 'Fireball: a roaring ball of orange and yellow fire hurtling forward with a flaming tail'],
    ['abl_frost_nova', 'ice ring', 'Frost Nova: a ring of jagged ice spikes bursting outward from a bright blue centre'],
    ['abl_mana_surge', 'vortex', 'Mana Surge: a spiralling vortex of glowing blue mana energy'],
    ['abl_arcane_intellect', 'open hand', 'Arcane Intellect: an open palm with a floating glowing violet arcane orb above it'],
    ['abl_ice_barrier', 'ice dome', 'Ice Barrier: a faceted dome of pale blue ice crystals glowing from within'],
    ['abl_healing_touch', 'glowing hands', 'Healing Touch: two cupped hands holding warm golden-green healing light'],
    ['abl_smite', 'light beam', 'Smite: a column of brilliant golden light striking down from above into the ground'],
    ['sts_poisoned', 'venom drop', 'Poisoned status: a big glistening drop of green venom with bubbles'],
    ['sts_burning', 'flame', 'Burning status: a single tall licking orange flame'],
    ['sts_frozen', 'ice block', 'Frozen status: a cube of solid blue ice with frost cracks'],
    ['sts_shielded', 'bubble', 'Shielded status: a translucent glowing golden bubble'],
    ['sts_hasted', 'winged boot', 'Hasted status: a boot with small white wings at the heel, speed lines behind it'],
    ['sts_bleeding', 'blood drops', 'Bleeding status: three falling drops of dark red blood'],
    ['sts_weakened', 'broken sword', 'Weakened status: a steel sword snapped in two, the pieces falling apart'],
  ]},
  relics_01: { category: 'items', runtime_dir: 'relics', cells: [
    ['rel_totem_of_precision', 'carved totem', 'a small carved wooden totem topped with a hawk head, painted red and white, blank body with no markings'],
    ['rel_idol_of_fortitude', 'stone idol', 'a heavy grey stone idol of a stout seated bear, blank with no markings'],
    ['rel_sunstone', 'sunstone', 'a round glowing orange sunstone gem set in a gold sunburst mount'],
    ['rel_moonlace_charm', 'crescent charm', 'a silver crescent-moon charm with fine white lace ribbons hanging from it'],
    ['rel_greed_coin', 'coin', 'a single huge ancient gold coin with a square hole in the centre, blank faces with no markings'],
    ['rel_scroll_of_learning', 'scroll', 'a rolled parchment scroll tied with a blue ribbon and sealed, blank'],
    ['rel_phoenix_feather', 'feather', 'a long blazing phoenix feather of red, orange and gold, flickering at the tip'],
    ['rel_ember_crest', 'crest', 'a bronze shield-shaped crest with a glowing ember coal set in the middle, blank otherwise'],
    ['rel_keystone_of_swiftness', 'keystone', 'a wedge-shaped blue stone keystone with silver bands and wind swirling around it'],
    ['rel_vial_of_vitality', 'vial', 'a small glass vial with a cork, filled with glowing red liquid'],
    ['rel_shard_of_shielding', 'shard', 'a jagged white-silver crystal shard with a faint shield-shaped facet'],
    ['rel_seal_of_essence', 'wax seal', 'a large round blob of purple wax seal with a ribbon, blank with no markings'],
    ['rel_banner_of_titans', 'banner', 'a small war banner on a short pole, red cloth with gold fringe, blank with no emblem'],
    ['rel_codex_of_fortune', 'codex', 'a thick ancient book bound in green leather with gold clasps and a gold four-leaf clover shape on the cover'],
    ['rel_prism_of_mastery', 'prism', 'a triangular glass prism splitting light into a rainbow, on a small gold base'],
    ['cur_gold', 'gold pouch', 'a bulging leather pouch tied with string, spilling shiny gold coins'],
    ['cur_research', 'astrolabe', 'a brass astrolabe of nested rings and a central blue crystal'],
    ['cur_set_token', 'token', 'a hexagonal teal crystal token with a gold rim, blank face'],
    ['cur_prestige', 'laurel wreath', 'a golden laurel wreath'],
    ['cur_skill_point', 'faceted gem', 'a brilliant cut glowing yellow faceted gem'],
    ['cur_reforge', 'anvil', 'a black iron anvil with a hammer resting on it and orange sparks'],
    ['cur_chest', 'chest', 'a wooden treasure chest banded with iron, lid slightly open with golden light inside'],
    ['cur_bounty', 'notice', 'a nailed parchment notice with torn edges, blank, no writing'],
    ['cur_achievement', 'rosette', 'a blue and gold award rosette ribbon, blank centre'],
  ]},
  interface_01: { category: 'interface', runtime_dir: 'ui', cells: [
    ['afx_armored', 'shell plate', 'a thick curved steel armour plate with rivets, like a turtle shell'],
    ['afx_nimble', 'quill feather', 'a single white feather drifting, with motion lines'],
    ['afx_brutal', 'spiked fist', 'a clenched fist in a spiked iron knuckle gauntlet'],
    ['afx_frenzied', 'hand axes', 'two small hand axes crossed, red blood-stained edges'],
    ['afx_vampiric', 'fangs', 'a pair of long white vampire fangs with a drop of blood'],
    ['afx_thorned', 'bramble', 'a coiled thorny bramble vine'],
    ['afx_executioner', 'headsman axe', 'a large executioner\'s axe with a wide crescent blade'],
    ['afx_nullifying', 'cracked orb', 'a dark crystal ball with a deep crack and purple smoke leaking out'],
    ['afx_resistant', 'ward stone', 'a smooth grey river stone glowing with a faint blue ring of light'],
    ['afx_regenerating', 'sprout', 'a bright green sprouting plant with two leaves, glowing softly'],
    ['ui_combat', 'swords', 'two steel swords crossed in an X'],
    ['ui_bestiary', 'tome', 'a heavy brown leather book open showing blank pages, with a claw-mark clasp'],
    ['ui_sets', 'jewel cluster', 'a cluster of three cut gems, red, teal and purple, set together in gold'],
    ['ui_research', 'flask', 'a round-bottomed glass alchemy flask bubbling with green liquid'],
    ['ui_smithing', 'smithing hammer', 'a blacksmith hammer with a wooden handle and steel head'],
    ['ui_relics', 'reliquary', 'a small ornate gold reliquary box with a glass window and a glowing gem inside'],
    ['ui_prestige', 'crown', 'a gold crown with five points set with red gems'],
    ['ui_achievements', 'trophy cup', 'a two-handled gold trophy cup'],
    ['ui_bounties', 'quest scroll', 'a partly unrolled parchment scroll with a red wax seal, blank, no writing'],
    ['ui_offline', 'hourglass', 'a wooden hourglass with glowing blue sand'],
    ['ui_zones', 'compass', 'a brass compass with a red needle, blank face'],
    ['ui_rest', 'campfire', 'a small campfire of crossed logs with orange flames'],
    ['ui_boss', 'war horn', 'a large curved bone war horn with iron bands'],
    ['ui_danger', 'skull', 'a cracked bleached skull with dark eye sockets'],
  ]},
};

// Round 2 (owner approved 4 more calls, 2026-10-14). creatures_01 was refused twice (wide subjects
// crossing grid lines, then grid drift), so its 24 creatures are split across two sheets, each padded
// with 12 new creatures for the Corrupted zones. abilities_01 (tile layout) was refused twice, so the
// abilities are redrawn as isolated round medallions with the default object preset.
const c1 = sheets.creatures_01.cells;
const pick = (idx) => idx.map((i) => c1[i]);
sheets.creatures_03 = { ...sheets.creatures_01, cells: [
  ...pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 20, 21]),
  ['crt_treant', 'treant', `a corrupted treant: a walking gnarled tree with a bark face, glowing purple eyes and root legs, ${L}`],
  ['crt_wisp', 'wisp', `a will-o'-wisp: a small floating ball of pale green spirit flame with a faint face, ${L}`],
  ['crt_naga', 'naga', `a naga warrior: a serpent-tailed humanoid with blue scales, a scaled breastplate and a trident, ${L}`],
  ['crt_satyr', 'satyr', `a satyr: a goat-legged horned humanoid with a curved dagger and a leather vest, ${L}`],
  ['crt_owlbear', 'owlbear', `an owlbear: a huge bear with an owl's feathered head and beak, rearing up, ${L}`],
  ['crt_basilisk', 'basilisk', `a basilisk: a squat eight-legged lizard with spiky green scales and glowing yellow eyes, ${L}`],
  ['crt_ogre', 'ogre', `an ogre: a fat grey-skinned giant brute with one tusk, a loincloth and a tree-trunk club, ${L}`],
  ['crt_orc', 'orc', `an orc warrior: a green-skinned muscular warrior with tusks, spiked iron armour and a cleaver, ${L}`],
  ['crt_lizardman', 'lizardman', `a lizardman: an upright reptile warrior with a bone spear and a hide shield, ${L}`],
  ['crt_wyvern', 'wyvern', `a wyvern: a two-legged green dragon with bat wings folded close and a barbed tail curled around it, ${L}`],
  ['crt_manticore', 'manticore', `a manticore: a lion with leathery wings and a curled scorpion tail, crouched, ${L}`],
  ['crt_beetle', 'beetle', `a giant armoured beetle with a shiny black-green shell and big mandibles, ${L}`],
]};
sheets.creatures_04 = { ...sheets.creatures_01, cells: [
  ...pick([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 22, 23]),
  ['crt_minotaur', 'minotaur', `a minotaur: a bull-headed giant warrior with a double-bladed axe, ${L}`],
  ['crt_cyclops', 'cyclops', `a cyclops: a one-eyed giant with a fur cloak and a stone club, ${L}`],
  ['crt_gorgon', 'gorgon', `a gorgon: a fully armoured serpent-haired woman with a snake tail, holding a bow, ${L}`],
  ['crt_chimera', 'chimera', `a chimera: a beast with a lion's body, a goat head on its back and a snake for a tail, ${L}`],
  ['crt_crystal_golem', 'crystal golem', `a crystal golem: a hulking humanoid of jagged violet crystals, ${L}`],
  ['crt_phoenix', 'phoenix', `a phoenix: a great bird of flame with spread burning wings, ${L}`],
  ['crt_wraith', 'wraith', `a wraith: a hooded floating shadow in tattered black robes with glowing blue eyes and a scythe, ${L}`],
  ['crt_mummy', 'mummy', `a mummy: a shambling undead wrapped in old bandages with glowing eyes, ${L}`],
  ['crt_vampire', 'vampire', `a vampire lord: a pale nobleman in a high-collared black and red cloak, ${L}`],
  ['crt_dwarf', 'dwarf', `a dwarf berserker: a stout bearded warrior with two axes and a horned helmet, ${L}`],
  ['crt_crab', 'crab', `a giant crab with a barnacled red shell and huge raised claws, ${L}`],
  ['crt_floating_eye', 'floating eye', `a floating eye monster: a big hovering eyeball with a toothy mouth and short tentacles beneath, ${L}`],
]};
const MEDALLION = (motif) => `a round ornate bronze medallion with a raised rim, its face painted with ${motif}, seen from the front`;
sheets.abilities_02 = { category: 'skills', runtime_dir: 'abilities', cells: sheets.abilities_01.cells.map(([id, noun, text]) => {
  const motif = text.replace(/^[^:]+:\s*/, '').replace(/the tile/g, 'the medallion face');
  return [id, noun, MEDALLION(motif)];
})};
Object.assign(sheets, itemSheets); // second wave of item sheets
const SUPERSEDED_TEXT = new Set(); // ids whose glossary line is redrawn by a later sheet
for (const [id] of sheets.abilities_02.cells) SUPERSEDED_TEXT.add(id);

const glossary = { schema_version: 1, _comment: 'IdleRPG cell glossary', cells: {} };
for (const [name, def] of Object.entries(sheets)) {
  if (def.cells.length !== 24) throw new Error(`${name} has ${def.cells.length} cells`);
  const nouns = new Set();
  for (const [id, noun, text] of def.cells) {
    if (nouns.has(noun)) throw new Error(`${name}: noun ${noun} repeats`);
    nouns.add(noun);
    const prior = glossary.cells[id];
    if (prior && prior.text !== text && !(SUPERSEDED_TEXT.has(id) && name === 'abilities_02')) {
      throw new Error(`cell ${id} repeats across sheets with different text`);
    }
    glossary.cells[id] = { noun, text };
  }
  const request = { schema_version: 1, sheet_id: `sheet_${name}`, category: def.category };
  if (def.style_preset) { request.style_preset = def.style_preset; request.style_override = def.style_override; }
  Object.assign(request, { cells: def.cells.map(c => c[0]), runtime_dir: def.runtime_dir, source_dir: def.runtime_dir });
  writeFileSync(join(root, 'art', 'sheets', `${name}.json`), JSON.stringify(request, null, 2) + '\n');
}
writeFileSync(join(root, 'art', 'cell_glossary.json'), JSON.stringify(glossary, null, 2) + '\n');
console.log('wrote', Object.keys(sheets).length, 'sheets,', Object.keys(glossary.cells).length, 'cells');
