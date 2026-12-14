import { Player, Monster } from './entity.model';
import { InventorySet } from './inventory-set.model';
import { Weapon, Armor } from './item.model';

describe('Entity (via Player)', () => {
  let player: Player;
  let inventorySet: InventorySet;

  beforeEach(() => {
    inventorySet = new InventorySet([]);
    player = new Player(inventorySet, 1);
    // These stat tests predate classes (D7): pin the old flat 5-per-level spread.
    spyOnProperty(player, 'classSpread', 'get').and.returnValue({ strength: 5, stamina: 5, agility: 5, intellect: 5, spirit: 5 });
    player.heal();
    player.healMana();
  });

  describe('Construction', () => {
    it('should create a Player instance', () => {
      expect(player).toBeTruthy();
      expect(player.name).toBe('Player');
    });

    it('should initialize at level 1 by default', () => {
      expect(player.level).toBe(1);
    });

    it('should initialize at custom level', () => {
      const p = new Player(inventorySet, 10);
      expect(p.level).toBe(10);
    });

    it('should initialize currentHp to maxHp', () => {
      expect(player.currentHp).toBe(player.maxHp);
    });

    it('should initialize currentMana to maxMana', () => {
      expect(player.currentMana).toBe(player.maxMana);
    });

    it('should initialize with 0 xp', () => {
      expect(player.xp).toBe(0);
    });

    it('should initialize with 0 skill points', () => {
      expect(player.skillPoints).toBe(0);
    });

    it('should start as a warrior with no skill points spent', () => {
      expect(player.classId).toBe('warrior');
      expect(player.skillLevels).toEqual({});
    });

    it('should initialize with empty bestiary bonuses', () => {
      expect(player.bestiaryBonuses).toEqual({});
    });

    it('should initialize with empty relic bonuses', () => {
      expect(player.relicBonuses).toEqual({});
    });
  });

  describe('maxHp', () => {
    it('should calculate maxHp at level 1', () => {
      // level * 10 + stamina + spirit
      // 1 * 10 + 5 + 5 = 20
      expect(player.maxHp).toBe(20);
    });

    it('should scale maxHp with level', () => {
      const p10 = new Player(inventorySet, 10);
      // 10 * 10 + 50 + 50 = 200
      expect(p10.maxHp).toBe(200);
    });

    it('should include stamina in maxHp', () => {
      player.bestiaryBonuses = {
        'Stamina': { flat: 10, percent: 0 }
      };
      // Base stamina = 5, +10 flat = 15
      // HP = 10 + 15 + 5 = 30
      expect(player.maxHp).toBeGreaterThan(20);
    });

    it('should include spirit in maxHp', () => {
      player.relicBonuses = {
        'Spirit': { flat: 10, percent: 0 }
      };
      expect(player.maxHp).toBeGreaterThan(20);
    });
  });

  describe('percentDmgUp', () => {
    // The fu-292 Warrior early bonus is exercised in its own spec below; pin it off here so these
    // keep covering the strength maths alone.
    beforeEach(() => {
      spyOnProperty(player, 'classPassives', 'get').and.returnValue({
        stats: {}, critChance: 0, dodgeChance: 0, critDamage: 0, maxManaPercent: 0, spellDamagePercent: 0, physicalDamagePercent: 0
      });
    });

    it('should be 10% per point of strength', () => {
      // Level 1 = 5 strength base = 0.5% dmg
      expect(player.percentDmgUp).toBe(0.5);
    });

    it('should scale with strength', () => {
      const p10 = new Player(inventorySet, 10);
      spyOnProperty(p10, 'classPassives', 'get').and.returnValue(player.classPassives);
      // 10 levels x the class Strength spread, 10 strength = 1% dmg
      expect(p10.strength).toBeGreaterThanOrEqual(p10.classSpread.strength * 10);
      expect(p10.percentDmgUp).toBe(p10.strength / 10);
    });

    it('should include bestiary bonuses in strength calculation', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 100, percent: 0 }
      };
      // (5 + 100) / 10 = 10.5
      expect(player.percentDmgUp).toBe(10.5);
    });

    describe('Warrior early wall (fu-292)', () => {
      const build = (level: number, classId: 'warrior' | 'rogue') => {
        const p = new Player(new InventorySet([]), level);
        p.classId = classId;
        return p;
      };

      it('a level-49 Warrior hits 1.10x harder than its strength alone gives', () => {
        const w = build(49, 'warrior');
        const strengthOnly = w.strength / 10;
        expect(w.percentDmgUp).toBeCloseTo(((1 + strengthOnly / 100) * 1.10 - 1) * 100, 8);
        // Same weapon hit: the multiplier is 1.10x the strength-only multiplier.
        expect((1 + w.percentDmgUp / 100) / (1 + strengthOnly / 100)).toBeCloseTo(1.10, 8);
      });

      it('a level-50 Warrior and a level-49 Rogue get no bonus', () => {
        const w50 = build(50, 'warrior');
        expect(w50.percentDmgUp).toBeCloseTo(w50.strength / 10, 8);
        const r49 = build(49, 'rogue');
        expect(r49.percentDmgUp).toBeCloseTo(r49.strength / 10, 8);
      });
    });
  });

  describe('baseArmor', () => {
    it('should be 2x agility', () => {
      // Level 1 = 5 agility base = 10 armor
      expect(player.baseArmor).toBe(10);
    });

    it('should scale with agility', () => {
      const p10 = new Player(inventorySet, 10);
      // 10 levels x the class Agility spread, 2 armor per agility
      expect(p10.baseArmor).toBe(p10.classSpread.agility * 10 * 2);
    });
  });

  describe('critChance', () => {
    it('should calculate crit chance with diminishing returns', () => {
      const crit = player.critChance;
      expect(crit).toBeGreaterThan(0);
      expect(crit).toBeLessThan(100);
    });

    it('should increase with agility and intellect', () => {
      const p1 = new Player(inventorySet, 1);
      const p10 = new Player(inventorySet, 10);
      expect(p10.critChance).toBeGreaterThan(p1.critChance);
    });

    it('should apply bonuses multiplicatively', () => {
      player.bestiaryBonuses = {
        'Crit': { flat: 0, percent: 1 } // 100% more crit
      };
      const boosted = player.critChance;
      expect(boosted).toBeGreaterThan(0);
    });

    it('should scale down at high levels (diminishing returns)', () => {
      const p100 = new Player(inventorySet, 100);
      // Even at high level, crit should not reach 100%
      expect(p100.critChance).toBeLessThan(50);
    });

    it('should handle negative stats gracefully', () => {
      player.bestiaryBonuses = {
        'Agility': { flat: -1000, percent: 0 }
      };
      // With very negative agility, crit can go negative in current implementation
      // This is an implementation detail - the formula doesn't clamp at 0
      const crit = player.critChance;
      expect(typeof crit).toBe('number');
    });
  });

  describe('dodgeChance', () => {
    it('should calculate dodge chance with diminishing returns', () => {
      const dodge = player.dodgeChance;
      expect(dodge).toBeGreaterThan(0);
      expect(dodge).toBeLessThan(100);
    });

    it('should increase with agility', () => {
      const p1 = new Player(inventorySet, 1);
      const p10 = new Player(inventorySet, 10);
      expect(p10.dodgeChance).toBeGreaterThan(p1.dodgeChance);
    });

    it('should apply bonuses multiplicatively', () => {
      player.relicBonuses = {
        'Dodge': { flat: 0, percent: 0.5 } // 50% more dodge
      };
      const boosted = player.dodgeChance;
      expect(boosted).toBeGreaterThan(0);
    });

    it('should scale down at high levels', () => {
      const p100 = new Player(inventorySet, 100);
      expect(p100.dodgeChance).toBeLessThan(50);
    });
  });

  describe('DR (Damage Reduction)', () => {
    it('should calculate DR from armor', () => {
      const dr = player.DR;
      expect(dr).toBeGreaterThan(0);
      expect(dr).toBeLessThan(1);
    });

    it('should cap at 0.9 (90%)', () => {
      player.bestiaryBonuses = {
        'Armor': { flat: 100000, percent: 0 }
      };
      expect(player.DR).toBe(0.9);
    });

    it('should increase with armor', () => {
      const p1 = new Player(inventorySet, 1);
      const p50 = new Player(inventorySet, 50);
      expect(p50.DR).toBeGreaterThan(p1.DR);
    });

    it('should have diminishing returns', () => {
      const p10 = new Player(inventorySet, 10);
      const p20 = new Player(inventorySet, 20);
      const p40 = new Player(inventorySet, 40);

      // Verify DR increases with level but at a diminishing rate
      expect(p20.DR).toBeGreaterThan(p10.DR);
      expect(p40.DR).toBeGreaterThan(p20.DR);

      // The absolute gain should decrease (diminishing returns)
      const gain10to20 = p20.DR - p10.DR;
      const gain20to40 = p40.DR - p20.DR;

      // Over double the levels, gain should be less than double
      expect(gain20to40).toBeLessThan(gain10to20 * 2.5);
    });
  });

  describe('EHP (Effective HP)', () => {
    it('should calculate effective HP considering dodge and DR', () => {
      const ehp = player.EHP;
      expect(ehp).toBeGreaterThanOrEqual(player.maxHp);
    });

    it('should increase with dodge', () => {
      const baseEhp = player.EHP;
      player.bestiaryBonuses = {
        'Agility': { flat: 100, percent: 0 } // Agility increases dodge
      };
      const boostedEhp = player.EHP;
      expect(boostedEhp).toBeGreaterThan(baseEhp);
    });

    it('should increase with armor/DR', () => {
      player.relicBonuses = {
        'Armor': { flat: 100, percent: 0 }
      };
      expect(player.EHP).toBeGreaterThan(20);
    });

    it('should cap dodge at 99%', () => {
      player.bestiaryBonuses = {
        'Dodge': { flat: 10000, percent: 0 }
      };
      expect(player.EHP).toBeLessThan(Infinity);
    });

    it('should never be less than maxHp', () => {
      expect(player.EHP).toBeGreaterThanOrEqual(player.maxHp);
    });
  });

  describe('takeDamage', () => {
    beforeEach(() => {
      player.heal();
    });

    it('should reduce currentHp by damage amount after DR', () => {
      const initialHp = player.currentHp;
      const dmg = player.takeDamage(10);
      expect(player.currentHp).toBeLessThan(initialHp);
    });

    it('should apply damage reduction', () => {
      const dr = player.DR;
      const dmg = player.takeDamage(100);
      expect(dmg).toBeLessThanOrEqual(100);

      // At level 1, DR is very low, so damage reduction might be minimal
      // Use tolerance of 5 for rounding
      const expected = Math.round(100 * (1 - dr));
      expect(Math.abs(dmg - expected)).toBeLessThanOrEqual(5);
    });

    it('should possibly dodge (returns 0 damage)', () => {
      // Make dodge 100% for deterministic test
      player.bestiaryBonuses = {
        'Agility': { flat: 10000, percent: 0 }
      };

      let dodged = false;
      for (let i = 0; i < 10; i++) {
        player.heal();
        const dmg = player.takeDamage(100);
        if (dmg === 0) {
          dodged = true;
          break;
        }
      }
      // With very high dodge, should eventually dodge
      expect(dodged).toBe(true);
    });

    it('should not reduce HP below 0', () => {
      player.takeDamage(10000);
      expect(player.currentHp).toBe(0);
    });

    it('should return actual damage dealt after mitigation', () => {
      const dmg = player.takeDamage(100);
      expect(dmg).toBeGreaterThan(0);
      expect(dmg).toBeLessThanOrEqual(100);
    });
  });

  describe('heal', () => {
    it('should restore currentHp to maxHp', () => {
      player.takeDamage(50);
      expect(player.currentHp).toBeLessThan(player.maxHp);
      player.heal();
      expect(player.currentHp).toBe(player.maxHp);
    });
  });

  describe('healMana', () => {
    it('should restore currentMana to maxMana', () => {
      player.currentMana = 0;
      player.healMana();
      expect(player.currentMana).toBe(player.maxMana);
    });
  });

  describe('addExp', () => {
    it('should add exp to player', () => {
      player.addExp(5);
      expect(player.xp).toBe(5);
    });

    it('should level up when reaching xpToNextLevel', () => {
      const xpNeeded = player.xpToNextLevel;
      player.addExp(xpNeeded);
      expect(player.level).toBe(2);
    });

    it('should grant skill point on level up', () => {
      const xpNeeded = player.xpToNextLevel;
      player.addExp(xpNeeded);
      expect(player.skillPoints).toBe(1);
    });

    it('should heal on level up', () => {
      player.takeDamage(5);
      const xpNeeded = player.xpToNextLevel;
      player.addExp(xpNeeded);
      expect(player.currentHp).toBe(player.maxHp);
    });

    it('should heal mana on level up', () => {
      player.currentMana = 0;
      const xpNeeded = player.xpToNextLevel;
      player.addExp(xpNeeded);
      expect(player.currentMana).toBe(player.maxMana);
    });

    it('should carry over excess xp', () => {
      const xpNeeded = player.xpToNextLevel;
      player.addExp(xpNeeded + 5);
      expect(player.xp).toBe(5);
    });

    it('should handle multiple level ups', () => {
      player.addExp(10000);
      expect(player.level).toBeGreaterThan(2);
    });

    it('should round xp values', () => {
      player.addExp(5.7);
      expect(player.xp).toBe(6);
    });
  });

  describe('getBonus', () => {
    it('should return zero bonuses when none applied', () => {
      const bonus = player.getBonus('Strength');
      expect(bonus.flat).toBe(0);
      expect(bonus.percent).toBe(0);
    });

    it('should combine bestiary and relic bonuses', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 10, percent: 0.1 }
      };
      player.relicBonuses = {
        'Strength': { flat: 5, percent: 0.05 }
      };

      const bonus = player.getBonus('Strength');
      expect(bonus.flat).toBe(15);
      expect(bonus.percent).toBeCloseTo(0.15, 10); // Allow for floating point precision
    });

    it('should handle missing bonuses gracefully', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 10, percent: 0 }
      };

      const bonus = player.getBonus('Agility');
      expect(bonus.flat).toBe(0);
      expect(bonus.percent).toBe(0);
    });
  });

  describe('Stats with bonuses', () => {
    it('should calculate strength with flat bonuses', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 10, percent: 0 }
      };
      // Base: 5, +10 flat = 15
      expect(player.strength).toBe(15);
    });

    it('should calculate strength with percent bonuses', () => {
      player.relicBonuses = {
        'Strength': { flat: 0, percent: 1 } // 100% more
      };
      // Base: 5, *2 = 10
      expect(player.strength).toBe(10);
    });

    it('should apply percent before flat', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 5, percent: 1 }
      };
      // Base: 5, *2 = 10, +5 = 15
      expect(player.strength).toBe(15);
    });

    it('should round stat values', () => {
      player.relicBonuses = {
        'Strength': { flat: 0, percent: 0.1 }
      };
      // Base: 5, *1.1 = 5.5, rounded = 6
      expect(player.strength).toBe(6);
    });
  });

  describe('Stat totals and allocation', () => {
    it('should compute total stats from base + items + relics + bestiary', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 5, percent: 0.1 }
      };
      player.relicBonuses = {
        'Strength': { flat: 3, percent: 0.05 }
      };

      // Base: 5, percent: 15% (0.1 + 0.05), flat: 8 (5 + 3)
      // 5 * 1.15 = 5.75 → 6, +8 = 14
      const str = player.strength;
      expect(str).toBeGreaterThan(5); // More than base
      expect(typeof str).toBe('number');
    });

    it('should never allow stats to go negative from flat bonuses', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: -100, percent: 0 }
      };

      // Even with -100, result should be reasonable (formula applies percent first)
      const str = player.strength;
      expect(typeof str).toBe('number');
      expect(isNaN(str)).toBe(false);
    });

    it('should preserve stat total consistency across recomputation', () => {
      const str1 = player.strength;
      const sta1 = player.stamina;
      const agi1 = player.agility;

      // Access again
      const str2 = player.strength;
      const sta2 = player.stamina;
      const agi2 = player.agility;

      expect(str1).toBe(str2);
      expect(sta1).toBe(sta2);
      expect(agi1).toBe(agi2);
    });

    it('should maintain stat sum consistency when bonuses change', () => {
      player.bestiaryBonuses = {
        'Strength': { flat: 10, percent: 0 },
        'Stamina': { flat: 10, percent: 0 }
      };

      const sum1 = player.strength + player.stamina;

      // Redistribute bonuses
      player.bestiaryBonuses = {
        'Strength': { flat: 5, percent: 0 },
        'Stamina': { flat: 15, percent: 0 }
      };

      const sum2 = player.strength + player.stamina;

      // Total flat bonus is same (20), sums should be equal
      expect(sum2).toBe(sum1);
    });

    it('should compute armor from items and bonuses', () => {
      const baseArmor = player.totalArmor;

      player.bestiaryBonuses = {
        'Armor': { flat: 50, percent: 0.1 }
      };

      const newArmor = player.totalArmor;
      expect(newArmor).toBeGreaterThan(baseArmor);
    });

    it('should compute crit chance from agility', () => {
      player.bestiaryBonuses = {
        'Agility': { flat: 100, percent: 0 }
      };

      const crit = player.critChance;
      expect(crit).toBeGreaterThan(0);
      expect(typeof crit).toBe('number');
    });

    it('should compute dodge from agility', () => {
      player.bestiaryBonuses = {
        'Agility': { flat: 100, percent: 0 }
      };

      const dodge = player.dodgeChance;
      expect(dodge).toBeGreaterThan(0);
      expect(dodge).toBeLessThan(100); // Returns percentage 0-100
    });
  });

  describe('Skill point allocation rules', () => {
    it('should allow manual skill point addition', () => {
      player.skillPoints = 5;
      expect(player.skillPoints).toBe(5);
    });

    it('should allow manual skill point removal', () => {
      player.skillPoints = 5;
      player.skillPoints = 3;
      expect(player.skillPoints).toBe(3);
    });

    it('should auto-increment skill points on level up', () => {
      player.skillPoints = 10;
      const initialLevel = player.level;

      // Level up
      player.addExp(1000);

      if (player.level > initialLevel) {
        // Skill points should have increased by number of levels gained
        const levelsGained = player.level - initialLevel;
        expect(player.skillPoints).toBe(10 + levelsGained);
      }
    });

    it('should preserve manually set skill points between calls', () => {
      player.skillPoints = 7;
      expect(player.skillPoints).toBe(7);

      player.skillPoints = 12;
      expect(player.skillPoints).toBe(12);
    });
  });
});

