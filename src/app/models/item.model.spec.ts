import { Weapon, Armor, Shield } from './item.model';

describe('Weapon', () => {
  let weapon: Weapon;

  beforeEach(() => {
    weapon = new Weapon(
      'Test Sword',
      'Main Hand',
      'sword.jpg',
      10, // minDamage
      20, // maxDamage
      1.5, // attackSpeed
      15, // maxMinDamage
      25, // maxMaxDamage
      1.2, // maxAttackSpeed
      'Sword',
      5, // level
      [{ stat: 'Strength', amount: 10 }],
      [{ stat: 'Strength', amount: 15 }],
      'Rare'
    );
  });

  describe('Construction', () => {
    it('should create a Weapon instance', () => {
      expect(weapon).toBeTruthy();
    });

    it('should initialize with correct properties', () => {
      expect(weapon.name).toBe('Test Sword');
      expect(weapon.slot).toBe('Main Hand');
      expect(weapon.level).toBe(5);
      expect(weapon.rarity).toBe('Rare');
    });

    it('should initialize reinforceLevel to 0', () => {
      expect(weapon.reinforceLevel).toBe(0);
    });

    it('should accept custom reinforceLevel', () => {
      const w = new Weapon(
        'Test', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2,
        'Sword', 5, [], [], 'Common', 3
      );
      expect(w.reinforceLevel).toBe(3);
    });
  });

  describe('Damage properties', () => {
    it('should return minDamage without reinforcement', () => {
      expect(weapon.minDamage).toBe(10);
    });

    it('should return maxDamage without reinforcement', () => {
      expect(weapon.maxDamage).toBe(20);
    });

    it('should return attackSpeed without reinforcement', () => {
      expect(weapon.attackSpeed).toBe(1.5);
    });

    it('should boost minDamage with reinforcement', () => {
      weapon.reinforceLevel = 1;
      expect(weapon.minDamage).toBe(11); // 10 * 1.1
    });

    it('should boost maxDamage with reinforcement', () => {
      weapon.reinforceLevel = 1;
      expect(weapon.maxDamage).toBe(22); // 20 * 1.1
    });

    it('should boost attackSpeed with reinforcement', () => {
      weapon.reinforceLevel = 1;
      expect(weapon.attackSpeed).toBeCloseTo(1.36, 1); // 1.5 / 1.1, allow 1 decimal precision
    });

    it('should stack reinforcement bonuses', () => {
      weapon.reinforceLevel = 5;
      // 10 * 1.5 = 15
      expect(weapon.minDamage).toBe(15);
    });
  });

  describe('DPS calculation', () => {
    it('should calculate DPS correctly', () => {
      const dps = parseFloat(weapon.DPS);
      // (10 + 20) / 1.5 = 20
      expect(dps).toBeCloseTo(20, 1);
    });

    it('should increase DPS with reinforcement', () => {
      const baseDps = parseFloat(weapon.DPS);
      weapon.reinforceLevel = 1;
      const boostedDps = parseFloat(weapon.DPS);
      expect(boostedDps).toBeGreaterThan(baseDps);
    });

    it('should format DPS to 2 decimal places', () => {
      expect(weapon.DPS).toMatch(/^\d+\.\d{2}$/);
    });
  });

  describe('Quality percentages', () => {
    it('should calculate minDamagePercent', () => {
      // 10 / 15 = 66.67%
      expect(weapon.minDamagePercent).toBeCloseTo(67, 0);
    });

    it('should calculate maxDamagePercent', () => {
      // 20 / 25 = 80%
      expect(weapon.maxDamagePercent).toBe(80);
    });

    it('should calculate attackSpeedPercent (reversed)', () => {
      // Lower is better for attack speed
      // 1.5 / 1.2 = 125, inverted = -25%
      const percent = weapon.attackSpeedPercent;
      expect(percent).toBeLessThan(100);
    });

    it('should calculate averagePercent', () => {
      const avg = weapon.averagePercent;
      expect(avg).toBeGreaterThan(0);
      expect(avg).toBeLessThanOrEqual(100);
    });

    it('should include stat percentages in average', () => {
      const avg = weapon.averagePercent;
      expect(avg).toBeGreaterThan(50);
    });
  });

  describe('Stat handling', () => {
    it('should return strength from stats', () => {
      expect(weapon.strength).toBe(10);
    });

    it('should apply reinforcement to strength', () => {
      weapon.reinforceLevel = 1;
      expect(weapon.strength).toBe(11); // 10 * 1.1
    });

    it('should return 0 for stats not present', () => {
      expect(weapon.stamina).toBe(0);
      expect(weapon.agility).toBe(0);
    });

    it('should handle multiple stats', () => {
      const w = new Weapon(
        'Multi', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2,
        'Sword', 5,
        [
          { stat: 'Strength', amount: 10 },
          { stat: 'Agility', amount: 5 }
        ],
        [
          { stat: 'Strength', amount: 15 },
          { stat: 'Agility', amount: 8 }
        ],
        'Epic'
      );
      expect(w.strength).toBe(10);
      expect(w.agility).toBe(5);
    });

    it('should calculate stat percentages', () => {
      const percent = weapon.getStatPercent('Strength');
      expect(percent).toBeCloseTo(67, 0);
    });

    it('should return null for stat percentage if no max', () => {
      weapon.maxStats = [];
      const percent = weapon.getStatPercent('Strength');
      expect(percent).toBeNull();
    });

    it('should return null for stat not present', () => {
      const percent = weapon.getStatPercent('Agility');
      expect(percent).toBeNull();
    });
  });

  describe('Rarity colors', () => {
    it('should return correct color for Common', () => {
      const w = new Weapon('Test', 'Main Hand', 'img', 1, 2, 1, 2, 3, 1, 'Sword', 1, [], [], 'Common');
      expect(w.color).toBe('#dedee8');
    });

    it('should return correct color for Uncommon', () => {
      const w = new Weapon('Test', 'Main Hand', 'img', 1, 2, 1, 2, 3, 1, 'Sword', 1, [], [], 'Uncommon');
      expect(w.color).toBe('#4fc75d');
    });

    it('should return correct color for Rare', () => {
      expect(weapon.color).toBe('#6b7bff');
    });

    it('should return correct color for Epic', () => {
      const w = new Weapon('Test', 'Main Hand', 'img', 1, 2, 1, 2, 3, 1, 'Sword', 1, [], [], 'Epic');
      expect(w.color).toBe('#b04ee0');
    });

    it('should return correct color for Legendary', () => {
      const w = new Weapon('Test', 'Main Hand', 'img', 1, 2, 1, 2, 3, 1, 'Sword', 1, [], [], 'Legendary');
      expect(w.color).toBe('#facc15');
    });

    it('should return correct color for Mythic', () => {
      const w = new Weapon('Test', 'Main Hand', 'img', 1, 2, 1, 2, 3, 1, 'Sword', 1, [], [], 'Mythic');
      expect(w.color).toBe('#f43f5e');
    });
  });

  describe('Tooltip lines', () => {
    it('should generate tooltip lines', () => {
      const lines = weapon.tooltipLines;
      expect(lines.length).toBeGreaterThan(0);
      expect(lines[0]).toContain('Main Hand');
    });

    it('should generate alternate tooltip lines with percentages', () => {
      const lines = weapon.altTooltipLines;
      expect(lines.length).toBeGreaterThan(0);
    });
  });

  describe('Type', () => {
    it('should return weapon type', () => {
      expect(weapon.type).toBe('Sword');
    });
  });

  describe('reinforceMultiplier', () => {
    it('should be 1.0 at level 0', () => {
      expect(weapon.reinforceMultiplier).toBe(1.0);
    });

    it('should be 1.1 at level 1', () => {
      weapon.reinforceLevel = 1;
      expect(weapon.reinforceMultiplier).toBe(1.1);
    });

    it('should be 2.0 at level 10', () => {
      weapon.reinforceLevel = 10;
      expect(weapon.reinforceMultiplier).toBe(2.0);
    });
  });
});

