import { serializeItem, deserializeItem, validateSerializedItem } from './item-serialization';
import { Weapon, Armor, Shield } from '../models/item.model';

describe('Item Serialization', () => {

  describe('Malformed data', () => {
    const armor = (over: any = {}): any => ({
      type: 'Armor', name: 'Plate', slot: 'Chest', imagePath: 'x.png', level: 3, rarity: 'Rare',
      reinforceLevel: 0, armor: 10, maxArmor: 20, armorType: 'Plate', stats: [], maxStats: [], ...over
    });

    it('accepts a well-formed item and an old one without reforge fields', () => {
      expect(validateSerializedItem(armor())).toBeNull();
      expect(deserializeItem(armor()).reforgeRank).toBe(0);
    });

    it('throws on items that are not objects or have wrong-typed fields', () => {
      const bad: any[] = [null, 'x', 5, [], armor({ level: 'high' }), armor({ name: 3 }), armor({ stats: 'x' }),
        armor({ stats: [{ stat: 'str' }] }), armor({ armor: NaN }), armor({ type: 'Weapon' })];
      for (const b of bad) {
        expect(() => deserializeItem(b)).withContext(JSON.stringify(b)).toThrow();
      }
    });
  });

  describe('Weapon serialization', () => {
    it('should serialize a weapon correctly', () => {
      const weapon = new Weapon(
        'Test Sword',
        'Main Hand',
        'sword.jpg',
        10, 20, 1.5,
        15, 25, 1.2,
        'Sword',
        5,
        [{ stat: 'Strength', amount: 10 }],
        [{ stat: 'Strength', amount: 15 }],
        'Rare',
        2
      );

      const serialized = serializeItem(weapon);

      expect(serialized.type).toBe('Weapon');
      expect(serialized.name).toBe('Test Sword');
      expect(serialized.imagePath).toBe('sword.jpg');
      expect(serialized.minDamage).toBe(10);
      expect(serialized.maxDamage).toBe(20);
      expect(serialized.attackSpeed).toBe(1.5);
      expect(serialized.weaponType).toBe('Sword');
      expect(serialized.reinforceLevel).toBe(2);
    });

    it('should deserialize a weapon correctly', () => {
      const data = {
        type: 'Weapon' as const,
        name: 'Test Axe',
        slot: 'Main Hand',
        imagePath: 'axe.jpg',
        level: 10,
        rarity: 'Epic',
        reinforceLevel: 3,
        minDamage: 15,
        maxDamage: 30,
        attackSpeed: 2.0,
        maxMinDamage: 20,
        maxMaxDamage: 35,
        maxAttackSpeed: 1.8,
        weaponType: 'Axe',
        stats: [{ stat: 'Strength', amount: 20 }],
        maxStats: [{ stat: 'Strength', amount: 25 }]
      };

      const weapon = deserializeItem(data) as Weapon;

      expect(weapon).toBeInstanceOf(Weapon);
      expect(weapon.name).toBe('Test Axe');
      expect(weapon._minDamage).toBe(15);
      expect(weapon._maxDamage).toBe(30);
      expect(weapon.weaponType).toBe('Axe');
      expect(weapon.reinforceLevel).toBe(3);
    });

    it('should maintain weapon stats through round-trip', () => {
      const original = new Weapon(
        'Round Trip Sword',
        'Main Hand',
        'sword.jpg',
        5, 10, 1.0,
        8, 12, 0.9,
        'Sword',
        3,
        [{ stat: 'Agility', amount: 5 }],
        [{ stat: 'Agility', amount: 8 }],
        'Uncommon',
        1
      );

      const serialized = serializeItem(original);
      const deserialized = deserializeItem(serialized) as Weapon;

      expect(deserialized.name).toBe(original.name);
      expect(deserialized._minDamage).toBe(original._minDamage);
      expect(deserialized.stats[0].amount).toBe(original.stats[0].amount);
    });
  });

  describe('Armor serialization', () => {
    it('should serialize armor correctly', () => {
      const armor = new Armor(
        'Test Chest',
        'Chest',
        'chest.jpg',
        50,
        75,
        'Plate',
        8,
        [{ stat: 'Stamina', amount: 15 }],
        [{ stat: 'Stamina', amount: 20 }],
        'Rare',
        1
      );

      const serialized = serializeItem(armor);

      expect(serialized.type).toBe('Armor');
      expect(serialized.armor).toBe(50);
      expect(serialized.maxArmor).toBe(75);
      expect(serialized.armorType).toBe('Plate');
    });

    it('should deserialize armor correctly', () => {
      const data = {
        type: 'Armor' as const,
        name: 'Test Helmet',
        slot: 'Head',
        imagePath: 'helm.jpg',
        level: 5,
        rarity: 'Epic',
        reinforceLevel: 0,
        armor: 30,
        maxArmor: 40,
        armorType: 'Leather',
        stats: [{ stat: 'Intellect', amount: 10 }],
        maxStats: [{ stat: 'Intellect', amount: 15 }]
      };

      const armor = deserializeItem(data) as Armor;

      expect(armor).toBeInstanceOf(Armor);
      expect(armor._armor).toBe(30);
      expect(armor.armorType).toBe('Leather');
    });
  });

  describe('Shield serialization', () => {
    it('should serialize shield correctly', () => {
      const shield = new Shield(
        'Test Shield',
        'Off Hand',
        'shield.jpg',
        40,
        50,
        6,
        [{ stat: 'Stamina', amount: 12 }],
        [{ stat: 'Stamina', amount: 18 }],
        'Rare',
        0
      );

      const serialized = serializeItem(shield);

      expect(serialized.type).toBe('Shield');
      expect(serialized.armor).toBe(40);
      expect(serialized.maxArmor).toBe(50);
    });

    it('should deserialize shield correctly', () => {
      const data = {
        type: 'Shield' as const,
        name: 'Test Shield',
        slot: 'Off Hand',
        imagePath: 'shield.jpg',
        level: 7,
        rarity: 'Mythic',
        reinforceLevel: 2,
        armor: 45,
        maxArmor: 55,
        stats: [{ stat: 'Spirit', amount: 14 }],
        maxStats: [{ stat: 'Spirit', amount: 20 }]
      };

      const shield = deserializeItem(data) as Shield;

      expect(shield).toBeInstanceOf(Shield);
      expect(shield._armor).toBe(45);
    });
  });

  describe('Edge cases', () => {
    it('should handle items with no stats', () => {
      const weapon = new Weapon(
        'Basic Sword',
        'Main Hand',
        'sword.jpg',
        1, 2, 1.0,
        2, 3, 0.9,
        'Sword',
        1,
        [],
        [],
        'Common',
        0
      );

      const serialized = serializeItem(weapon);
      const deserialized = deserializeItem(serialized);

      expect(deserialized.stats).toEqual([]);
    });

    it('should handle high reinforcement levels', () => {
      const weapon = new Weapon(
        'Max Reinforced',
        'Main Hand',
        'sword.jpg',
        50, 100, 0.5,
        60, 120, 0.4,
        'Sword',
        50,
        [{ stat: 'Strength', amount: 100 }],
        [{ stat: 'Strength', amount: 120 }],
        'Mythic',
        99
      );

      const serialized = serializeItem(weapon);
      const deserialized = deserializeItem(serialized) as Weapon;

      expect(deserialized.reinforceLevel).toBe(99);
    });
  });

  describe("Painted art paths", () => {
    it("round-trips new gen paths and keeps legacy jpg paths", () => {
      for (const p of ["gen/items/weapons/wpn_scimitar.webp", "Sword_1.jpg"]) {
        const w = new Weapon("Test", "Main Hand", p, 1, 2, 1, 1, 2, 1, "Sword", 1, [], [], "Common");
        expect(deserializeItem(serializeItem(w)).imagePath).toBe(p);
      }
    });
  });

});
