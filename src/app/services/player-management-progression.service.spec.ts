import { TestBed } from '@angular/core/testing';
import { swapSetItem, serializeVault, deserializeVault } from '../models/set-vault.model';
import { PlayerManagementService, MAX_RESEARCH_LEVEL } from './player-management.service';
import { ItemGeneratorService } from './item-generator.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { FeatureUnlockService } from './feature-unlock.service';
import { InventorySet } from '../models/inventory-set.model';
import { ITEM_SETS } from '../models/item-set.model';

describe('PlayerManagementService - progression (D6, D8-D12)', () => {
  let service: PlayerManagementService;
  let relics: RelicManagerService;
  let prestige: PrestigeService;
  let gen: ItemGeneratorService;
  let unlocks: FeatureUnlockService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PlayerManagementService);
    relics = TestBed.inject(RelicManagerService);
    prestige = TestBed.inject(PrestigeService);
    gen = TestBed.inject(ItemGeneratorService);
    unlocks = TestBed.inject(FeatureUnlockService);
  });

  afterEach(() => unlocks.ngOnDestroy());

  function pickPrestige(pathId: string, optionId: string, tier = 0) {
    unlocks.unlockAll(); // Q-16 (b): prestige XP accrues only after the unlock
    prestige.addXp(100000);
    const path = prestige.getPaths().find(p => p.id === pathId)!;
    // Bounded so a regression fails this spec instead of hanging Karma.
    for (let i = 0; i < 50 && path.tierIndex <= tier; i++) prestige.spendXpOnPath(pathId);
    expect(path.tierIndex).withContext(`${pathId} tier`).toBeGreaterThan(tier);
    prestige.chooseOption(pathId, tier, optionId);
  }

  function blocks(): string {
    const p = service.player;
    return JSON.stringify([p.researchBonuses, p.prestigeBonuses, p.relicBonuses, p.bestiaryBonuses, p.setBonuses]);
  }

  describe('D9 bonus recompute', () => {
    it('updateAllBonuses is idempotent', () => {
      service.researchUpgrades['combatMastery'] = 2;
      pickPrestige('blademaster', 'bm12');
      relics.equipRelic('r3');
      service.bestiary['the Brutal'] = 3;
      service.updateAllBonuses();
      const first = blocks();
      service.updateAllBonuses();
      service.updateAllBonuses();
      expect(blocks()).toBe(first);
    });

    it('rebirth keeps research, prestige, relic and bestiary bonuses', () => {
      service.researchUpgrades['combatMastery'] = 2;
      pickPrestige('blademaster', 'bm12');
      relics.equipRelic('r3');
      service.bestiary['the Brutal'] = 3;
      service.upgradeWeapon();
      const p = service.player;
      expect(p.researchBonuses['Strength']?.percent).toBeCloseTo(0.10, 5);
      expect(p.prestigeBonuses['Strength']?.percent).toBeCloseTo(0.05, 5);
      expect(p.relicBonuses['Strength']?.flat).toBeGreaterThan(0);
      expect(p.bestiaryBonuses['Strength']?.flat).toBe(3);
    });

    it('relic bonuses follow the relic level, equip changes and ascension', () => {
      let fired = 0;
      relics.changed$.subscribe(() => fired++);
      relics.equipRelic('r3');
      expect(fired).toBe(1);
      expect(service.player.relicBonuses['Strength']?.flat).toBeCloseTo(0.5, 5);
      relics.addExp(10); // level 1 -> 2
      expect(service.player.relicBonuses['Strength']?.flat).toBeCloseTo(1.0, 5);
      relics.equipRelic('r2');
      expect(service.player.relicBonuses['Strength']).toBeUndefined();
      expect(service.player.relicBonuses['Armor']).toBeDefined();
    });

    it('prestige changes recompute without opening the prestige page', () => {
      expect(service.player.prestigeBonuses['Armor']).toBeUndefined();
      pickPrestige('juggernaut', 'jg12');
      expect(service.player.prestigeBonuses['Armor']?.percent).toBeCloseTo(0.10, 5);
    });
  });

  describe('D6 gold contract', () => {
    it('registerMonsterKill no longer grants gold', () => {
      service.registerMonsterKill('Savage Wolf the Brutal', 5);
      expect(service.gold).toBe(0);
    });

    it('addGold applies research and prestige multipliers', () => {
      service.researchUpgrades['treasureHunter'] = 5; // +50%
      pickPrestige('collector', 'co12'); // +5%
      service.addGold(1000);
      expect(service.gold).toBeGreaterThanOrEqual(1575);
      expect(service.gold).toBeLessThanOrEqual(1576);
    });

    it('stochastic rounding keeps small bonuses (mean preserved)', () => {
      let sum = 0;
      for (let i = 0; i < 4000; i++) sum += PlayerManagementService.stochasticRound(1.25);
      expect(sum / 4000).toBeGreaterThan(1.18);
      expect(sum / 4000).toBeLessThan(1.32);
      expect(PlayerManagementService.stochasticRound(2.5, () => 0.4)).toBe(3);
      expect(PlayerManagementService.stochasticRound(2.5, () => 0.6)).toBe(2);
    });
  });

  describe('D11 research cap', () => {
    it('refuses purchases at the max level', () => {
      service.researchUpgrades['quickLearner'] = MAX_RESEARCH_LEVEL;
      service.researchCredits = 1e9;
      expect(service.purchaseResearchUpgrade('quickLearner')).toBeFalse();
      expect(service.researchUpgrades['quickLearner']).toBe(MAX_RESEARCH_LEVEL);
      expect(service.researchCredits).toBe(1e9);
      service.researchUpgrades['quickLearner'] = MAX_RESEARCH_LEVEL - 1;
      expect(service.purchaseResearchUpgrade('quickLearner')).toBeTrue();
    });
  });

  describe('D8 prestige', () => {
    it('every option has an effect', () => {
      for (const path of prestige.getPaths()) {
        for (const tier of path.tiers) {
          for (const o of tier) {
            expect(Object.keys(o.effect).length).withContext(o.id).toBeGreaterThan(0);
          }
        }
      }
    });

    it('the chosen option decides the bonus, not just the tier', () => {
      pickPrestige('blademaster', 'bm11'); // crit damage, no stat
      expect(prestige.calculatePrestigeBonuses()['Strength']).toBeUndefined();
      expect(prestige.getTotals().critDmg).toBeCloseTo(0.10, 5);
      expect(relics.totalCritDmgBonus).toBeGreaterThanOrEqual(0.10);
    });

    it('collector options produce real effects', () => {
      pickPrestige('collector', 'co13'); // +10% set tokens
      service.awardSetTokens(100);
      expect(service.setTokens).toBe(110);
    });

    it('relic XP and XP options reach their channels', () => {
      pickPrestige('arcanist', 'ar21', 1); // +10% relic xp
      relics.equipRelic('r3');
      relics.addExp(10); // 11 xp against a 10 xp level
      const r3 = relics.getRelicsSync().find(r => r.id === 'r3')!;
      expect(r3.level).toBe(2);
      expect(r3.xp).toBeCloseTo(1, 5);
      expect(service.getResearchExpMultiplier()).toBe(1);
      pickPrestige('collector', 'co22', 1);
      expect(service.getResearchExpMultiplier()).toBeCloseTo(1.1, 5);
    });

    it('respec refunds 75% of the XP spent', () => {
      unlocks.unlockAll(); // Q-16 (b): prestige XP accrues only after the unlock
      prestige.addXp(300);
      prestige.spendXpOnPath('stalker'); // 100
      prestige.spendXpOnPath('stalker'); // 200
      expect(prestige.availableXP).toBe(0);
      prestige.resetPath('stalker');
      expect(prestige.availableXP).toBe(225);
      expect(prestige.getPaths().find(p => p.id === 'stalker')!.tierIndex).toBe(0);
    });
  });

  describe('Per-item upgrades (owner rule, 2026-10-14)', () => {
    it('a replacement keeps its own reinforce level; nothing carries over', () => {
      const a = gen.generateItem(5, 'Rare', 'Head');
      a.reinforceLevel = 7;
      const b = gen.generateItem(6, 'Rare', 'Head');
      b.reinforceLevel = 2;
      const inv = new InventorySet([a]);
      inv.addItem(b);
      expect(b.reinforceLevel).toBe(2);
      expect(a.reinforceLevel).toBe(7);
    });

    it('swapping between two smithed sets keeps each piece\'s own +N, through save and load', () => {
      const setA = gen.generateSetItem(20, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
      setA.reinforceLevel = 5;
      const setB = gen.generateSetItem(20, 'guardian_bulwark', "Guardian's Bulwark", 'Head', 'Mythic');
      setB.reinforceLevel = 2;
      service.setVault.sets['guardian_bulwark'] = { Head: setB };
      service.player.inventorySet.addItem(setA);

      const toB = swapSetItem(service.setVault, 'guardian_bulwark', 'Head', setA)!;
      service.player.inventorySet.addItem(toB);
      expect(service.player.inventorySet.slots.get('Head')!.reinforceLevel).toBe(2);
      expect(service.setVault.sets['berserker_rage']['Head']!.reinforceLevel).toBe(5);

      // Through the save format.
      const vaultCopy = deserializeVault(serializeVault(service.setVault));
      expect(vaultCopy.sets['berserker_rage']['Head']!.reinforceLevel).toBe(5);

      const toA = swapSetItem(service.setVault, 'berserker_rage', 'Head', toB)!;
      service.player.inventorySet.addItem(toA);
      expect(service.player.inventorySet.slots.get('Head')!.reinforceLevel).toBe(5);
      expect(service.setVault.sets['guardian_bulwark']['Head']!.reinforceLevel).toBe(2);
    });
  });

  describe('rebirth vault equip and Phoenix cap', () => {
    it('completes the set with the most pieces first, then fills with the best of the rest', () => {
      const [setA, setB] = ITEM_SETS;
      const mk = (set: any, slot: string, level: number) => {
        const it = gen.generateSetItem(level, set.id, set.name, slot, 'Mythic');
        it.level = level;
        return it;
      };
      service.setVault.sets[setA.id] = { 'Head': mk(setA, 'Head', 10), 'Chest': mk(setA, 'Chest', 10), 'Legs': mk(setA, 'Legs', 10) };
      service.setVault.sets[setB.id] = { 'Head': mk(setB, 'Head', 90), 'Feet': mk(setB, 'Feet', 20) };
      service.upgradeWeapon();
      const slots = service.player.inventorySet.slots;
      expect(slots.get('Head')?.setId).toBe(setA.id);
      expect(slots.get('Chest')?.setId).toBe(setA.id);
      expect(slots.get('Legs')?.setId).toBe(setA.id);
      expect(slots.get('Feet')?.setId).toBe(setB.id);
    });

    it('scales equipped set pieces to the player level and keeps their smithing', () => {
      const piece = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
      piece.reinforceLevel = 3;
      service.player.inventorySet.addItem(piece);
      service.setVault.sets['berserker_rage'] = { Head: gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic') };
      service.player.level = 40;
      service.updateAllBonuses();
      const scaled = service.player.inventorySet.slots.get('Head')!;
      expect(Math.floor(scaled.level)).toBe(40);
      expect(scaled.reinforceLevel).toBe(3);
      expect(service.setVault.sets['berserker_rage']['Head']!.reinforceLevel).toBe(3);
    });

    it('keeps set smithing through a rebirth, at the new starting level', () => {
      const piece = gen.generateSetItem(30, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
      piece.reinforceLevel = 2;
      service.setVault.sets['berserker_rage'] = { Head: gen.generateSetItem(30, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic') };
      service.player.inventorySet.addItem(piece);
      service.player.level = 30;
      service.upgradeWeapon();
      const after = service.player.inventorySet.slots.get('Head')!;
      expect(after.setId).toBe('berserker_rage');
      expect(Math.floor(after.level)).toBe(Math.floor(service.player.level));
      expect(after.reinforceLevel).toBe(2);
    });

    it('keeps the weapon smithing level through a reforge, so the two stack', () => {
      const weapon = service.player.inventorySet.slots.get('Main Hand')!;
      weapon.reinforceLevel = 4;
      service.player.level = 10;
      service.upgradeWeapon();
      const reforged = service.player.inventorySet.slots.get('Main Hand')!;
      expect(reforged.reinforceLevel).toBe(4);
      expect(reforged.powerMultiplier).toBeCloseTo(reforged.reinforceMultiplier * reforged.reforgeMultiplier, 6);
    });

    it('caps Phoenix Feather starting levels at 50% of the previous peak', () => {
      const r9 = relics.getRelicsSync().find(r => r.id === 'r9')!;
      r9.level = 500;
      relics.equipRelic('r9');
      service.player.level = 10;
      service.upgradeWeapon();
      expect(service.player.level).toBe(6);
    });
  });

  describe('D12 one unlock system', () => {
    it('legacy flags delegate to FeatureUnlockService', () => {
      expect(service.smithingUnlocked).toBeFalse();
      unlocks.unlockAll();
      expect(service.smithingUnlocked).toBeTrue();
      expect(service.relicsUnlocked).toBeTrue();
      service.relicsUnlocked = false;
      expect(unlocks.isUnlocked('relics')).toBeFalse();
      expect(unlocks.isUnlocked('smithing')).toBeTrue();
    });

    it('checkUnlocks uses the FeatureUnlockService levels and emits unlock$', () => {
      const seen: string[] = [];
      service.unlock$.subscribe(u => seen.push(u));
      service.player.level = 120;
      service.checkUnlocks();
      expect(unlocks.isUnlocked('relics')).toBeTrue();
      expect(seen).toEqual(['bestiary', 'relics', 'skills', 'smithing', 'research']);
      expect(unlocks.isUnlocked('research')).toBeTrue();
      expect(service.prestigeUnlocked).toBeFalse();
    });
  });
});