describe('Armor', () => {
  let armor: Armor;

  beforeEach(() => {
    armor = new Armor(
      'Test Plate',
      'Chest',
      'chest.jpg',
      50, // armor
      75, // maxArmor
      'Plate',
      10, // level
      [{ stat: 'Stamina', amount: 20 }],
      [{ stat: 'Stamina', amount: 30 }],
      'Epic'
    );
  });

  describe('Construction', () => {
    it('should create an Armor instance', () => {
      expect(armor).toBeTruthy();
    });

    it('should have correct armor type', () => {
      expect(armor.armorType).toBe('Plate');
    });

    it('should have correct type getter', () => {
      expect(armor.type).toBe('Plate');
    });
  });

  describe('Armor value', () => {
    it('should return base armor value', () => {
      expect(armor.armor).toBe(50);
    });

    it('should boost armor with reinforcement', () => {
      armor.reinforceLevel = 1;
      expect(armor.armor).toBe(56); // ceil(50 * 1.1) = ceil(55) = 56
    });

    it('should calculate armorPercent', () => {
      // 50 / 75 = 66.67%
      expect(armor.armorPercent).toBeCloseTo(67, 0);
    });

    it('should update armorPercent with reinforcement', () => {
      const basePercent = armor.armorPercent;
      armor.reinforceLevel = 5;
      const boostedPercent = armor.armorPercent;
      // Both values increase by same multiplier, so percent stays similar (may vary by 1-2% due to rounding)
      expect(boostedPercent).toBeCloseTo(basePercent, -1); // Within 10
    });
  });

  describe('Quality average', () => {
    it('should calculate averagePercent including armor and stats', () => {
      const avg = armor.averagePercent;
      expect(avg).toBeGreaterThan(0);
      expect(avg).toBeLessThanOrEqual(100);
    });

    it('should include all relevant stats in average', () => {
      const a = new Armor(
        'Multi', 'Chest', 'img', 50, 75, 'Plate', 10,
        [
          { stat: 'Stamina', amount: 20 },
          { stat: 'Strength', amount: 10 }
        ],
        [
          { stat: 'Stamina', amount: 30 },
          { stat: 'Strength', amount: 15 }
        ],
        'Epic'
      );
      const avg = a.averagePercent;
      expect(avg).toBeGreaterThan(0);
    });
  });

  describe('Tooltip lines', () => {
    it('should show slot and type', () => {
      const lines = armor.tooltipLines;
      expect(lines[0]).toContain('Chest');
      expect(lines[0]).toContain('Plate');
    });

    it('should show armor value', () => {
      const lines = armor.tooltipLines;
      const armorLine = lines.find(l => l.some(s => s.includes('Armor')));
      expect(armorLine).toBeTruthy();
    });

    it('should show armor percentage in alt tooltip', () => {
      const lines = armor.altTooltipLines;
      const armorLine = lines.find(l => l.some(s => s.includes('%')));
      expect(armorLine).toBeTruthy();
    });
  });
});