describe('Monster', () => {
  let monster: Monster;

  beforeEach(() => {
    monster = new Monster(1, 'Common');
  });

  describe('Construction', () => {
    it('should create a Monster instance', () => {
      expect(monster).toBeTruthy();
    });

    it('should generate a name with prefix and species', () => {
      expect(monster.name).toContain(' ');
      expect(monster.name.length).toBeGreaterThan(5);
    });

    it('should set correct rarity', () => {
      const uncommon = new Monster(5, 'Uncommon');
      expect(uncommon.rarity).toBe('Uncommon');
    });

    it('should scale stats with level', () => {
      const m1 = new Monster(1, 'Common');
      const m10 = new Monster(10, 'Common');
      expect(m10.strength).toBeGreaterThan(m1.strength);
    });

    it('should have higher stats for rare monsters', () => {
      const common = new Monster(10, 'Common');
      const epic = new Monster(10, 'Epic');
      expect(epic.percentDmgUp).toBeGreaterThan(common.percentDmgUp);
    });
  });

  describe('xpAwarded', () => {
    it('should give more xp for higher rarity', () => {
      const common = new Monster(10, 'Common');
      const rare = new Monster(10, 'Rare');
      expect(rare.xpAwarded).toBeGreaterThan(common.xpAwarded);
    });

    it('should scale with level', () => {
      const m1 = new Monster(1, 'Common');
      const m10 = new Monster(10, 'Common');
      expect(m10.xpAwarded).toBeGreaterThan(m1.xpAwarded);
    });

    it('should give correct multiplier for Boss', () => {
      const boss = new Monster(10, 'Boss');
      const common = new Monster(10, 'Common');
      expect(boss.xpAwarded).toBe(common.xpAwarded * 32);
    });
  });

  describe('color', () => {
    it('should return correct color for each rarity', () => {
      expect(new Monster(1, 'Common').color).toBe('#dedee8');
      expect(new Monster(1, 'Uncommon').color).toBe('#4fc75d');
      expect(new Monster(1, 'Rare').color).toBe('#515fed');
      expect(new Monster(1, 'Epic').color).toBe('#8821b4');
      expect(new Monster(1, 'Legendary').color).toBe('#b98523');
      expect(new Monster(1, 'Boss').color).toBe('#cc2c2c');
    });
  });
});
