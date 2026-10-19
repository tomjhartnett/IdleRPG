import { LootRouterService } from './loot-router.service';
import { ItemFilterService } from './item-filter.service';
import { Armor, Item, Weapon } from '../models/item.model';
import { ITEM_SETS } from '../models/item-set.model';
import { createEmptyVault } from '../models/set-vault.model';

type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic";

function armor(slot: string, level: number, weight: number, rarity: Rarity = 'Rare', setId?: string): Item {
  const a = new Armor('A ' + slot, slot, 'img', 10, 10, 'Plate', level, [], [], rarity);
  (a as any).testWeight = weight;
  if (setId) { a.setId = setId; a.setName = 'Set'; }
  return a;
}

function weapon(dps: number, rarity: Rarity = 'Rare', level = 10): Weapon {
  // attack speed 1, so DPS equals min + max
  return new Weapon('W', 'Main Hand', 'img', dps / 2, dps / 2, 1, dps / 2, dps / 2, 1, 'Sword', level, [], [], rarity);
}

describe('LootRouterService', () => {
  let router: LootRouterService;
  let filter: ItemFilterService;
  let slots: Map<string, Item>;
  let pms: any;
  let generator: any;
  let tutorial: any;
  let events: any[];

  beforeEach(() => {
    filter = new ItemFilterService();
    filter.setFiltering(true);
    filter.setAutoEquip(true);
    filter.setAutoUpgradeSetItems(false);
    spyOn(filter, 'scoreItem').and.callFake((i: Item) => (i.lastUpdatedWeight = (i as any).testWeight ?? 0));

    slots = new Map();
    pms = {
      player: {
        level: 50,
        inventorySet: {
          slots,
          addItem: (i: Item) => slots.set(i.slot, i),
          updateObservable: { next: jasmine.createSpy('next') }
        }
      },
      setVault: createEmptyVault(),
      updateAllBonuses: jasmine.createSpy('updateAllBonuses')
    };
    generator = {
      generateSetItem: jasmine.createSpy('generateSetItem').and.callFake(
        (level: number, setId: string, setName: string, slot: string) => armor(slot, level, 0, 'Mythic', setId)),
      generateItem: jasmine.createSpy('generateItem'),
      getMinDropRarity: () => 'Common'
    };
    tutorial = { checkAndTriggerTutorial: jasmine.createSpy('tutorial') };
    events = [];
    const gameEvents: any = { emit: (e: any) => events.push(e) };
    router = new LootRouterService(generator, pms, filter, tutorial, gameEvents);
  });

  const outcome = () => events[events.length - 1].outcome;

  it('leaves everything pending when the filter is off', () => {
    filter.setFiltering(false);
    expect(router.routeLoot(armor('Chest', 10, 99))).toBeTrue();
    expect(outcome()).toBe('pending');
    expect(slots.size).toBe(0);
  });

  it('vaults a set drop and refreshes bonuses', () => {
    expect(router.routeLoot(armor('Head', 10, 0, 'Mythic', 'berserker_rage'))).toBeFalse();
    expect(outcome()).toBe('vaulted');
    expect(pms.setVault.sets['berserker_rage']['Head']).toBeTruthy();
    expect(pms.updateAllBonuses).toHaveBeenCalled();
    expect(slots.size).toBe(0);
  });

  describe('set upgrades', () => {
    it('absorbs a higher-level drop into the vault piece and the equipped piece', () => {
      filter.setAutoUpgradeSetItems(true);
      const vaulted = armor('Head', 10, 0, 'Mythic', 'berserker_rage');
      vaulted.name = 'Kept Name';
      pms.setVault.sets['berserker_rage'] = { Head: vaulted };
      slots.set('Head', armor('Head', 10, 0, 'Mythic', 'berserker_rage'));

      expect(router.routeLoot(armor('Head', 30, 0))).toBeFalse();
      expect(outcome()).toBe('absorbed');
      expect(pms.setVault.sets['berserker_rage']['Head']!.level).toBe(30);
      expect(pms.setVault.sets['berserker_rage']['Head']!.name).toBe('Kept Name');
      expect(slots.get('Head')!.level).toBe(30);
      expect(pms.player.inventorySet.updateObservable.next).toHaveBeenCalledWith(true);
    });

    it('does not absorb a drop that is not higher level than the vault piece', () => {
      pms.setVault.sets['berserker_rage'] = { Head: armor('Head', 30, 0, 'Mythic', 'berserker_rage') };
      expect(router.absorbIntoVault(armor('Head', 30, 0))).toBeFalse();
      expect(generator.generateSetItem).not.toHaveBeenCalled();
    });

    it('upgrades an equipped set piece when the vault has none to absorb', () => {
      filter.setAutoUpgradeSetItems(true);
      const target = armor('Head', 10, 0, 'Rare', 'berserker_rage');
      slots.set('Head', target);
      const upgrade = spyOn(filter, 'upgradeSetItem');
      const reward = armor('Head', 20, 0, 'Rare');
      expect(router.routeLoot(reward)).toBeFalse();
      expect(upgrade).toHaveBeenCalledWith(target, reward);
      expect(outcome()).toBe('absorbed');
    });
  });

  it('waits for a decision when auto-equip is off', () => {
    filter.setAutoEquip(false);
    expect(router.routeLoot(armor('Chest', 10, 99))).toBeTrue();
    expect(outcome()).toBe('pending');
    expect(slots.size).toBe(0);
  });

  it('never replaces an equipped set piece with an ordinary drop', () => {
    const worn = armor('Chest', 10, 1, 'Mythic', 'berserker_rage');
    slots.set('Chest', worn);
    const onEquip = jasmine.createSpy('onEquip');
    expect(router.routeLoot(armor('Chest', 10, 1000), onEquip)).toBeFalse();
    expect(outcome()).toBe('discarded');
    expect(slots.get('Chest')).toBe(worn);
    expect(onEquip).not.toHaveBeenCalled();
  });

  describe('main hand', () => {
    beforeEach(() => slots.set('Main Hand', weapon(10)));

    it('equips above 1.5x DPS at equal rarity, and runs onEquip', () => {
      const onEquip = jasmine.createSpy('onEquip');
      const better = weapon(16);
      expect(router.routeLoot(better, onEquip)).toBeFalse();
      expect(outcome()).toBe('equipped');
      expect(events[0].upgradeDelta).toBeCloseTo(6, 5);
      expect(onEquip).toHaveBeenCalledWith(better);
      expect(slots.get('Main Hand')).toBe(better);
    });

    it('uses a 1x ratio when the drop is a lower rarity', () => {
      const lower = weapon(12, 'Common');
      expect(router.routeLoot(lower)).toBeFalse();
      expect(outcome()).toBe('equipped');
      expect(slots.get('Main Hand')).toBe(lower);
    });

    it('leaves a sub-threshold upgrade pending', () => {
      const old = slots.get('Main Hand');
      const onEquip = jasmine.createSpy('onEquip');
      expect(router.routeLoot(weapon(12), onEquip)).toBeTrue();
      expect(outcome()).toBe('pending');
      expect(slots.get('Main Hand')).toBe(old);
      expect(onEquip).not.toHaveBeenCalled();
    });

    it('discards a weaker weapon', () => {
      expect(router.routeLoot(weapon(8))).toBeFalse();
      expect(outcome()).toBe('discarded');
      expect(events[0].upgradeDelta).toBeCloseTo(-2, 5);
    });
  });

  describe('weight compare', () => {
    it('equips into an empty slot', () => {
      const onEquip = jasmine.createSpy('onEquip');
      expect(router.routeLoot(armor('Legs', 10, 1), onEquip)).toBeFalse();
      expect(outcome()).toBe('equipped');
      expect(onEquip).toHaveBeenCalledTimes(1);
      expect(pms.updateAllBonuses).toHaveBeenCalled();
    });

    it('equips a heavier drop, carrying smithing, with the delta', () => {
      const old = armor('Legs', 10, 5);
      old.reinforceLevel = 3;
      slots.set('Legs', old);
      const reward = armor('Legs', 10, 9);
      const onEquip = jasmine.createSpy('onEquip');
      router.routeLoot(reward, onEquip);
      expect(outcome()).toBe('equipped');
      expect(events[0].upgradeDelta).toBe(4);
      expect(onEquip).toHaveBeenCalledWith(reward);
      expect(slots.get('Legs')).toBe(reward);
      expect(reward.reinforceLevel).toBe(3);
    });

    it('equips on a tie', () => {
      slots.set('Legs', armor('Legs', 10, 5));
      const reward = armor('Legs', 10, 5);
      router.routeLoot(reward);
      expect(slots.get('Legs')).toBe(reward);
    });

    it('discards a lighter drop without running onEquip', () => {
      const old = armor('Legs', 10, 5);
      slots.set('Legs', old);
      const onEquip = jasmine.createSpy('onEquip');
      expect(router.routeLoot(armor('Legs', 10, 2), onEquip)).toBeFalse();
      expect(outcome()).toBe('discarded');
      expect(events[0].upgradeDelta).toBe(-3);
      expect(slots.get('Legs')).toBe(old);
      expect(onEquip).not.toHaveBeenCalled();
    });
  });

  describe('rollSetDrop', () => {
    it('returns nothing when no set is due', () => {
      expect(router.rollSetDrop(1)).toBeUndefined();
      expect(generator.generateSetItem).not.toHaveBeenCalled();
    });

    it('rolls a random set piece ten levels up once every set is complete', () => {
      for (const set of ITEM_SETS) {
        pms.setVault.sets[set.id] = {};
        for (const s of set.slots) pms.setVault.sets[set.id][s] = armor(s, 1, 0, 'Mythic', set.id);
      }
      spyOn(Math, 'random').and.returnValue(0);
      const item = router.rollSetDrop(100);
      const first = ITEM_SETS[0];
      expect(item).toBeDefined();
      expect(generator.generateSetItem).toHaveBeenCalledWith(110, first.id, first.name, first.slots[0], first.tier);
      expect(tutorial.checkAndTriggerTutorial).not.toHaveBeenCalled();
    });
  });
});
