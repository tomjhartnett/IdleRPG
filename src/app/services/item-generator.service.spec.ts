import { TestBed } from '@angular/core/testing';
import { ItemGeneratorService } from './item-generator.service';
import { RelicManagerService } from './relic-manager.service';
import { Weapon, Armor, Shield } from '../models/item.model';
import { ITEM_ICON_POOLS, ARMOR_ICON_POOLS } from "../data/art";
import { ITEM_SETS } from "../models/item-set.model";
import { withSeededRandom } from '../utils/combat-math';

describe('ItemGeneratorService', () => {
  let service: ItemGeneratorService;
  let relicService: RelicManagerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ItemGeneratorService, RelicManagerService]
    });
    service = TestBed.inject(ItemGeneratorService);
    relicService = TestBed.inject(RelicManagerService);
  });

  describe('Service creation', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should have slot definitions', () => {
      expect(service.slots.length).toBe(14);
    });

    it('should have main hand types', () => {
      expect(service.mainHandTypes.length).toBeGreaterThan(0);
    });

    it('should have off hand types', () => {
      expect(service.offHandTypes.length).toBeGreaterThan(0);
    });

    it('should have item names mapped', () => {
      expect(service._itemName.size).toBeGreaterThan(0);
    });
  });

  describe('generateItem', () => {
    it('should generate an item', () => {
      const item = service.generateItem(1, 'Common', 'Main Hand');
      expect(item).toBeTruthy();
    });

    it('should generate item at specified level', () => {
      const item = service.generateItem(10, 'Common', 'Chest');
      expect(item.level).toBe(10);
    });

    it('should generate item with specified rarity', () => {
      const item = service.generateItem(5, 'Epic', 'Head');
      expect(item.rarity).toBe('Epic');
    });

    it('should generate item in specified slot', () => {
      const item = service.generateItem(30, 'Common', 'Hands'); // Hands unlocks at level 30
      expect(item.slot).toBe('Hands');
    });

    it('should generate weapon for Main Hand', () => {
      const item = service.generateItem(1, 'Common', 'Main Hand');
      expect(item instanceof Weapon).toBe(true);
    });

    it('should generate armor for Chest', () => {
      const item = service.generateItem(15, 'Common', 'Chest'); // Chest unlocks at level 15
      expect(item instanceof Armor).toBe(true);
    });

    it('should generate shield or weapon for Off Hand', () => {
      const item = service.generateItem(5, 'Common', 'Off Hand'); // Off Hand unlocks at level 5
      expect(item instanceof Shield || item instanceof Weapon).toBe(true);
    });

    it('should generate random slot when not specified', () => {
      const item = service.generateItem(1, 'Common');
      expect(service.slots).toContain(item.slot);
    });

    it('should avoid weapon when avoidWeapon is true', () => {
      const items = [];
      for (let i = 0; i < 20; i++) {
        const item = service.generateItem(1, 'Common', undefined, true);
        items.push(item);
      }
      const hasMainHand = items.some(i => i.slot === 'Main Hand');
      expect(hasMainHand).toBe(false);
    });

    it('should generate items with stats', () => {
      const item = service.generateItem(5, 'Rare', 'Chest');
      expect(item.stats.length).toBeGreaterThan(0);
    });

    it('should generate items with maxStats', () => {
      const item = service.generateItem(5, 'Rare', 'Chest');
      expect(item.maxStats.length).toBeGreaterThan(0);
    });

    it('should scale damage with level for weapons', () => {
      const weapon1 = service.generateItem(1, 'Common', 'Main Hand') as Weapon;
      const weapon10 = service.generateItem(10, 'Common', 'Main Hand') as Weapon;
      expect(weapon10.minDamage).toBeGreaterThan(weapon1.minDamage);
    });

    it('should scale armor with level', () => {
      const armor1 = service.generateItem(1, 'Common', 'Shoulders') as Armor; // Shoulders unlocked at level 1
      const armor10 = service.generateItem(10, 'Common', 'Shoulders') as Armor;
      expect(armor10.armor).toBeGreaterThan(armor1.armor);
    });
  });

  describe('Rarity distribution', () => {
    it('should generate random rarity when not specified', () => {
      const item = service.generateItem(1, 'Random');
      expect(['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic']).toContain(item.rarity);
    });

    it('should respect minRarity', () => {
      const items = [];
      for (let i = 0; i < 50; i++) {
        const item = service.generateItem(1, 'Random', 'Chest', false, 'Rare');
        items.push(item);
      }
      const hasCommon = items.some(i => i.rarity === 'Common');
      const hasUncommon = items.some(i => i.rarity === 'Uncommon');
      expect(hasCommon).toBe(false);
      expect(hasUncommon).toBe(false);
    });

    it('should generate mostly common items', () => {
      const items = [];
      for (let i = 0; i < 100; i++) {
        const item = service.generateItem(1, 'Random', 'Chest');
        items.push(item);
      }
      const commonCount = items.filter(i => i.rarity === 'Common').length;
      // Should be around 51% common
      expect(commonCount).toBeGreaterThan(30);
    });

    it('should generate all rarities eventually', () => {
      const rarities = new Set();
      for (let i = 0; i < 200; i++) {
        const item = service.generateItem(1, 'Random', 'Chest');
        rarities.add(item.rarity);
      }
      expect(rarities.size).toBeGreaterThan(3);
    });

    it('should apply rare drop bonus from relics', () => {
      spyOnProperty(relicService, 'totalRareDropBonus').and.returnValue(0.1); // 10% bonus
      const items = [];
      for (let i = 0; i < 100; i++) {
        const item = service.generateItem(1, 'Random', 'Chest');
        items.push(item);
      }
      const rareOrBetter = items.filter(i =>
        ['Rare', 'Epic', 'Legendary', 'Mythic'].includes(i.rarity)
      ).length;
      // With bonus, should get more rare items
      expect(rareOrBetter).toBeGreaterThan(5);
    });
  });

  describe('getMinDropRarity', () => {
    it('should return Common for Common monsters', () => {
      expect(service.getMinDropRarity('Common')).toBe('Common');
    });

    it('should return Common for Uncommon monsters', () => {
      expect(service.getMinDropRarity('Uncommon')).toBe('Common');
    });

    it('should return Uncommon for Rare monsters', () => {
      expect(service.getMinDropRarity('Rare')).toBe('Uncommon');
    });

    it('should return Rare for Epic monsters', () => {
      expect(service.getMinDropRarity('Epic')).toBe('Rare');
    });

    it('should return Epic for Legendary monsters', () => {
      expect(service.getMinDropRarity('Legendary')).toBe('Epic');
    });

    it('should return Legendary for Boss monsters', () => {
      expect(service.getMinDropRarity('Boss')).toBe('Legendary');
    });
  });

  describe('upgradeWeapon', () => {
    it('should upgrade weapon to new rarity', () => {
      const weapon = service.generateItem(5, 'Common', 'Main Hand') as Weapon;
      const upgraded = service.upgradeWeapon(weapon, 'Rare');
      expect(upgraded.rarity).toBe('Rare');
    });

    it('should maintain weapon level', () => {
      const weapon = service.generateItem(5, 'Common', 'Main Hand') as Weapon;
      const upgraded = service.upgradeWeapon(weapon, 'Rare');
      expect(upgraded.level).toBe(5);
    });

    it('should improve weapon stats', () => {
      const weapon = service.generateItem(5, 'Common', 'Main Hand') as Weapon;
      const oldDps = parseFloat(weapon.DPS);
      const upgraded = service.upgradeWeapon(weapon, 'Rare');
      const newDps = parseFloat(upgraded.DPS);
      expect(newDps).toBeGreaterThan(oldDps);
    });

    it('should try multiple rolls for better stats', () => {
      const weapon = service.generateItem(5, 'Common', 'Main Hand') as Weapon;
      const upgraded = service.upgradeWeapon(weapon, 'Epic');
      // After 10 rolls, should get decent stats
      expect(parseFloat(upgraded.DPS)).toBeGreaterThan(0);
    });

    it('should preserve weapon stats types', () => {
      const weapon = service.generateItem(5, 'Common', 'Main Hand') as Weapon;
      weapon.stats = [{ stat: 'Strength', amount: 10 }];
      const upgraded = service.upgradeWeapon(weapon, 'Rare');
      expect(upgraded.stats.some(s => s.stat === 'Strength')).toBe(true);
    });
  });

  describe('getStatCountForRarity', () => {
    it('should return 0 for Common', () => {
      expect(service.getStatCountForRarity('Common')).toBe(0);
    });

    it('should return 1 for Uncommon', () => {
      expect(service.getStatCountForRarity('Uncommon')).toBe(1);
    });

    it('should return 2 for Rare', () => {
      expect(service.getStatCountForRarity('Rare')).toBe(2);
    });

    it('should return 3 for Epic', () => {
      expect(service.getStatCountForRarity('Epic')).toBe(3);
    });

    it('should return 4 for Legendary', () => {
      expect(service.getStatCountForRarity('Legendary')).toBe(4);
    });

    it('should return 5 for Mythic', () => {
      expect(service.getStatCountForRarity('Mythic')).toBe(5);
    });
  });

  describe('Serialization and stat roll bounds', () => {
    it('should serialize items with base rolls', () => {
      const item = service.generateItem(5, 'Rare', 'Main Hand') as Weapon;
      expect(item.minDamage).toBeDefined();
      expect(item.maxDamage).toBeDefined();
      expect(typeof item.minDamage).toBe('number');
      expect(typeof item.maxDamage).toBe('number');
    });

    it('should serialize items with max rolls for quality calculation', () => {
      const item = service.generateItem(5, 'Rare', 'Main Hand') as Weapon;
      // Max rolls are stored internally, verify via quality percentages
      expect(item.minDamagePercent).toBeDefined();
      expect(item.maxDamagePercent).toBeDefined();
      expect(item.minDamagePercent).toBeGreaterThanOrEqual(0);
      expect(item.maxDamagePercent).toBeLessThanOrEqual(100);
    });

    it('should maintain stat roll bounds - min never exceeds max', () => {
      for (let i = 0; i < 20; i++) {
        const item = service.generateItem(10, 'Random', 'Main Hand') as Weapon;
        expect(item.minDamage).toBeLessThanOrEqual(item.maxDamage);
      }
    });

    it('should keep current rolls within quality bounds', () => {
      for (let i = 0; i < 20; i++) {
        const item = service.generateItem(10, 'Random', 'Main Hand') as Weapon;
        // Quality percentages should be valid
        expect(item.minDamagePercent).toBeGreaterThanOrEqual(0);
        expect(item.minDamagePercent).toBeLessThanOrEqual(100);
      }
    });

    it('should handle serialization round-trip for weapons', () => {
      const original = service.generateItem(5, 'Epic', 'Main Hand') as Weapon;

      // Serialize to JSON
      const json = JSON.stringify({
        name: original.name,
        slot: original.slot,
        minDamage: original.minDamage,
        maxDamage: original.maxDamage,
        attackSpeed: original.attackSpeed,
        weaponType: original.weaponType,
        level: original.level,
        rarity: original.rarity,
        reinforceLevel: original.reinforceLevel
      });

      // Parse and verify
      const parsed = JSON.parse(json);
      expect(parsed.minDamage).toBe(original.minDamage);
      expect(parsed.maxDamage).toBe(original.maxDamage);
      expect(parsed.level).toBe(original.level);
      expect(parsed.rarity).toBe(original.rarity);
    });

    it('should handle serialization round-trip for armor', () => {
      const original = service.generateItem(5, 'Rare', 'Chest') as Armor;

      // Serialize to JSON
      const json = JSON.stringify({
        name: original.name,
        slot: original.slot,
        armor: original.armor,
        armorType: original.armorType,
        level: original.level,
        rarity: original.rarity,
        reinforceLevel: original.reinforceLevel
      });

      // Parse and verify
      const parsed = JSON.parse(json);
      expect(parsed.armor).toBe(original.armor);
      expect(parsed.level).toBe(original.level);
      expect(parsed.rarity).toBe(original.rarity);
    });

    it('should preserve stat arrays through serialization', () => {
      const original = service.generateItem(5, 'Epic', 'Chest');
      const statsJson = JSON.stringify(original.stats);
      const maxStatsJson = JSON.stringify(original.maxStats);

      const restoredStats = JSON.parse(statsJson);
      const restoredMaxStats = JSON.parse(maxStatsJson);

      expect(restoredStats).toEqual(original.stats);
      expect(restoredMaxStats).toEqual(original.maxStats);
    });
  });

  describe('Rarity distribution sanity checks', () => {
    it('should generate Common items most frequently', () => {
      const counts: Record<string, number> = {};
      for (let i = 0; i < 200; i++) {
        const item = service.generateItem(5, 'Random', 'Chest');
        counts[item.rarity] = (counts[item.rarity] || 0) + 1;
      }

      expect(counts['Common']).toBeGreaterThan(counts['Rare'] || 0);
      expect(counts['Common']).toBeGreaterThan(counts['Epic'] || 0);
    });

    it('should generate Legendary/Mythic items rarely', () => {
      const counts: Record<string, number> = {};
      for (let i = 0; i < 200; i++) {
        const item = service.generateItem(5, 'Random', 'Chest');
        counts[item.rarity] = (counts[item.rarity] || 0) + 1;
      }

      const legendary = counts['Legendary'] || 0;
      const mythic = counts['Mythic'] || 0;
      const common = counts['Common'] || 0;

      expect(legendary + mythic).toBeLessThan(common);
    });

    it('should respect rarity ordering: Common > Uncommon > Rare > Epic > Legendary > Mythic', () => {
      const counts: Record<string, number> = {
        'Common': 0, 'Uncommon': 0, 'Rare': 0,
        'Epic': 0, 'Legendary': 0, 'Mythic': 0
      };

      for (let i = 0; i < 500; i++) {
        const item = service.generateItem(5, 'Random', 'Chest');
        counts[item.rarity]++;
      }

      // Common should be most frequent
      expect(counts['Common']).toBeGreaterThan(50);

      // Higher rarities should be progressively less common
      expect(counts['Common'] + counts['Uncommon']).toBeGreaterThan(counts['Rare'] + counts['Epic']);
    });

    it('should increase rare drop chance with relic bonus', () => {
      spyOnProperty(service['relicService'], 'totalRareDropBonus').and.returnValue(0.5); // 50% bonus

      const countsWithBonus: Record<string, number> = {};
      for (let i = 0; i < 200; i++) {
        const item = service.generateItem(5, 'Random', 'Chest');
        countsWithBonus[item.rarity] = (countsWithBonus[item.rarity] || 0) + 1;
      }

      const rareOrBetter = ['Rare', 'Epic', 'Legendary', 'Mythic']
        .reduce((sum, r) => sum + (countsWithBonus[r] || 0), 0);

      // With 50% bonus, should get more rare items
      expect(rareOrBetter).toBeGreaterThan(15);
    });

    it('should generate all rarity tiers in large sample', () => {
      const rarities = new Set<string>();
      for (let i = 0; i < 500; i++) {
        const item = service.generateItem(5, 'Random', 'Chest');
        rarities.add(item.rarity);
      }

      // Should see at least Common, Uncommon, Rare in 500 rolls
      expect(rarities.has('Common')).toBe(true);
      expect(rarities.has('Uncommon')).toBe(true);
      expect(rarities.size).toBeGreaterThanOrEqual(3);
    });

    it('should honor minRarity constraint', () => {
      const items = [];
      for (let i = 0; i < 50; i++) {
        items.push(service.generateItem(5, 'Random', 'Chest', false, 'Epic'));
      }

      const hasCommon = items.some(i => i.rarity === 'Common');
      const hasUncommon = items.some(i => i.rarity === 'Uncommon');
      const hasRare = items.some(i => i.rarity === 'Rare');

      expect(hasCommon).toBe(false);
      expect(hasUncommon).toBe(false);
      expect(hasRare).toBe(false);
    });
  });

  describe('Item quality variance', () => {
    it('should generate items with varying quality percentages', () => {
      const qualities = new Set<number>();
      for (let i = 0; i < 100; i++) { // Increased from 30 to 100 for better RNG coverage
        const item = service.generateItem(5, 'Rare', 'Main Hand') as Weapon;
        qualities.add(item.minDamagePercent);
      }

      // Should have variation in quality (at least 2 different values with 100 samples)
      expect(qualities.size).toBeGreaterThanOrEqual(2);
    });

    it('should keep quality percentages within 0-100 bounds', () => {
      for (let i = 0; i < 50; i++) {
        const item = service.generateItem(10, 'Random', 'Chest');
        if (item instanceof Weapon) {
          expect(item.minDamagePercent).toBeGreaterThanOrEqual(0);
          expect(item.minDamagePercent).toBeLessThanOrEqual(100);
          expect(item.maxDamagePercent).toBeGreaterThanOrEqual(0);
          expect(item.maxDamagePercent).toBeLessThanOrEqual(100);
        } else if (item instanceof Armor) {
          expect(item.armorPercent).toBeGreaterThanOrEqual(0);
          expect(item.armorPercent).toBeLessThanOrEqual(100);
        }
      }
    });
  });

  describe('Item quality', () => {
    it('should generate items with variable quality', () => {
      // Seeded so this can't flake: 20 unseeded draws can legitimately collide on
      // a single quality bucket, which used to fail the build at random.
      const qualities = withSeededRandom(20240815, () => {
        const seen = new Set();
        for (let i = 0; i < 20; i++) {
          const weapon = service.generateItem(5, 'Rare', 'Main Hand') as Weapon;
          seen.add(weapon.minDamagePercent);
        }
        return seen;
      });
      expect(qualities.size).toBeGreaterThan(1);
    });

    it('should generate higher quality items for better rarities', () => {
      const common = service.generateItem(10, 'Common', 'Main Hand') as Weapon;
      const legendary = service.generateItem(10, 'Legendary', 'Main Hand') as Weapon;
      expect(legendary.maxDamage).toBeGreaterThan(common.maxDamage);
    });
  });

  describe('Edge cases', () => {
    it('should handle level 0', () => {
      const item = service.generateItem(0, 'Common', 'Chest');
      expect(item).toBeTruthy();
    });

    it('should handle very high levels', () => {
      const item = service.generateItem(1000, 'Common', 'Main Hand');
      expect(item.level).toBe(1000);
    });

    it('should handle all slot types', () => {
      service.slots.forEach(slot => {
        const item = service.generateItem(50, 'Common', slot); // Level 50 - all slots unlocked
        expect(item.slot).toBe(slot);
      });
    });

    it('should handle all rarities', () => {
      const rarities: Array<'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic'> =
        ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
      rarities.forEach(rarity => {
        const item = service.generateItem(5, rarity, 'Chest');
        expect(item.rarity).toBe(rarity);
      });
    });
  });

  describe("Painted icons", () => {
    const poolIds = (t: string) => ITEM_ICON_POOLS[t].map(i => i.path);

    it("picks weapon, shield and slot icons from the right pool and names match the icon", () => {
      for (let n = 0; n < 150; n++) {
        for (const slot of service.slots) {
          const item = service.generateItem(10, "Common", slot);
          expect(item.imagePath.startsWith("gen/items/")).toBeTrue();
          const type = slot === "Main Hand" ? (item as Weapon).weaponType
            : slot === "Off Hand" ? (item instanceof Shield ? "Shield" : "Offhand Dagger") : slot;
          const pool = ITEM_ICON_POOLS[type];
          expect(pool).toBeDefined();
          expect(poolIds(type)).toContain(item.imagePath);
          const icon = pool.find(i => i.path === item.imagePath)!;
          expect(item.name).toContain(icon.noun);
        }
      }
    });

    it("names a scimitar as a Scimitar, not a Sword", () => {
      const scimitar = ITEM_ICON_POOLS["Sword"].find(i => i.id === "scimitar")!;
      expect(service.getRandomName("Sword", undefined, undefined, scimitar.noun)).toContain("Scimitar");
    });

    it("falls back to legacy jpg paths for unknown types", () => {
      expect(service.getRandomImage("Nonsense")).toMatch(/^Nonsense_[12].jpg$/);
    });
  });

});

