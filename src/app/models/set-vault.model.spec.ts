import { fixedClock, FIXED_NOW } from '../testing/fixed-clock';
import {
  createEmptyVault,
  addOrUpgradeSetItem,
  getSetItem,
  getSetItems,
  getStoredSetIds,
  swapSetItem,
  upgradeVaultSetItemLevel,
  serializeVault,
  deserializeVault,
  SetVault,
  SET_ROLL_COST,
  chooseSetRoll
} from './set-vault.model';
import { Item, Weapon } from './item.model';
import { ItemGeneratorService } from '../services/item-generator.service';
import { TestBed } from '@angular/core/testing';

describe('SetVault Model', () => {
  let vault: SetVault;
  let setItem1: Item;
  let setItem2: Item;
  let nonSetItem: Item;
  let itemGenService: ItemGeneratorService;

  beforeEach(() => {
    fixedClock.install();
    TestBed.configureTestingModule({
      providers: [ItemGeneratorService]
    });

    itemGenService = TestBed.inject(ItemGeneratorService);
    vault = createEmptyVault();

    // Create test set items
    setItem1 = itemGenService.generateItem(10, 'Epic', 'Main Hand');
    setItem1.setId = 'flame_set';
    setItem1.setName = 'Flame Set';

    setItem2 = itemGenService.generateItem(20, 'Epic', 'Main Hand');
    setItem2.setId = 'flame_set';
    setItem2.setName = 'Flame Set';

    nonSetItem = itemGenService.generateItem(15, 'Rare', 'Main Hand');
  });

  afterEach(() => fixedClock.uninstall());

  describe('set roll cost and pity pick', () => {
    const slots = ['a', 'b', 'c'];
    const sets = [
      { id: 's1', slots }, { id: 's2', slots }, { id: 's3', slots }
    ];
    const own = (v: SetVault, setId: string, slot: string) => {
      v.sets[setId] = v.sets[setId] ?? {};
      v.sets[setId][slot] = { setId, slot, level: 1 } as any;
    };

    it('costs 8', () => expect(SET_ROLL_COST).toBe(8));

    it('with nothing owned, any missing piece can roll', () => {
      const v = createEmptyVault();
      const first = chooseSetRoll(v, undefined, sets, () => 0)!;
      const last = chooseSetRoll(v, undefined, sets, () => 0.999)!;
      expect(first).toEqual({ kind: 'new', setId: 's1', slot: 'a' });
      expect(last).toEqual({ kind: 'new', setId: 's3', slot: 'c' });
    });

    it('picks from the set with the most pieces owned', () => {
      const v = createEmptyVault();
      own(v, 's1', 'a');
      own(v, 's2', 'a'); own(v, 's2', 'b');
      for (const r of [0, 0.5, 0.999]) {
        const roll = chooseSetRoll(v, undefined, sets, () => r)!;
        expect(roll.setId).toBe('s2');
        expect(roll.slot).toBe('c');
      }
    });

    it('breaks a tie randomly among the tied sets only', () => {
      const v = createEmptyVault();
      own(v, 's1', 'a'); own(v, 's3', 'a');
      expect(chooseSetRoll(v, undefined, sets, () => 0)!.setId).toBe('s1');
      expect(chooseSetRoll(v, undefined, sets, () => 0.999)!.setId).toBe('s3');
    });

    it('Ancient path is unchanged once every piece is owned', () => {
      const v = createEmptyVault();
      for (const s of sets) for (const sl of slots) own(v, s.id, sl);
      expect(chooseSetRoll(v, undefined, sets, () => 0)!.kind).toBe('ancient');
      expect(chooseSetRoll(v, undefined, sets, () => 0, false)).toBeNull();
    });
  });

  describe('createEmptyVault', () => {
    it('should create an empty vault', () => {
      expect(vault.sets).toEqual({});
      expect(vault.lastModified).toBeGreaterThan(0);
    });
  });

  describe('addOrUpgradeSetItem', () => {
    it('should add a new set item', () => {
      const result = addOrUpgradeSetItem(vault, setItem1);

      expect(result).toBe(true);
      expect(vault.sets['flame_set']).toBeDefined();
      expect(vault.sets['flame_set']['Main Hand']).toBeDefined();
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(10);
    });

    it('should upgrade existing set item if higher level', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const result = addOrUpgradeSetItem(vault, setItem2);

      expect(result).toBe(true);
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(20);
    });

    it('should not downgrade existing set item if lower level', () => {
      addOrUpgradeSetItem(vault, setItem2);
      const result = addOrUpgradeSetItem(vault, setItem1);

      expect(result).toBe(false);
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(20);
    });

    it('should not add non-set items', () => {
      const result = addOrUpgradeSetItem(vault, nonSetItem);

      expect(result).toBe(false);
      expect(Object.keys(vault.sets).length).toBe(0);
    });

    it('should update lastModified when item added', () => {
      const beforeTime = FIXED_NOW.getTime() + 5000;
      fixedClock.at(beforeTime);
      addOrUpgradeSetItem(vault, setItem1);

      expect(vault.lastModified).toBe(beforeTime);
    });

    it('should handle multiple set items in same set', () => {
      const helmet = itemGenService.generateItem(10, 'Epic', 'Head');
      helmet.setId = 'flame_set';
      helmet.setName = 'Flame Set';

      addOrUpgradeSetItem(vault, setItem1);
      addOrUpgradeSetItem(vault, helmet);

      expect(vault.sets['flame_set']['Main Hand']).toBeDefined();
      expect(vault.sets['flame_set']['Head']).toBeDefined();
    });

    it('should handle multiple different sets', () => {
      const iceItem = itemGenService.generateItem(10, 'Epic', 'Main Hand');
      iceItem.setId = 'ice_set';
      iceItem.setName = 'Ice Set';

      addOrUpgradeSetItem(vault, setItem1);
      addOrUpgradeSetItem(vault, iceItem);

      expect(vault.sets['flame_set']).toBeDefined();
      expect(vault.sets['ice_set']).toBeDefined();
    });
  });

  describe('getSetItem', () => {
    beforeEach(() => {
      addOrUpgradeSetItem(vault, setItem1);
    });

    it('should retrieve stored set item', () => {
      const item = getSetItem(vault, 'flame_set', 'Main Hand');

      expect(item).toBeDefined();
      expect(item!.level).toBe(10);
    });

    it('should return null for non-existent set', () => {
      const item = getSetItem(vault, 'nonexistent_set', 'Main Hand');

      expect(item).toBeNull();
    });

    it('should return null for non-existent slot', () => {
      const item = getSetItem(vault, 'flame_set', 'Head');

      expect(item).toBeNull();
    });
  });

  describe('getSetItems', () => {
    it('should return all items for a set', () => {
      const helmet = itemGenService.generateItem(10, 'Epic', 'Head');
      helmet.setId = 'flame_set';
      helmet.setName = 'Flame Set';

      addOrUpgradeSetItem(vault, setItem1);
      addOrUpgradeSetItem(vault, helmet);

      const items = getSetItems(vault, 'flame_set');

      expect(items.size).toBe(2);
      expect(items.get('Main Hand')).toBeDefined();
      expect(items.get('Head')).toBeDefined();
    });

    it('should return empty map for non-existent set', () => {
      const items = getSetItems(vault, 'nonexistent_set');

      expect(items.size).toBe(0);
    });
  });

  describe('getStoredSetIds', () => {
    it('should return empty array for empty vault', () => {
      const setIds = getStoredSetIds(vault);

      expect(setIds).toEqual([]);
    });

    it('should return all stored set IDs', () => {
      const iceItem = itemGenService.generateItem(10, 'Epic', 'Main Hand');
      iceItem.setId = 'ice_set';

      addOrUpgradeSetItem(vault, setItem1);
      addOrUpgradeSetItem(vault, iceItem);

      const setIds = getStoredSetIds(vault);

      expect(setIds.length).toBe(2);
      expect(setIds).toContain('flame_set');
      expect(setIds).toContain('ice_set');
    });
  });

  describe('swapSetItem', () => {
    beforeEach(() => {
      addOrUpgradeSetItem(vault, setItem1);
    });

    it('should swap vaulted item with equipped item', () => {
      const equippedItem = itemGenService.generateItem(15, 'Rare', 'Main Hand');
      equippedItem.setId = 'flame_set';

      const swapped = swapSetItem(vault, 'flame_set', 'Main Hand', equippedItem);

      expect(swapped).toBeDefined();
      expect(swapped!.level).toBe(10); // Got the vaulted item
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(15); // Equipped item now in vault
    });

    it('should return null if no vaulted item to swap', () => {
      const swapped = swapSetItem(vault, 'flame_set', 'Head', nonSetItem);

      expect(swapped).toBeNull();
    });

    it('should handle swapping with null equipped item', () => {
      const swapped = swapSetItem(vault, 'flame_set', 'Main Hand', null);

      expect(swapped).toBeDefined();
      expect(swapped!.level).toBe(10);
      // Vault should still have the item since we passed null
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(10);
    });

    it('should not add non-set equipped item to vault', () => {
      const swapped = swapSetItem(vault, 'flame_set', 'Main Hand', nonSetItem);

      expect(swapped).toBeDefined();
      expect(swapped!.level).toBe(10);
      // Non-set item should not be in vault
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(10);
    });
  });

  describe('upgradeVaultSetItemLevel', () => {
    beforeEach(() => {
      addOrUpgradeSetItem(vault, setItem1);
    });

    it('should upgrade set item level if new level is higher', () => {
      const result = upgradeVaultSetItemLevel(vault, 'flame_set', 'Main Hand', 25);

      expect(result).toBe(true);
      const item = getSetItem(vault, 'flame_set', 'Main Hand');
      expect(item!.level).toBe(25);
    });

    it('should not downgrade if new level is lower', () => {
      const result = upgradeVaultSetItemLevel(vault, 'flame_set', 'Main Hand', 5);

      expect(result).toBe(false);
      const item = getSetItem(vault, 'flame_set', 'Main Hand');
      expect(item!.level).toBe(10);
    });

    it('should return false for non-existent set item', () => {
      const result = upgradeVaultSetItemLevel(vault, 'flame_set', 'Head', 25);

      expect(result).toBe(false);
    });

    it('should update lastModified when upgraded', () => {
      const beforeTime = FIXED_NOW.getTime() + 5000;
      fixedClock.at(beforeTime);
      upgradeVaultSetItemLevel(vault, 'flame_set', 'Main Hand', 25);

      expect(vault.lastModified).toBe(beforeTime);
    });
  });

  describe('serializeVault', () => {
    it('should serialize empty vault', () => {
      const serialized = serializeVault(vault);

      expect(serialized.sets).toEqual({});
      expect(serialized.lastModified).toBeDefined();
    });

    it('should serialize vault with items', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const serialized = serializeVault(vault);

      expect(serialized.sets['flame_set']).toBeDefined();
      expect(serialized.sets['flame_set']['Main Hand']).toBeDefined();
      expect(serialized.lastModified).toBeDefined();
    });
  });

  describe('deserializeVault', () => {
    it('should deserialize empty vault', () => {
      const serialized = serializeVault(vault);
      const deserialized = deserializeVault(serialized);

      expect(deserialized.sets).toEqual({});
      expect(deserialized.lastModified).toBeDefined();
    });

    it('should deserialize vault with items', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const serialized = serializeVault(vault);
      const deserialized = deserializeVault(serialized);

      expect(deserialized.sets['flame_set']).toBeDefined();
      expect(deserialized.sets['flame_set']['Main Hand']).toBeDefined();
      expect(deserialized.sets['flame_set']['Main Hand']!.level).toBe(10);
    });

    it('should handle invalid data gracefully', () => {
      const deserialized = deserializeVault(null);

      expect(deserialized.sets).toEqual({});
    });

    it('should handle missing sets property', () => {
      const deserialized = deserializeVault({ lastModified: 123 });

      expect(deserialized.sets).toEqual({});
    });

    it('should restore item prototype chain', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const serialized = serializeVault(vault);
      const deserialized = deserializeVault(serialized);

      const item = deserialized.sets['flame_set']['Main Hand'];
      expect(item).toBeDefined();
      // Check that item methods exist (from prototype)
      expect(typeof (item as any).getStatValue).toBe('function');
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid succession of upgrades', () => {
      for (let i = 10; i <= 50; i += 5) {
        const item = itemGenService.generateItem(i, 'Epic', 'Main Hand');
        item.setId = 'flame_set';
        addOrUpgradeSetItem(vault, item);
      }

      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(50);
    });

    it('should maintain separate storage for different slots', () => {
      const weapon = itemGenService.generateItem(10, 'Epic', 'Main Hand');
      weapon.setId = 'flame_set';

      const offhand = itemGenService.generateItem(15, 'Epic', 'Off Hand');
      offhand.setId = 'flame_set';

      addOrUpgradeSetItem(vault, weapon);
      addOrUpgradeSetItem(vault, offhand);

      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(10);
      expect(vault.sets['flame_set']['Off Hand']!.level).toBe(15);
    });

    it('should not share references between stored items', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const retrieved = getSetItem(vault, 'flame_set', 'Main Hand');

      // Modify retrieved item
      retrieved!.level = 999;

      // Vault should still have original level (via getter which returns a copy)
      const vaultItem = getSetItem(vault, 'flame_set', 'Main Hand');
      expect(vaultItem!.level).toBe(10);
    });
  });

  describe('vault persistence and swapping', () => {
    it('restores Weapon subclass instances after serialize/deserialize', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const restored = deserializeVault(JSON.parse(JSON.stringify(serializeVault(vault))));
      const item = restored.sets['flame_set']['Main Hand']!;
      expect(item instanceof Weapon).toBeTrue();
      expect(item.level).toBe(10);
    });

    it('still reads a legacy raw-item vault', () => {
      addOrUpgradeSetItem(vault, setItem1);
      const legacy = JSON.parse(JSON.stringify({ sets: vault.sets, lastModified: 1 }));
      const restored = deserializeVault(legacy);
      expect(restored.sets['flame_set']['Main Hand'] instanceof Weapon).toBeTrue();
    });

    it('swapSetItem keeps the reinforcement of both pieces', () => {
      setItem1.reinforceLevel = 4;
      addOrUpgradeSetItem(vault, setItem1);
      setItem2.reinforceLevel = 2;
      const equipped = swapSetItem(vault, 'flame_set', 'Main Hand', setItem2)!;
      expect(equipped.reinforceLevel).toBe(4);
      expect(vault.sets['flame_set']['Main Hand']!.reinforceLevel).toBe(2);
      expect(vault.sets['flame_set']['Main Hand']!.level).toBe(20);
    });
  });
});
