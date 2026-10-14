import { KNOWN_CREATURE_ART, allRosterNames, creatureArtId, creatureImageUrl, heroImageUrl } from './creature-art';
import { ALL_ZONES, CORRUPTED_ZONES, ZONES } from '../engine/zones';

describe('roster to art mapping (content lane)', () => {
  it('maps renamed and added roster names to their exact files', () => {
    const expected: Record<string, string> = {
      'Snow Leopard': 'snow_leopard', 'Voidwalker': 'voidwalker', 'Dire Bear': 'dire_bear', 'Giant Toad': 'giant_toad',
      'Sandworm': 'sandworm', 'Mammoth': 'mammoth', 'Vampire Bat': 'bat', 'Bone Golem': 'golem', 'Infernal': 'infernal',
      'Treasure Goblin': 'treasure_goblin', 'Mimic': 'mimic'
    };
    for (const [n, id] of Object.entries(expected)) expect(creatureArtId(n)).withContext(n).toBe(id);
  });

  it('every normal and Corrupted roster creature and boss has art, never the fallback', () => {
    for (const z of ALL_ZONES) {
      for (const n of [...z.creatures, z.boss]) {
        expect(creatureArtId(n)).withContext(z.id + ' ' + n).not.toBeNull();
        expect(creatureImageUrl('Fierce ' + n + ' of Doom')).withContext(n).toContain('assets/gen/creatures/');
      }
    }
  });

  it('the Corrupted zones use 24 distinct creatures in four zones of six', () => {
    const all = CORRUPTED_ZONES.flatMap(z => [...z.creatures, z.boss]);
    expect(CORRUPTED_ZONES.length).toBe(4);
    expect(new Set(all).size).toBe(24);
    for (const z of CORRUPTED_ZONES) expect(z.creatures.length + 1).toBe(6);
  });
});

describe('creature art mapping', () => {
  it('resolves every zones.ts creature and boss to an image url', () => {
    const names = allRosterNames();
    expect(names.length).toBe(ALL_ZONES.reduce((n, z) => n + z.creatures.length + 1, 0) + 2);
    for (const n of names) {
      const url = creatureImageUrl(n);
      expect(url).toMatch(/^assets\/(gen\/creatures\/crt_[a-z_]+\.webp|images\/monster_[1-7]\.jfif)$/);
    }
  });

  it('maps every zones.ts creature and boss to a file that exists in assets/gen/creatures', () => {
    const folder = new Set(["bandit","banshee","basilisk","bat","beetle","bog_beast","centaur","chimera","crab","crocolisk","crystal_golem","cultist","cyclops","dire_bear","doomguard","dragonkin","dust_elemental","dwarf","felhound","fire_elemental","fishman","floating_eye","forest_spider","frost_wyrm","gargoyle","ghoul","giant_toad","gnoll_chieftain","golem","gorgon","hag","harpy","hyena","ice_elemental","ice_troll","imp","infernal","kobold","lich","lizardman","mammoth","manticore","mimic","minotaur","mountain_giant","mummy","naga","ogre","orc","owlbear","phoenix","pit_lord","plague_rat","sandworm","satyr","scorpion","skeleton","snow_leopard","swamp_horror","timber_wolf","treant","treasure_goblin","vampire","voidwalker","wild_boar","wisp","wraith","wyvern","yeti"]);
    for (const n of allRosterNames()) {
      const id = creatureArtId(n);
      expect(id).withContext(n).not.toBeNull();
      expect(folder.has(id as string)).withContext(n).toBeTrue();
      expect(creatureImageUrl(n)).toBe(`assets/gen/creatures/crt_${id}.webp`);
    }
    for (const id of KNOWN_CREATURE_ART) expect(folder.has(id)).withContext(id).toBeTrue();
  });

  it('uses generated art where it exists', () => {
    expect(creatureImageUrl('Banshee')).toBe('assets/gen/creatures/crt_banshee.webp');
    expect(creatureImageUrl('Skeleton Warrior')).toBe('assets/gen/creatures/crt_skeleton.webp');
    expect(creatureImageUrl('The Lich Lord')).toBe('assets/gen/creatures/crt_lich.webp');
  });

  it('falls back deterministically for unknown names and ignores the Corrupted prefix', () => {
    expect(creatureArtId('Mystery Beast')).toBeNull();
    expect(creatureImageUrl('Mystery Beast')).toMatch(/monster_[1-7].jfif$/);
    expect(creatureImageUrl('Corrupted Mystery Beast')).toBe(creatureImageUrl('Mystery Beast'));
    expect(creatureImageUrl('Corrupted II Imp')).toBe(creatureImageUrl('Imp'));
  });

  it('picks hero art with a warrior default', () => {
    expect(heroImageUrl('mage')).toContain('hero_mage');
    expect(heroImageUrl('nope')).toContain('hero_warrior');
  });
});
