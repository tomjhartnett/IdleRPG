import {
  Skill,
  SkillLoadout,
  calculateSkillPower,
  isSkillReady,
  useSkill,
  updateCooldowns,
  getUnlockedSkills,
  ALL_SKILLS
} from './combat-skill.model';

describe('Skill Model', () => {

  describe('calculateSkillPower', () => {
    it('should calculate base power correctly', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: {
          basePower: 50,
          primaryStatMultiplier: 0,
          weaponDPSMultiplier: 0
        },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      const power = calculateSkillPower(skill, 0, 0);
      expect(power).toBe(50);
    });

    it('should scale with primary stat', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: {
          basePower: 10,
          primaryStatMultiplier: 2.0,
          weaponDPSMultiplier: 0
        },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      const power = calculateSkillPower(skill, 50, 0);
      expect(power).toBe(10 + (50 * 2.0)); // 110
    });

    it('should scale with weapon DPS', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: {
          basePower: 10,
          primaryStatMultiplier: 0,
          weaponDPSMultiplier: 1.5
        },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      const power = calculateSkillPower(skill, 0, 20);
      expect(power).toBe(10 + (20 * 1.5)); // 40
    });

    it('should scale with both primary stat and weapon DPS', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: {
          basePower: 20,
          primaryStatMultiplier: 1.5,
          weaponDPSMultiplier: 2.0
        },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      const power = calculateSkillPower(skill, 100, 50);
      expect(power).toBe(20 + (100 * 1.5) + (50 * 2.0)); // 20 + 150 + 100 = 270
    });

    it('should handle fractional multipliers', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: {
          basePower: 5,
          primaryStatMultiplier: 0.75,
          weaponDPSMultiplier: 0.5
        },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      const power = calculateSkillPower(skill, 40, 30);
      expect(power).toBe(5 + (40 * 0.75) + (30 * 0.5)); // 5 + 30 + 15 = 50
    });
  });

  describe('isSkillReady', () => {
    it('should return true when skill is ready (no cooldown, enough resources)', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      expect(isSkillReady(skill, 50)).toBe(true);
    });

    it('should return false when on cooldown', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 2.5,
        requiredLevel: 1
      };

      expect(isSkillReady(skill, 50)).toBe(false);
    });

    it('should return false when not enough resources', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      expect(isSkillReady(skill, 20)).toBe(false);
    });

    it('should return true when exactly enough resources', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      expect(isSkillReady(skill, 30)).toBe(true);
    });

    it('should return true for skills with no resource cost', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'None',
        resourceCost: 0,
        cooldown: 0,
        currentCooldown: 0,
        requiredLevel: 1
      };

      expect(isSkillReady(skill, 0)).toBe(true);
    });
  });

  describe('useSkill', () => {
    it('should set cooldown to max when used', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      useSkill(skill);
      expect(skill.currentCooldown).toBe(5);
    });

    it('should reset cooldown even if partially cooled down', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 8,
        currentCooldown: 3,
        requiredLevel: 1
      };

      useSkill(skill);
      expect(skill.currentCooldown).toBe(8);
    });
  });

  describe('updateCooldowns', () => {
    it('should reduce cooldown by delta time', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 5,
        requiredLevel: 1
      };

      updateCooldowns([skill], 1);
      expect(skill.currentCooldown).toBe(4);
    });

    it('should not go below zero', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 1,
        requiredLevel: 1
      };

      updateCooldowns([skill], 2);
      expect(skill.currentCooldown).toBe(0);
    });

    it('should update multiple skills', () => {
      const skill1: Skill = {
        id: 'test1',
        name: 'Test 1',
        description: 'Test skill 1',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 3,
        requiredLevel: 1
      };

      const skill2: Skill = {
        id: 'test2',
        name: 'Test 2',
        description: 'Test skill 2',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 8,
        currentCooldown: 7,
        requiredLevel: 1
      };

      updateCooldowns([skill1, skill2], 2);
      expect(skill1.currentCooldown).toBe(1);
      expect(skill2.currentCooldown).toBe(5);
    });

    it('should not affect skills with zero cooldown', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 30,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      updateCooldowns([skill], 1);
      expect(skill.currentCooldown).toBe(0);
    });
  });

  describe('getUnlockedSkills', () => {
    const testSkills: Skill[] = [
      {
        id: 'skill1',
        name: 'Skill 1',
        description: 'Level 1 skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      },
      {
        id: 'skill2',
        name: 'Skill 2',
        description: 'Level 5 skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 20,
        cooldown: 8,
        currentCooldown: 0,
        requiredLevel: 5
      },
      {
        id: 'skill3',
        name: 'Skill 3',
        description: 'Level 10 warrior skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Rage',
        resourceCost: 30,
        cooldown: 10,
        currentCooldown: 0,
        requiredLevel: 10,
        requiredClass: 'warrior'
      }
    ];

    it('should return skills at or below player level', () => {
      const unlocked = getUnlockedSkills(testSkills, 5);
      expect(unlocked.length).toBe(2);
      expect(unlocked.map(s => s.id)).toContain('skill1');
      expect(unlocked.map(s => s.id)).toContain('skill2');
    });

    it('should filter by class requirement', () => {
      const unlocked = getUnlockedSkills(testSkills, 10, 'warrior');
      expect(unlocked.length).toBe(3);
      expect(unlocked.map(s => s.id)).toContain('skill3');
    });

    it('should exclude class-specific skills for other classes', () => {
      const unlocked = getUnlockedSkills(testSkills, 10, 'mage');
      expect(unlocked.length).toBe(2);
      expect(unlocked.map(s => s.id)).not.toContain('skill3');
    });

    it('should return empty array if player level is too low', () => {
      const unlocked = getUnlockedSkills([testSkills[1]], 1);
      expect(unlocked.length).toBe(0);
    });

    it('should return all skills if no class requirement and level is high', () => {
      const skillsWithoutClass = testSkills.filter(s => !s.requiredClass);
      const unlocked = getUnlockedSkills(skillsWithoutClass, 20);
      expect(unlocked.length).toBe(2);
    });
  });

  describe('ALL_SKILLS database', () => {
    it('should have defined skills', () => {
      expect(ALL_SKILLS.length).toBeGreaterThan(0);
    });

    it('should have warrior skills', () => {
      const warriorSkills = ALL_SKILLS.filter(s => s.requiredClass === 'warrior');
      expect(warriorSkills.length).toBeGreaterThan(0);
    });

    it('should have rogue skills', () => {
      const rogueSkills = ALL_SKILLS.filter(s => s.requiredClass === 'rogue');
      expect(rogueSkills.length).toBeGreaterThan(0);
    });

    it('should have mage skills', () => {
      const mageSkills = ALL_SKILLS.filter(s => s.requiredClass === 'mage');
      expect(mageSkills.length).toBeGreaterThan(0);
    });

    it('should have universal skills', () => {
      const universalSkills = ALL_SKILLS.filter(s => !s.requiredClass);
      expect(universalSkills.length).toBeGreaterThan(0);
    });

    it('should have unique IDs', () => {
      const ids = ALL_SKILLS.map(s => s.id);
      const uniqueIds = new Set(ids);
      expect(ids.length).toBe(uniqueIds.size);
    });

    it('should have valid scaling values', () => {
      ALL_SKILLS.forEach(skill => {
        expect(skill.scaling.basePower).toBeGreaterThanOrEqual(0);
        expect(skill.scaling.primaryStatMultiplier).toBeGreaterThanOrEqual(0);
        expect(skill.scaling.weaponDPSMultiplier).toBeGreaterThanOrEqual(0);
      });
    });

    it('should have non-negative cooldowns', () => {
      ALL_SKILLS.forEach(skill => {
        expect(skill.cooldown).toBeGreaterThanOrEqual(0);
        expect(skill.currentCooldown).toBeGreaterThanOrEqual(0);
      });
    });

    it('should have non-negative resource costs', () => {
      ALL_SKILLS.forEach(skill => {
        expect(skill.resourceCost).toBeGreaterThanOrEqual(0);
      });
    });

    it('should have passive skills with no cooldown or resource cost', () => {
      const passiveSkills = ALL_SKILLS.filter(s => s.type === 'Passive');
      passiveSkills.forEach(skill => {
        expect(skill.cooldown).toBe(0);
        expect(skill.resourceCost).toBe(0);
        expect(skill.resourceType).toBe('None');
      });
    });
  });

  describe('Skill power scaling integration', () => {
    it('should scale warrior cleave appropriately', () => {
      const cleave = ALL_SKILLS.find(s => s.id === 'warrior_cleave')!;

      // Low level warrior
      const lowPower = calculateSkillPower(cleave, 20, 10);
      expect(lowPower).toBeGreaterThan(0);

      // High level warrior
      const highPower = calculateSkillPower(cleave, 200, 100);
      expect(highPower).toBeGreaterThan(lowPower);
    });

    it('should scale rogue backstab appropriately', () => {
      const backstab = ALL_SKILLS.find(s => s.id === 'rogue_backstab')!;

      const power = calculateSkillPower(backstab, 150, 75);
      expect(power).toBeGreaterThan(0);
    });

    it('should scale mage fireball appropriately', () => {
      const fireball = ALL_SKILLS.find(s => s.id === 'mage_fireball')!;

      const power = calculateSkillPower(fireball, 100, 50);
      expect(power).toBeGreaterThan(0);
    });
  });

  describe('Edge cases', () => {
    it('should handle zero primary stat and weapon DPS', () => {
      const skill = ALL_SKILLS[0];
      const power = calculateSkillPower(skill, 0, 0);
      expect(power).toBe(skill.scaling.basePower);
    });

    it('should handle very large values without overflow', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: {
          basePower: 1000,
          primaryStatMultiplier: 10,
          weaponDPSMultiplier: 10
        },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 0,
        requiredLevel: 1
      };

      const power = calculateSkillPower(skill, 10000, 10000);
      expect(power).toBe(1000 + 100000 + 100000);
      expect(isFinite(power)).toBe(true);
    });

    it('should handle fractional cooldown updates', () => {
      const skill: Skill = {
        id: 'test',
        name: 'Test',
        description: 'Test skill',
        type: 'Active',
        tags: ['Damage'],
        scaling: { basePower: 10, primaryStatMultiplier: 1, weaponDPSMultiplier: 1 },
        resourceType: 'Mana',
        resourceCost: 10,
        cooldown: 5,
        currentCooldown: 2.5,
        requiredLevel: 1
      };

      updateCooldowns([skill], 0.7);
      expect(skill.currentCooldown).toBeCloseTo(1.8, 1);
    });
  });
});

