import { TestBed } from '@angular/core/testing';
import { FeatureUnlockService } from './feature-unlock.service';
import { Armor } from '../models/item.model';
import { ITEM_SETS, getActiveSetBonuses, setMasteryLevels } from '../models/item-set.model';
import { createEmptyVault, serializeVault, deserializeVault, chooseSetRoll, makePieceAncient, addOrUpgradeSetItem } from '../models/set-vault.model';
import { serializeItem, deserializeItem } from '../utils/item-serialization';
import { SetMasteryService, addMasteryXp, masteryXpForLevel, masteryBonusFraction, fullSetWorn } from './set-mastery.service';
import { GameEventsService } from './game-events.service';

const set = ITEM_SETS[0];
const piece = (slot: string, setId = set.id) => {
  const a = new Armor('P', slot, 'img', 10, 20, 'Plate', 10, [{ stat: 'Strength', amount: 100 }], [{ stat: 'Strength', amount: 100 }], 'Epic');
  a.setId = setId;
  return a;
};
const fullMap = (setId = set.id) => new Map(ITEM_SETS.find(s => s.id === setId)!.slots.map(sl => [sl, piece(sl, setId)] as [string, Armor]));

describe('set mastery optional feature gate', () => {
  const pm: any = { setVault: createEmptyVault(), player: { inventorySet: { slots: new Map() } }, updateAllBonuses: () => {}, setMasteryUnlocked: false };

  it('outside Angular DI the unlock level falls back to 0', () => {
    expect(new SetMasteryService(pm, new GameEventsService()).unlockLevel).toBe(0);
  });

  it('a real error from FeatureUnlockService is not swallowed', () => {
    TestBed.configureTestingModule({ providers: [{ provide: FeatureUnlockService, useFactory: () => { throw new Error('boom'); } }] });
    expect(() => TestBed.runInInjectionContext(() => new SetMasteryService(pm, new GameEventsService()))).toThrowError(/boom/);
  });
});

describe('set mastery', () => {
  afterEach(() => setMasteryLevels({}));

  it('xp curve grows exponentially and overflow carries across levels', () => {
    expect(masteryXpForLevel(0)).toBe(100);
    expect(masteryXpForLevel(1)).toBe(120);
    expect(masteryXpForLevel(2)).toBe(144);
    const m = { level: 0, xp: 0 };
    expect(addMasteryXp(m, 100 + 120 + 144 + 10)).toBe(3);
    expect(m).toEqual({ level: 3, xp: 10 });
  });

  it('bonus is +2% per level', () => {
    expect(masteryBonusFraction(5)).toBeCloseTo(0.1);
    const eq = fullMap();
    const base = getActiveSetBonuses(eq as any, ITEM_SETS).flatMap(b => b.bonus.modifiers.map(m => m.value));
    setMasteryLevels({ [set.id]: 10 });
    const scaled = getActiveSetBonuses(eq as any, ITEM_SETS).flatMap(b => b.bonus.modifiers.map(m => m.value));
    scaled.forEach((v, i) => expect(v).toBeCloseTo(base[i] * 1.2));
  });

  it('locked: no mastery kills accrue, earned levels are kept; unlocked: accrues', () => {
    const events = new GameEventsService();
    const slots = fullMap();
    const pm: any = { setVault: createEmptyVault(), player: { inventorySet: { slots } }, updateAllBonuses: jasmine.createSpy('u'), setMasteryUnlocked: false };
    pm.setVault.mastery = { [set.id]: { level: 3, xp: 5 } };
    const svc = new SetMasteryService(pm, events);
    for (let i = 0; i < 500; i++) svc.onKill();
    expect(svc.get(set.id)).toEqual(jasmine.objectContaining({ level: 3, xp: 5 }));
    pm.setMasteryUnlocked = true;
    svc.onKill();
    expect(svc.get(set.id).xp).toBe(6);
  });

  it('locked: the roll never gives Ancient when every piece is owned', () => {
    const vault = createEmptyVault();
    const sets = [{ id: set.id, slots: set.slots }];
    set.slots.forEach(sl => addOrUpgradeSetItem(vault, piece(sl)));
    expect(chooseSetRoll(vault, new Map(), sets, () => 0)?.kind).toBe('ancient');
    expect(chooseSetRoll(vault, new Map(), sets, () => 0, false)).toBeNull();
  });

  it('accrues only with the full 6-piece worn', () => {
    const events = new GameEventsService();
    const slots = fullMap();
    const pm: any = { setVault: createEmptyVault(), player: { inventorySet: { slots } }, updateAllBonuses: jasmine.createSpy('u'), setMasteryUnlocked: true };
    const svc = new SetMasteryService(pm, events);
    expect(fullSetWorn(slots as any)).toBe(set.id);
    for (let i = 0; i < 100; i++) svc.onKill();
    expect(svc.get(set.id).level).toBe(1);
    expect(pm.updateAllBonuses).toHaveBeenCalledTimes(1);
    slots.delete(set.slots[0]);
    for (let i = 0; i < 500; i++) svc.onKill();
    expect(svc.get(set.id).level).toBe(1);
    expect(svc.get(set.id).xp).toBe(0);
  });

  it('mastery survives a save round trip and defaults to 0 on old saves', () => {
    const v = createEmptyVault();
    v.mastery = { [set.id]: { level: 4, xp: 33 } };
    const back = deserializeVault(JSON.parse(JSON.stringify(serializeVault(v))));
    expect(back.mastery![set.id]).toEqual({ level: 4, xp: 33 });
    const old = deserializeVault({ sets: {}, lastModified: 1 });
    expect(old.mastery).toEqual({});
  });

  it('ancient: +25% stats, keeps smithing, round-trips', () => {
    const p = piece('Chest');
    p.reinforceLevel = 3;
    const before = p.strength;
    p.ancient = true;
    expect(p.strength).toBe(Math.round(before * 1.25));
    const back = deserializeItem(JSON.parse(JSON.stringify(serializeItem(p))));
    expect(back.ancient).toBeTrue();
    expect(back.reinforceLevel).toBe(3);
    const plain = deserializeItem(JSON.parse(JSON.stringify(serializeItem(piece('Chest')))));
    expect(plain.ancient).toBeFalse();
  });

  it('roll: unowned pieces first; ancient only when everything is owned', () => {
    const vault = createEmptyVault();
    const sets = ITEM_SETS.map(s => ({ id: s.id, slots: s.slots }));
    // complete one set, leave the rest unowned
    set.slots.forEach(sl => addOrUpgradeSetItem(vault, piece(sl)));
    const r1 = chooseSetRoll(vault, new Map(), sets, () => 0);
    expect(r1!.kind).toBe('new');
    // own everything
    ITEM_SETS.forEach(s => s.slots.forEach(sl => addOrUpgradeSetItem(vault, piece(sl, s.id))));
    const r2 = chooseSetRoll(vault, new Map(), sets, () => 0.5)!;
    expect(r2.kind).toBe('ancient');
    makePieceAncient(vault, new Map(), r2.setId, r2.slot);
    expect(vault.sets[r2.setId][r2.slot]!.ancient).toBeTrue();
    // prefers non-ancient pieces
    const r3 = chooseSetRoll(vault, new Map(), sets, () => 0)!;
    expect(vault.sets[r3.setId][r3.slot]!.ancient).toBeFalsy();
  });
});
