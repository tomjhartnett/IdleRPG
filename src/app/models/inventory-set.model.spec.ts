import { InventorySet } from './inventory-set.model';
import { Weapon, Armor, Shield } from './item.model';

describe('InventorySet', () => {
  let inventorySet: InventorySet;

  beforeEach(() => {
    inventorySet = new InventorySet();
  });

  describe('Construction', () => {
    it('should create an empty instance', () => {
      expect(inventorySet).toBeTruthy();
      expect(inventorySet.slots.size).toBe(0);
    });

    it('should initialize with starting items', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      const inv = new InventorySet([weapon]);
      expect(inv.slots.size).toBe(1);
      expect(inv.slots.get('Main Hand')).toBe(weapon);
    });

    it('should initialize updateObservable', () => {
      expect(inventorySet.updateObservable).toBeTruthy();
    });

    it('should have no lastEquipedItem initially', () => {
      expect(inventorySet.lastEquipedItem).toBeUndefined();
    });
  });

  describe('addItem', () => {
    it('should add item to correct slot', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      inventorySet.addItem(weapon);
      expect(inventorySet.slots.get('Main Hand')).toBe(weapon);
    });

    it('should replace existing item in slot', () => {
      const weapon1 = new Weapon('Sword1', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      const weapon2 = new Weapon('Sword2', 'Main Hand', 'img', 15, 25, 1.3, 20, 30, 1.1, 'Sword', 7, [], [], 'Rare');

      inventorySet.addItem(weapon1);
      inventorySet.addItem(weapon2);

      expect(inventorySet.slots.get('Main Hand')).toBe(weapon2);
    });

    it('should store replaced item in lastEquipedItem', () => {
      const weapon1 = new Weapon('Sword1', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      const weapon2 = new Weapon('Sword2', 'Main Hand', 'img', 15, 25, 1.3, 20, 30, 1.1, 'Sword', 7, [], [], 'Rare');

      inventorySet.addItem(weapon1);
      inventorySet.addItem(weapon2);

      expect(inventorySet.lastEquipedItem).toBe(weapon1);
    });

    it('should handle multiple different slots', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      const armor = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10, [], [], 'Epic');

      inventorySet.addItem(weapon);
      inventorySet.addItem(armor);

      expect(inventorySet.slots.size).toBe(2);
      expect(inventorySet.slots.get('Main Hand')).toBe(weapon);
      expect(inventorySet.slots.get('Chest')).toBe(armor);
    });
  });

  describe('Stat aggregation', () => {
    it('should return 0 strength when empty', () => {
      expect(inventorySet.strength).toBe(0);
    });

    it('should sum strength from all items', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5,
        [{ stat: 'Strength', amount: 10 }], [{ stat: 'Strength', amount: 15 }], 'Common');
      const armor = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10,
        [{ stat: 'Strength', amount: 5 }], [{ stat: 'Strength', amount: 8 }], 'Common');

      inventorySet.addItem(weapon);
      inventorySet.addItem(armor);

      expect(inventorySet.strength).toBe(15);
    });

    it('should sum stamina from all items', () => {
      const armor1 = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10,
        [{ stat: 'Stamina', amount: 20 }], [{ stat: 'Stamina', amount: 30 }], 'Common');
      const armor2 = new Armor('Helm', 'Head', 'img', 30, 50, 'Plate', 10,
        [{ stat: 'Stamina', amount: 10 }], [{ stat: 'Stamina', amount: 15 }], 'Common');

      inventorySet.addItem(armor1);
      inventorySet.addItem(armor2);

      expect(inventorySet.stamina).toBe(30);
    });

    it('should sum agility from all items', () => {
      const armor = new Armor('Leather', 'Legs', 'img', 20, 30, 'Leather', 8,
        [{ stat: 'Agility', amount: 12 }], [{ stat: 'Agility', amount: 18 }], 'Common');

      inventorySet.addItem(armor);

      expect(inventorySet.agility).toBe(12);
    });

    it('should sum intellect from all items', () => {
      const weapon = new Weapon('Staff', 'Main Hand', 'img', 5, 15, 2.0, 8, 20, 1.8, 'Mace', 5,
        [{ stat: 'Intellect', amount: 15 }], [{ stat: 'Intellect', amount: 20 }], 'Common');

      inventorySet.addItem(weapon);

      expect(inventorySet.intellect).toBe(15);
    });

    it('should sum spirit from all items', () => {
      const armor1 = new Armor('Cloth', 'Chest', 'img', 15, 25, 'Cloth', 5,
        [{ stat: 'Spirit', amount: 8 }], [{ stat: 'Spirit', amount: 12 }], 'Common');
      const armor2 = new Armor('Cloth', 'Head', 'img', 10, 18, 'Cloth', 5,
        [{ stat: 'Spirit', amount: 5 }], [{ stat: 'Spirit', amount: 8 }], 'Common');

      inventorySet.addItem(armor1);
      inventorySet.addItem(armor2);

      expect(inventorySet.spirit).toBe(13);
    });

    it('should handle items with multiple stats', () => {
      const armor = new Armor('Multi', 'Chest', 'img', 50, 75, 'Plate', 10,
        [
          { stat: 'Strength', amount: 10 },
          { stat: 'Stamina', amount: 20 },
          { stat: 'Agility', amount: 5 }
        ],
        [
          { stat: 'Strength', amount: 15 },
          { stat: 'Stamina', amount: 30 },
          { stat: 'Agility', amount: 8 }
        ],
        'Epic');

      inventorySet.addItem(armor);

      expect(inventorySet.strength).toBe(10);
      expect(inventorySet.stamina).toBe(20);
      expect(inventorySet.agility).toBe(5);
    });

    it('should handle reinforced items', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5,
        [{ stat: 'Strength', amount: 10 }], [{ stat: 'Strength', amount: 15 }], 'Common', 5);

      inventorySet.addItem(weapon);

      // 10 * 1.5 = 15
      expect(inventorySet.strength).toBe(15);
    });
  });

  describe('totalArmor', () => {
    it('should return 0 when empty', () => {
      expect(inventorySet.totalArmor).toBe(0);
    });

    it('should sum armor from Armor items', () => {
      const armor = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10, [], [], 'Common');
      inventorySet.addItem(armor);
      expect(inventorySet.totalArmor).toBe(50);
    });

    it('should sum armor from Shield items', () => {
      const shield = new Shield('Shield', 'Off Hand', 'img', 100, 150, 5, [], [], 'Rare');
      inventorySet.addItem(shield);
      expect(inventorySet.totalArmor).toBe(100);
    });

    it('should sum armor from both Armor and Shield', () => {
      const armor = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10, [], [], 'Common');
      const shield = new Shield('Shield', 'Off Hand', 'img', 100, 150, 5, [], [], 'Rare');

      inventorySet.addItem(armor);
      inventorySet.addItem(shield);

      expect(inventorySet.totalArmor).toBe(150);
    });

    it('should not include weapon stats in armor', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      inventorySet.addItem(weapon);
      expect(inventorySet.totalArmor).toBe(0);
    });

    it('should handle reinforced armor', () => {
      const armor = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10, [], [], 'Common', 1);
      inventorySet.addItem(armor);
      // ceil(50 * 1.1) = ceil(55) = 56
      expect(inventorySet.totalArmor).toBe(56);
    });

    it('should sum all armor pieces', () => {
      const chest = new Armor('Plate', 'Chest', 'img', 50, 75, 'Plate', 10, [], [], 'Common');
      const helm = new Armor('Plate', 'Head', 'img', 30, 50, 'Plate', 10, [], [], 'Common');
      const legs = new Armor('Plate', 'Legs', 'img', 40, 60, 'Plate', 10, [], [], 'Common');
      const shield = new Shield('Shield', 'Off Hand', 'img', 100, 150, 5, [], [], 'Rare');

      inventorySet.addItem(chest);
      inventorySet.addItem(helm);
      inventorySet.addItem(legs);
      inventorySet.addItem(shield);

      expect(inventorySet.totalArmor).toBe(220);
    });
  });

  describe('attacks', () => {
    it('should return empty array when no weapons', () => {
      expect(inventorySet.attacks).toEqual([]);
    });

    it('should return attack data for main hand weapon', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      inventorySet.addItem(weapon);

      const attacks = inventorySet.attacks;
      expect(attacks.length).toBe(1);
      expect(attacks[0].minDmg).toBe(10);
      expect(attacks[0].maxDmg).toBe(20);
      expect(attacks[0].attSpd).toBe(1.5);
    });

    it('should return attack data for off hand weapon', () => {
      const dagger = new Weapon('Dagger', 'Off Hand', 'img', 5, 10, 1.2, 8, 12, 1.0, 'Offhand Dagger', 5, [], [], 'Common');
      inventorySet.addItem(dagger);

      const attacks = inventorySet.attacks;
      expect(attacks.length).toBe(1);
      expect(attacks[0].minDmg).toBe(5);
      expect(attacks[0].maxDmg).toBe(10);
      expect(attacks[0].attSpd).toBe(1.2);
    });

    it('should return attacks for dual wield', () => {
      const mainHand = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      const offHand = new Weapon('Dagger', 'Off Hand', 'img', 5, 10, 1.2, 8, 12, 1.0, 'Offhand Dagger', 5, [], [], 'Common');

      inventorySet.addItem(mainHand);
      inventorySet.addItem(offHand);

      const attacks = inventorySet.attacks;
      expect(attacks.length).toBe(2);
    });

    it('should not include shield as weapon', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      const shield = new Shield('Shield', 'Off Hand', 'img', 100, 150, 5, [], [], 'Rare');

      inventorySet.addItem(weapon);
      inventorySet.addItem(shield);

      const attacks = inventorySet.attacks;
      expect(attacks.length).toBe(1);
    });

    it('should include reinforcement bonuses in attack values', () => {
      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common', 1);
      inventorySet.addItem(weapon);

      const attacks = inventorySet.attacks;
      expect(attacks[0].minDmg).toBe(11); // 10 * 1.1
      expect(attacks[0].maxDmg).toBe(22); // 20 * 1.1
      expect(attacks[0].attSpd).toBeCloseTo(1.36, 1); // 1.5 / 1.1
    });
  });

  describe('Edge cases', () => {
    it('should handle empty inventory for all stats', () => {
      expect(inventorySet.strength).toBe(0);
      expect(inventorySet.stamina).toBe(0);
      expect(inventorySet.agility).toBe(0);
      expect(inventorySet.intellect).toBe(0);
      expect(inventorySet.spirit).toBe(0);
      expect(inventorySet.totalArmor).toBe(0);
      expect(inventorySet.attacks).toEqual([]);
    });

    it('should handle full inventory set', () => {
      const slots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet'];
      slots.forEach(slot => {
        const armor = new Armor(`${slot} Armor`, slot, 'img', 20, 30, 'Plate', 5,
          [{ stat: 'Stamina', amount: 5 }], [{ stat: 'Stamina', amount: 8 }], 'Common');
        inventorySet.addItem(armor);
      });

      const weapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');
      inventorySet.addItem(weapon);

      expect(inventorySet.slots.size).toBe(11);
      expect(inventorySet.stamina).toBe(50); // 10 * 5
      expect(inventorySet.totalArmor).toBe(200); // 10 * 20
    });

    it('should update correctly when swapping items multiple times', () => {
      const weapon1 = new Weapon('Sword1', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5,
        [{ stat: 'Strength', amount: 10 }], [{ stat: 'Strength', amount: 15 }], 'Common');
      const weapon2 = new Weapon('Sword2', 'Main Hand', 'img', 15, 25, 1.3, 20, 30, 1.1, 'Sword', 7,
        [{ stat: 'Strength', amount: 20 }], [{ stat: 'Strength', amount: 25 }], 'Rare');
      const weapon3 = new Weapon('Sword3', 'Main Hand', 'img', 20, 30, 1.2, 25, 35, 1.0, 'Sword', 9,
        [{ stat: 'Strength', amount: 30 }], [{ stat: 'Strength', amount: 35 }], 'Epic');

      inventorySet.addItem(weapon1);
      expect(inventorySet.strength).toBe(10);
      expect(inventorySet.lastEquipedItem).toBeUndefined();

      inventorySet.addItem(weapon2);
      expect(inventorySet.strength).toBe(20);
      expect(inventorySet.lastEquipedItem).toBe(weapon1);

      inventorySet.addItem(weapon3);
      expect(inventorySet.strength).toBe(30);
      expect(inventorySet.lastEquipedItem).toBe(weapon2);
    });
  });
});

describe('InventorySet per-item upgrades', () => {
  it('a new main-hand weapon keeps its own stars and smithing (none carried over)', () => {
    const mk = (lvl: number) => new Weapon('W', 'Main Hand', 'x.webp', 10, 20, 2, 10, 20, 2, 'Sword', lvl, [], [], 'Mythic');
    const old = mk(83); old.reforgeRank = 2; old.reinforceLevel = 26;
    const set = new InventorySet([old]);
    const fresh = mk(300);
    set.addItem(fresh);
    expect(fresh.reforgeRank).toBe(0);
    expect(fresh.reinforceLevel).toBe(0);
    expect(old.reforgeRank).toBe(2);
    expect(old.reinforceLevel).toBe(26);
  });
});
