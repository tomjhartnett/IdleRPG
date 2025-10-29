import {
  TaggedModifier,
  ModifierStack,
  collectModifiers,
  groupModifiersByTag,
  applyModifiers,
  getModifiersForTag,
  findConflicts,
  calculateTagBonus,
  createModifierSnapshot,
  validateModifierStack,
  getRecommendedPriority,
  MODIFIER_PRIORITY
} from './tag-modifier.model';

describe('Tag Modifier System', () => {

  describe('MODIFIER_PRIORITY', () => {
    it('should have priority values in descending order', () => {
      expect(MODIFIER_PRIORITY.base_stat).toBeGreaterThan(MODIFIER_PRIORITY.item);
      expect(MODIFIER_PRIORITY.item).toBeGreaterThan(MODIFIER_PRIORITY.set_2pc);
      expect(MODIFIER_PRIORITY.set_2pc).toBeGreaterThan(MODIFIER_PRIORITY.set_4pc);
      expect(MODIFIER_PRIORITY.set_4pc).toBeGreaterThan(MODIFIER_PRIORITY.set_6pc);
      expect(MODIFIER_PRIORITY.set_6pc).toBeGreaterThan(MODIFIER_PRIORITY.relic);
      expect(MODIFIER_PRIORITY.relic).toBeGreaterThan(MODIFIER_PRIORITY.skill);
    });
  });

  describe('collectModifiers', () => {
    it('should combine modifiers from all sources', () => {
      const relicMods: TaggedModifier[] = [{
        source: 'relic',
        sourceId: 'relic1',
        type: 'damage',
        tags: ['Physical'],
        value: 10,
        isPercentage: true,
        description: '+10% Physical',
        priority: 100
      }];

      const setMods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical'],
        value: 15,
        isPercentage: true,
        description: '+15% Physical',
        priority: 300
      }];

      const all = collectModifiers(relicMods, setMods);
      expect(all.length).toBe(2);
      expect(all).toContain(relicMods[0]);
      expect(all).toContain(setMods[0]);
    });

    it('should handle empty arrays', () => {
      const all = collectModifiers([], []);
      expect(all.length).toBe(0);
    });

    it('should include skill modifiers when provided', () => {
      const skillMods: TaggedModifier[] = [{
        source: 'skill',
        sourceId: 'skill1',
        type: 'damage',
        tags: ['Magical'],
        value: 20,
        isPercentage: true,
        description: '+20% Magical',
        priority: 50
      }];

      const all = collectModifiers([], [], skillMods);
      expect(all.length).toBe(1);
      expect(all[0]).toBe(skillMods[0]);
    });
  });

  describe('groupModifiersByTag', () => {
    it('should group modifiers by their tags', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical', 'AOE'],
          value: 10,
          isPercentage: true,
          description: '+10% Physical AOE',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Physical'],
          value: 5,
          isPercentage: true,
          description: '+5% Physical',
          priority: 100
        }
      ];

      const grouped = groupModifiersByTag(mods);

      expect(grouped.has('Physical')).toBe(true);
      expect(grouped.has('AOE')).toBe(true);
      expect(grouped.get('Physical')!.modifiers.length).toBe(2);
      expect(grouped.get('AOE')!.modifiers.length).toBe(1);
    });

    it('should calculate totals for each tag', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Physical'],
          value: 15,
          isPercentage: true,
          description: '+15%',
          priority: 100
        },
        {
          source: 'item',
          sourceId: 'item1',
          type: 'damage',
          tags: ['Physical'],
          value: 50,
          isPercentage: false,
          description: '+50 flat',
          priority: 500
        }
      ];

      const grouped = groupModifiersByTag(mods);
      const physical = grouped.get('Physical')!;

      expect(physical.totalPercent).toBe(25);
      expect(physical.totalFlat).toBe(50);
    });

    it('should sort modifiers by priority', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'skill',
          sourceId: 'skill1',
          type: 'damage',
          tags: ['Fire'],
          value: 10,
          isPercentage: true,
          description: 'Skill',
          priority: 50
        },
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Fire'],
          value: 10,
          isPercentage: true,
          description: 'Set',
          priority: 300
        },
        {
          source: 'item',
          sourceId: 'item1',
          type: 'damage',
          tags: ['Fire'],
          value: 10,
          isPercentage: true,
          description: 'Item',
          priority: 500
        }
      ];

      const grouped = groupModifiersByTag(mods);
      const fire = grouped.get('Fire')!;

      // Should be sorted by priority (highest first)
      expect(fire.modifiers[0].source).toBe('item');
      expect(fire.modifiers[1].source).toBe('set');
      expect(fire.modifiers[2].source).toBe('skill');
    });
  });

  describe('applyModifiers', () => {
    it('should apply flat bonuses first', () => {
      const stack: ModifierStack = {
        tag: 'Test',
        modifiers: [],
        totalFlat: 50,
        totalPercent: 0
      };

      const result = applyModifiers(100, stack);
      expect(result).toBe(150);
    });

    it('should apply percentage bonuses multiplicatively', () => {
      const stack: ModifierStack = {
        tag: 'Test',
        modifiers: [],
        totalFlat: 0,
        totalPercent: 50
      };

      const result = applyModifiers(100, stack);
      expect(result).toBe(150);
    });

    it('should apply both flat and percentage', () => {
      const stack: ModifierStack = {
        tag: 'Test',
        modifiers: [],
        totalFlat: 50,
        totalPercent: 50
      };

      // (100 + 50) * 1.5 = 225
      const result = applyModifiers(100, stack);
      expect(result).toBe(225);
    });

    it('should handle zero base value', () => {
      const stack: ModifierStack = {
        tag: 'Test',
        modifiers: [],
        totalFlat: 50,
        totalPercent: 100
      };

      // (0 + 50) * 2 = 100
      const result = applyModifiers(0, stack);
      expect(result).toBe(100);
    });
  });

  describe('getModifiersForTag', () => {
    it('should return modifiers matching tag', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Magical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const physical = getModifiersForTag(mods, 'Physical');
      expect(physical.length).toBe(1);
      expect(physical[0].tags).toContain('Physical');
    });

    it('should return empty array for non-existent tag', () => {
      const mods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical'],
        value: 10,
        isPercentage: true,
        description: '+10%',
        priority: 300
      }];

      const frost = getModifiersForTag(mods, 'Frost');
      expect(frost.length).toBe(0);
    });

    it('should return modifiers with multiple tags', () => {
      const mods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical', 'AOE', 'Critical'],
        value: 10,
        isPercentage: true,
        description: '+10%',
        priority: 300
      }];

      expect(getModifiersForTag(mods, 'Physical').length).toBe(1);
      expect(getModifiersForTag(mods, 'AOE').length).toBe(1);
      expect(getModifiersForTag(mods, 'Critical').length).toBe(1);
    });
  });

  describe('findConflicts', () => {
    it('should detect overlapping tag modifiers', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const conflicts = findConflicts(mods);
      expect(conflicts.length).toBeGreaterThan(0);
      expect(conflicts[0].conflict).toContain('Physical');
    });

    it('should not flag different types as conflicts', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10% damage',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'stat',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10% stat',
          priority: 100
        }
      ];

      const conflicts = findConflicts(mods);
      expect(conflicts.length).toBe(0);
    });

    it('should not flag non-overlapping tags', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Magical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const conflicts = findConflicts(mods);
      expect(conflicts.length).toBe(0);
    });
  });

  describe('calculateTagBonus', () => {
    it('should sum flat bonuses for tag', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 50,
          isPercentage: false,
          description: '+50',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Physical'],
          value: 30,
          isPercentage: false,
          description: '+30',
          priority: 100
        }
      ];

      const bonus = calculateTagBonus(mods, 'Physical', 'damage');
      expect(bonus.flat).toBe(80);
      expect(bonus.percent).toBe(0);
    });

    it('should sum percentage bonuses for tag', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 15,
          isPercentage: true,
          description: '+15%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const bonus = calculateTagBonus(mods, 'Physical', 'damage');
      expect(bonus.flat).toBe(0);
      expect(bonus.percent).toBe(25);
    });

    it('should filter by type', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 15,
          isPercentage: true,
          description: '+15%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'stat',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const damageBonus = calculateTagBonus(mods, 'Physical', 'damage');
      const statBonus = calculateTagBonus(mods, 'Physical', 'stat');

      expect(damageBonus.percent).toBe(15);
      expect(statBonus.percent).toBe(10);
    });
  });

  describe('createModifierSnapshot', () => {
    it('should count total modifiers', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Magical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const snapshot = createModifierSnapshot(mods);
      expect(snapshot.totalModifiers).toBe(2);
    });

    it('should count by source', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'set',
          sourceId: 'set2',
          type: 'damage',
          tags: ['Magical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Fire'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const snapshot = createModifierSnapshot(mods);
      expect(snapshot.bySource['set']).toBe(2);
      expect(snapshot.bySource['relic']).toBe(1);
    });

    it('should sum by tag', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 15,
          isPercentage: true,
          description: '+15%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const snapshot = createModifierSnapshot(mods);
      expect(snapshot.byTag['Physical'].percent).toBe(25);
    });

    it('should count by type', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'set',
          sourceId: 'set1',
          type: 'damage',
          tags: ['Physical'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 300
        },
        {
          source: 'relic',
          sourceId: 'relic1',
          type: 'stat',
          tags: ['Strength'],
          value: 10,
          isPercentage: true,
          description: '+10%',
          priority: 100
        }
      ];

      const snapshot = createModifierSnapshot(mods);
      expect(snapshot.byType['damage']).toBe(1);
      expect(snapshot.byType['stat']).toBe(1);
    });
  });

  describe('validateModifierStack', () => {
    it('should pass for normal stacks', () => {
      const mods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical'],
        value: 50,
        isPercentage: true,
        description: '+50%',
        priority: 300
      }];

      const validation = validateModifierStack(mods);
      expect(validation.valid).toBe(true);
      expect(validation.errors.length).toBe(0);
    });

    it('should warn for high stacks (>500%)', () => {
      const mods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical'],
        value: 600,
        isPercentage: true,
        description: '+600%',
        priority: 300
      }];

      const validation = validateModifierStack(mods);
      expect(validation.warnings.length).toBeGreaterThan(0);
      expect(validation.warnings[0]).toContain('500%');
    });

    it('should error for excessive stacks (>1000%)', () => {
      const mods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical'],
        value: 1500,
        isPercentage: true,
        description: '+1500%',
        priority: 300
      }];

      const validation = validateModifierStack(mods);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });

    it('should error for invalid priorities', () => {
      const mods: TaggedModifier[] = [{
        source: 'set',
        sourceId: 'set1',
        type: 'damage',
        tags: ['Physical'],
        value: 10,
        isPercentage: true,
        description: '+10%',
        priority: -100
      }];

      const validation = validateModifierStack(mods);
      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('priority'))).toBe(true);
    });
  });

  describe('getRecommendedPriority', () => {
    it('should return correct priority for items', () => {
      expect(getRecommendedPriority('item')).toBe(MODIFIER_PRIORITY.item);
    });

    it('should return correct priority for relics', () => {
      expect(getRecommendedPriority('relic')).toBe(MODIFIER_PRIORITY.relic);
    });

    it('should return correct priority for skills', () => {
      expect(getRecommendedPriority('skill')).toBe(MODIFIER_PRIORITY.skill);
    });

    it('should return correct priority for 2-piece sets', () => {
      expect(getRecommendedPriority('set', 2)).toBe(MODIFIER_PRIORITY.set_2pc);
    });

    it('should return correct priority for 4-piece sets', () => {
      expect(getRecommendedPriority('set', 4)).toBe(MODIFIER_PRIORITY.set_4pc);
    });

    it('should return correct priority for 6-piece sets', () => {
      expect(getRecommendedPriority('set', 6)).toBe(MODIFIER_PRIORITY.set_6pc);
    });
  });

  describe('Integration scenarios', () => {
    it('should correctly stack relic + set bonuses', () => {
      const mods: TaggedModifier[] = [
        {
          source: 'relic',
          sourceId: 'fire_relic',
          type: 'damage',
          tags: ['Magical', 'Fire'],
          value: 20,
          isPercentage: true,
          description: '+20% Fire',
          priority: 100
        },
        {
          source: 'set',
          sourceId: 'mage_set',
          type: 'damage',
          tags: ['Magical'],
          value: 15,
          isPercentage: true,
          description: '+15% Magical',
          priority: 400
        }
      ];

      const grouped = groupModifiersByTag(mods);
      const magical = grouped.get('Magical')!;

      expect(magical.totalPercent).toBe(35); // 20 + 15
      expect(magical.modifiers[0].source).toBe('set'); // Higher priority first
    });

    it('should apply modifiers in correct order', () => {
      const baseDamage = 100;

      const stack: ModifierStack = {
        tag: 'Physical',
        modifiers: [],
        totalFlat: 50,    // +50 flat
        totalPercent: 100 // +100%
      };

      // Expected: (100 + 50) * 2 = 300
      const result = applyModifiers(baseDamage, stack);
      expect(result).toBe(300);
    });
  });
});