describe('ItemGeneratorService set piece art', () => {
  it('gives the same set piece the same picture every time it is made', () => {
    const gen = new ItemGeneratorService(new RelicManagerService());
    for (const slot of ['Head', 'Chest', 'Main Hand', 'Off Hand']) {
      const a = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", slot, 'Mythic');
      const b = gen.generateSetItem(80, 'berserker_rage', "Berserker's Rage", slot, 'Mythic');
      expect(b.imagePath).withContext(slot).toBe(a.imagePath);
      expect(gen.setPieceImageFor(a as any)).withContext(slot).toBe(a.imagePath);
    }
  });
});

describe('ItemGeneratorService armour types', () => {
  let service: ItemGeneratorService;
  beforeEach(() => {
    TestBed.configureTestingModule({providers: [ItemGeneratorService, RelicManagerService]});
    service = TestBed.inject(ItemGeneratorService);
  });
  const slots = ['Head', 'Shoulders', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet'];

  it('generated armour: icon is in its type pool and the name ends with the icon noun', () => {
    for (let i = 0; i < 200; i++) {
      const slot = slots[i % slots.length];
      const item = service.generateItem(10, 'Common', slot) as Armor;
      const pool = ARMOR_ICON_POOLS[item.armorType][slot];
      const icon = pool.find(p => p.path === item.imagePath);
      expect(icon).withContext(item.name).toBeTruthy();
      expect(item.name).toContain(` ${icon!.noun} of the `);
    }
  });

  it('weapon names always match their type pool noun and picture', () => {
    for (let i = 0; i < 200; i++) {
      const w = service.generateItem(10, 'Common', 'Main Hand') as Weapon;
      const icon = ITEM_ICON_POOLS[w.weaponType].find(p => p.path === w.imagePath);
      expect(icon).toBeTruthy();
      expect(w.name).toContain(` ${icon!.noun} of the `);
    }
  });

  it('set pieces share the set armour type, fixed art, and are named after the icon', () => {
    for (const set of ITEM_SETS) {
      for (const slot of slots) {
        const a = service.generateSetItem(5, set.id, set.name, slot) as Armor;
        const b = service.generateSetItem(50, set.id, set.name, slot) as Armor;
        expect(a.armorType).toBe(set.armorType!);
        expect(a.imagePath).toBe(b.imagePath);
        expect(ARMOR_ICON_POOLS[set.armorType!][slot].some(p => p.path === a.imagePath)).toBeTrue();
        const noun = ARMOR_ICON_POOLS[set.armorType!][slot].find(p => p.path === a.imagePath)!.noun;
        expect(a.name).toBe(`${set.name} ${noun}`);
      }
    }
    const chest = service.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Chest') as Armor;
    expect(ARMOR_ICON_POOLS['Plate']['Chest'].map(p => p.path)).toContain(chest.imagePath); // plate chest art, never a robe
    expect(chest.name.startsWith("Berserker's Rage ")).toBeTrue();
  });

  it('set weapons are named after their weapon type icon', () => {
    for (const set of ITEM_SETS) {
      const w = service.generateSetItem(5, set.id, set.name, 'Main Hand') as Weapon;
      const icon = ITEM_ICON_POOLS[w.weaponType].find(p => p.path === w.imagePath)!;
      expect(w.name).toBe(`${set.name} ${icon.noun}`);
    }
  });

  it('fitSetItem moves an old robe-for-plate set item onto the set type, art and name', () => {
    const old = new Armor("Berserker's Rage Chestplate", 'Chest', 'gen/items/armor/arm_robe.webp', 10, 10, 'Cloth', 5, [], [], 'Mythic');
    old.setId = 'berserker_rage'; old.setName = "Berserker's Rage";
    expect(service.fitSetItem(old)).toBeTrue();
    expect(old.armorType).toBe('Plate');
    expect(ARMOR_ICON_POOLS['Plate']['Chest'].map(p => p.path)).toContain(old.imagePath);
    const noun = ARMOR_ICON_POOLS['Plate']['Chest'].find(p => p.path === old.imagePath)!.noun;
    expect(old.name).toBe(`Berserker's Rage ${noun}`);
    expect(old.armor).toBe(10);
  });

  it('fitItemArt fixes a mismatched normal item without touching stats', () => {
    const old = new Armor('Rusty Helm of the Bear', 'Head', 'Head_1.jpg', 10, 10, 'Plate', 5, [], [], 'Common');
    expect(service.fitItemArt(old)).toBeTrue();
    expect(ARMOR_ICON_POOLS['Plate']['Head'].map(p => p.path)).toContain(old.imagePath);
    const helmNoun = ARMOR_ICON_POOLS['Plate']['Head'].find(p => p.path === old.imagePath)!.noun;
    expect(old.name).toBe(`Rusty ${helmNoun} of the Bear`);
    const ok = new Armor('Rusty Robe of the Bear', 'Chest', 'gen/items/armor/arm_robe.webp', 10, 10, 'Cloth', 5, [], [], 'Common');
    expect(service.fitItemArt(ok)).toBeFalse();
    const mace = new Weapon('Rusty Sword of the Bear', 'Main Hand', 'gen/items/weapons/wpn_mace.webp', 1, 2, 1, 1, 2, 1, 'Mace', 5, [], [], 'Common');
    service.fitItemArt(mace);
    expect(mace.name).toBe('Rusty Mace of the Bear');
  });
});
