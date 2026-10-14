import { allRosterNames, creatureArtId, creatureImageUrl, heroImageUrl } from './creature-art';
import { ZONES } from '../engine/zones';

describe('creature art mapping', () => {
  it('resolves every zones.ts creature and boss to an image url', () => {
    const names = allRosterNames();
    expect(names.length).toBe(ZONES.length * 6);
    for (const n of names) {
      const url = creatureImageUrl(n);
      expect(url).toMatch(/^assets\/(gen\/creatures\/crt_[a-z_]+\.webp|images\/monster_[1-7]\.jfif)$/);
    }
  });

  it('uses generated art where it exists', () => {
    expect(creatureImageUrl('Banshee')).toBe('assets/gen/creatures/crt_banshee.webp');
    expect(creatureImageUrl('Skeleton Warrior')).toBe('assets/gen/creatures/crt_skeleton.webp');
    expect(creatureImageUrl('The Lich Lord')).toBe('assets/gen/creatures/crt_lich.webp');
  });

  it('falls back deterministically and ignores the Corrupted prefix', () => {
    expect(creatureArtId('Timber Wolf')).toBeNull();
    expect(creatureImageUrl('Timber Wolf')).toBe(creatureImageUrl('Timber Wolf'));
    expect(creatureImageUrl('Corrupted Timber Wolf')).toBe(creatureImageUrl('Timber Wolf'));
    expect(creatureImageUrl('Corrupted II Imp')).toBe(creatureImageUrl('Imp'));
  });

  it('picks hero art with a warrior default', () => {
    expect(heroImageUrl('mage')).toContain('hero_mage');
    expect(heroImageUrl('nope')).toContain('hero_warrior');
  });
});