describe('Shield', () => {
  let shield: Shield;

  beforeEach(() => {
    shield = new Shield(
      'Test Shield',
      'Off Hand',
      'shield.jpg',
      100,
      150,
      5,
      [{ stat: 'Stamina', amount: 15 }],
      [{ stat: 'Stamina', amount: 20 }],
      'Rare'
    );
  });

  describe('Construction', () => {
    it('should create a Shield instance', () => {
      expect(shield).toBeTruthy();
    });

    it('should have correct type', () => {
      expect(shield.type).toBe('Shield');
    });

    it('should be in Off Hand slot', () => {
      expect(shield.slot).toBe('Off Hand');
    });
  });

  describe('Armor behavior', () => {
    it('should have armor value', () => {
      expect(shield.armor).toBe(100);
    });

    it('should boost armor with reinforcement', () => {
      shield.reinforceLevel = 1;
      expect(shield.armor).toBe(111); // 100 * 1.1 = 110, ceil = 111
    });

    it('should calculate armor percentage', () => {
      // 100 / 150 = 66.67%
      expect(shield.armorPercent).toBeCloseTo(67, 0);
    });
  });
});

describe('Item edge cases', () => {
  it('should handle items with no stats', () => {
    const w = new Weapon(
      'Basic', 'Main Hand', 'img', 1, 2, 1, 2, 3, 1,
      'Sword', 1, [], [], 'Common'
    );
    expect(w.strength).toBe(0);
    expect(w.stamina).toBe(0);
  });

  it('should handle items with max reinforcement', () => {
    const w = new Weapon(
      'Super', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2,
      'Sword', 1, [], [], 'Common', 20
    );
    expect(w.minDamage).toBe(30); // 10 * 3.0
  });

  it('should round all stat values up', () => {
    const w = new Weapon(
      'Odd', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2,
      'Sword', 1,
      [{ stat: 'Strength', amount: 7 }],
      [{ stat: 'Strength', amount: 10 }],
      'Common',
      1 // 7 * 1.1 = 7.7
    );
    expect(w.strength).toBe(8); // Rounded up
  });

  it('should handle very high reinforcement levels', () => {
    const w = new Weapon(
      'Ultra', 'Main Hand', 'img', 100, 200, 1.5, 150, 250, 1.2,
      'Sword', 1, [], [], 'Common', 100
    );
    expect(w.minDamage).toBe(1100); // 100 * 11.0
  });
});
