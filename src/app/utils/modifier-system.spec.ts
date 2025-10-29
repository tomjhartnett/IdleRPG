import {
  applyModifiers,
  getModifiersByTag,
  getModifiersBySource,
  detectConflicts,
  Modifier
} from './modifier-system';

describe('Modifier System', () => {

  describe('Stacking Order', () => {
    it('should apply additive flat bonuses first', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Strength', additive: 10 },
        { id: 'm2', source: 'test', tags: [], stat: 'Strength', additive: 5 }
      ];

      const result = applyModifiers('Strength', 100, mods);

      expect(result.flat_additions).toBe(15);
      expect(result.final_value).toBe(115);
    });

    it('should apply additive percent bonuses to base value', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Strength', additive_percent: 0.10 }, // +10% of base
        { id: 'm2', source: 'test', tags: [], stat: 'Strength', additive_percent: 0.05 }  // +5% of base
      ];

      const result = applyModifiers('Strength', 100, mods);

      expect(result.percent_additions).toBe(15); // 10 + 5
      expect(result.final_value).toBe(115);
    });

    it('should chain multiplicative bonuses', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Damage', multiplicative: 1.10 }, // +10%
        { id: 'm2', source: 'test', tags: [], stat: 'Damage', multiplicative: 1.20 }  // +20%
      ];

      const result = applyModifiers('Damage', 100, mods);

      expect(result.multipliers).toBe(1.32); // 1.1 * 1.2
      expect(result.final_value).toBe(132);
    });

    it('should follow correct stacking order: additive → percent → multiplicative', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Strength', additive: 20 },
        { id: 'm2', source: 'test', tags: [], stat: 'Strength', additive_percent: 0.10 },
        { id: 'm3', source: 'test', tags: [], stat: 'Strength', multiplicative: 1.50 }
      ];

      const result = applyModifiers('Strength', 100, mods);

      // (100 base + 20 flat + 10 percent) * 1.5 mult = 195
      expect(result.flat_additions).toBe(20);
      expect(result.percent_additions).toBe(10); // 10% of base 100
      expect(result.multipliers).toBe(1.5);
      expect(result.final_value).toBe(195);
    });
  });

  describe('Caps and Clamps', () => {
    it('should apply post-mod caps after multiplicative', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'CritChance', multiplicative: 2.0 },
        { id: 'm2', source: 'test', tags: [], stat: 'CritChance', cap: 75 } // Cap at 75%
      ];

      const result = applyModifiers('CritChance', 50, mods);

      expect(result.capped_value).toBe(75); // Capped from 100
      expect(result.final_value).toBe(75);
    });

    it('should use minimum cap when multiple caps present', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Speed', multiplicative: 3.0 },
        { id: 'm2', source: 'test', tags: [], stat: 'Speed', cap: 100 },
        { id: 'm3', source: 'test', tags: [], stat: 'Speed', cap: 80 } // More restrictive
      ];

      const result = applyModifiers('Speed', 50, mods);

      expect(result.capped_value).toBe(80); // Uses min cap
    });

    it('should apply final clamps last', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Health', additive: -200 },
        { id: 'm2', source: 'test', tags: [], stat: 'Health', clamp_min: 0 } // Can't go negative
      ];

      const result = applyModifiers('Health', 100, mods);

      expect(result.final_value).toBe(0); // Clamped from -100
    });

    it('should use most restrictive clamps', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Value', multiplicative: 10.0 },
        { id: 'm2', source: 'test', tags: [], stat: 'Value', clamp_min: 50 },
        { id: 'm3', source: 'test', tags: [], stat: 'Value', clamp_min: 100 }, // More restrictive min
        { id: 'm4', source: 'test', tags: [], stat: 'Value', clamp_max: 500 },
        { id: 'm5', source: 'test', tags: [], stat: 'Value', clamp_max: 300 }  // More restrictive max
      ];

      const result = applyModifiers('Value', 10, mods);

      expect(result.final_value).toBe(100); // Clamped to [100, 300] from 100
    });
  });

  describe('Conditionals', () => {
    it('should only apply modifiers when condition is true', () => {
      let isActive = false;
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Damage', additive: 50, condition: () => isActive }
      ];

      let result = applyModifiers('Damage', 100, mods);
      expect(result.final_value).toBe(100); // Condition false, no bonus

      isActive = true;
      result = applyModifiers('Damage', 100, mods);
      expect(result.final_value).toBe(150); // Condition true, bonus applied
    });
  });

  describe('Tag System', () => {
    it('should filter modifiers by tag', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: ['Physical', 'Melee'], stat: 'Damage', additive: 10 },
        { id: 'm2', source: 'test', tags: ['Magical', 'Spell'], stat: 'Damage', additive: 20 },
        { id: 'm3', source: 'test', tags: ['Physical', 'Projectile'], stat: 'Damage', additive: 15 }
      ];

      const physical = getModifiersByTag(mods, ['Physical']);
      expect(physical.length).toBe(2);
      expect(physical.map(m => m.id)).toContain('m1');
      expect(physical.map(m => m.id)).toContain('m3');

      const melee = getModifiersByTag(mods, ['Melee']);
      expect(melee.length).toBe(1);
      expect(melee[0].id).toBe('m1');
    });

    it('should filter modifiers by source pattern', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'Relic:r1', tags: [], stat: 'Strength', additive: 10 },
        { id: 'm2', source: 'Relic:r2', tags: [], stat: 'Strength', additive: 5 },
        { id: 'm3', source: 'Set:warrior', tags: [], stat: 'Strength', additive: 15 },
        { id: 'm4', source: 'Skill:bash', tags: [], stat: 'Damage', additive: 20 }
      ];

      const relicMods = getModifiersBySource(mods, 'Relic:');
      expect(relicMods.length).toBe(2);

      const setMods = getModifiersBySource(mods, 'Set:');
      expect(setMods.length).toBe(1);
    });
  });

  describe('Conflict Detection', () => {
    it('should detect multiple caps on same stat', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'CritChance', cap: 80 },
        { id: 'm2', source: 'test', tags: [], stat: 'CritChance', cap: 75 }
      ];

      const warnings = detectConflicts(mods);
      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings[0]).toContain('CritChance');
      expect(warnings[0]).toContain('cap');
    });

    it('should detect multiple clamps on same stat', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Speed', clamp_min: 0 },
        { id: 'm2', source: 'test', tags: [], stat: 'Speed', clamp_min: 10 },
        { id: 'm3', source: 'test', tags: [], stat: 'Speed', clamp_max: 100 },
        { id: 'm4', source: 'test', tags: [], stat: 'Speed', clamp_max: 90 }
      ];

      const warnings = detectConflicts(mods);
      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings.some(w => w.includes('min clamp'))).toBe(true);
      expect(warnings.some(w => w.includes('max clamp'))).toBe(true);
    });

    it('should not warn when no conflicts exist', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Strength', additive: 10 },
        { id: 'm2', source: 'test', tags: [], stat: 'Agility', additive: 5 },
        { id: 'm3', source: 'test', tags: [], stat: 'Damage', multiplicative: 1.1 }
      ];

      const warnings = detectConflicts(mods);
      expect(warnings.length).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty modifier array', () => {
      const result = applyModifiers('Strength', 100, []);
      expect(result.final_value).toBe(100);
    });

    it('should handle zero base value', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Damage', additive: 50 }
      ];

      const result = applyModifiers('Damage', 0, mods);
      expect(result.final_value).toBe(50);
    });

    it('should handle negative values correctly', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Debuff', additive: -20 },
        { id: 'm2', source: 'test', tags: [], stat: 'Debuff', multiplicative: 2.0 }
      ];

      const result = applyModifiers('Debuff', -10, mods);
      expect(result.final_value).toBe(-60); // (-10 - 20) * 2
    });

    it('should handle very small multiplicative values', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Speed', multiplicative: 0.1 } // 90% reduction
      ];

      const result = applyModifiers('Speed', 100, mods);
      expect(result.final_value).toBeCloseTo(10, 5);
    });

    it('should track which modifiers were applied', () => {
      const mods: Modifier[] = [
        { id: 'm1', source: 'test', tags: [], stat: 'Strength', additive: 10 },
        { id: 'm2', source: 'test', tags: [], stat: 'Strength', multiplicative: 1.1 },
        { id: 'm3', source: 'test', tags: [], stat: 'Agility', additive: 5 } // Different stat
      ];

      const result = applyModifiers('Strength', 100, mods);
      expect(result.applied_modifiers).toContain('m1');
      expect(result.applied_modifiers).toContain('m2');
      expect(result.applied_modifiers).not.toContain('m3');
    });
  });

  describe('Complex Stacking Scenarios', () => {
    it('should correctly handle all modifier types together', () => {
      const mods: Modifier[] = [
        { id: 'flat1', source: 'Relic:r1', tags: ['Relic'], stat: 'Attack', additive: 30 },
        { id: 'flat2', source: 'Set:warrior', tags: ['Set'], stat: 'Attack', additive: 20 },
        { id: 'pct1', source: 'Skill:passive', tags: ['Skill'], stat: 'Attack', additive_percent: 0.15 },
        { id: 'mult1', source: 'Bestiary:orc', tags: ['Bestiary'], stat: 'Attack', multiplicative: 1.10 },
        { id: 'mult2', source: 'Relic:r2', tags: ['Relic'], stat: 'Attack', multiplicative: 1.05 },
        { id: 'cap1', source: 'balance', tags: [], stat: 'Attack', cap: 300 }
      ];

      const result = applyModifiers('Attack', 100, mods);

      // (100 base + 50 flat + 15 percent) * 1.10 * 1.05 = 190.575, capped at 300
      expect(result.flat_additions).toBe(50);
      expect(result.percent_additions).toBe(15);
      expect(result.multipliers).toBeCloseTo(1.155, 5);
      expect(result.capped_value).toBeCloseTo(190.575, 2);
      expect(result.final_value).toBeCloseTo(190.575, 2);
    });
  });
});

