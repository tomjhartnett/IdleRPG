import { fixedClock, FIXED_NOW } from '../testing/fixed-clock';
import {
  LoadoutData,
  SerializedLoadout,
  createEmptyLoadout,
  deepCopyItem,
  deepCopySkill,
  captureLoadout,
  applyLoadout,
  serializeLoadout,
  deserializeLoadout,
  validateLoadout,
  renameLoadout,
  isLoadoutEmpty,
  getLoadoutSummary,
  loadoutsEqual,
  migrateLoadoutV1toV2,
  MAX_LOADOUTS,
  DEFAULT_LOADOUT_NAMES
} from './loadout.model';
import { Weapon } from './item.model';
import { Skill } from './skill.model';

describe('Loadout System', () => {
  beforeEach(() => fixedClock.install());
  afterEach(() => fixedClock.uninstall());


  describe('createEmptyLoadout', () => {
    it('should create empty loadout with correct ID', () => {
      const loadout = createEmptyLoadout(0);
      expect(loadout.id).toBe(0);
      expect(loadout.gear.size).toBe(0);
      expect(loadout.skills.length).toBe(0);
      expect(loadout.equippedRelicId).toBeNull();
    });

    it('should use default name', () => {
      const loadout = createEmptyLoadout(1);
      expect(loadout.name).toBe(DEFAULT_LOADOUT_NAMES[1]);
    });

    it('should set timestamp', () => {
      const loadout = createEmptyLoadout(0);

      expect(loadout.lastModified).toBe(FIXED_NOW.getTime());
    });
  });

  describe('deepCopySkill', () => {
    it('should create independent copy', () => {
      const original = new Skill('Test', 'test_img', 5, 'Description', true);
      original.level = 5; // Set level after construction
      const copy = deepCopySkill(original);

      expect(copy.name).toBe(original.name);
      expect(copy.level).toBe(original.level);

      // Modify copy
      copy.level = 10;

      // Original unchanged
      expect(original.level).toBe(5);
    });
  });

  describe('captureLoadout', () => {
    it('should capture current gear', () => {
      const gear = new Map();
      const weapon = new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic');
      gear.set('Main Hand', weapon);

      const loadout = captureLoadout(0, gear, [], null);

      expect(loadout.gear.size).toBe(1);
      expect(loadout.gear.get('Main Hand')?.name).toBe('Sword');
    });

    it('should deep copy gear (no references)', () => {
      const gear = new Map();
      const weapon = new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic');
      gear.set('Main Hand', weapon);

      const loadout = captureLoadout(0, gear, [], null);
      const captured = loadout.gear.get('Main Hand') as Weapon;

      // Modify original
      weapon.level = 99;

      // Captured unchanged
      expect(captured.level).toBe(10);
    });

    it('should capture skills', () => {
      const skills = [
        new Skill('Fireball', 'fireball', 3, 'Fire damage', true),
        new Skill('Ice Block', 'ice', 5, 'Defense', false)
      ];
      skills[0].level = 3;
      skills[1].level = 5;

      const loadout = captureLoadout(0, new Map(), skills, null);

      expect(loadout.skills.length).toBe(2);
      expect(loadout.skills[0].level).toBe(3);
      expect(loadout.skills[1].level).toBe(5);
    });

    it('should capture relic ID', () => {
      const loadout = captureLoadout(0, new Map(), [], 'relic_fire');
      expect(loadout.equippedRelicId).toBe('relic_fire');
    });

    it('should accept custom name', () => {
      const loadout = captureLoadout(0, new Map(), [], null, 'PvP Build');
      expect(loadout.name).toBe('PvP Build');
    });
  });

  describe('applyLoadout', () => {
    it('should clear existing gear', () => {
      const playerGear = new Map();
      const oldWeapon = new Weapon('Old', 'Main Hand', 'old.jpg', 5, 10, 1.0, 10, 15, 1.5, 'Sword', 5, [], [], 'Common');
      playerGear.set('Main Hand', oldWeapon);

      const emptyLoadout = createEmptyLoadout(0);

      applyLoadout(emptyLoadout, playerGear, [], () => {});

      expect(playerGear.size).toBe(0);
    });

    it('should apply loadout gear', () => {
      const playerGear = new Map();

      const loadoutGear = new Map();
      const weapon = new Weapon('New', 'Main Hand', 'new.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic');
      loadoutGear.set('Main Hand', weapon);

      const loadout: LoadoutData = {
        id: 0,
        name: 'Test',
        gear: loadoutGear,
        skills: [],
        equippedRelicId: null,
        lastModified: Date.now()
      };

      applyLoadout(loadout, playerGear, [], () => {});

      expect(playerGear.size).toBe(1);
      expect(playerGear.get('Main Hand')?.name).toBe('New');
    });

    it('should apply skill levels', () => {
      const playerSkills = [
        new Skill('Skill1', 'img1', 1, 'Desc', false),
        new Skill('Skill2', 'img2', 1, 'Desc', false)
      ];

      const loadoutSkills = [
        new Skill('Skill1', 'img1', 5, 'Desc', false),
        new Skill('Skill2', 'img2', 3, 'Desc', false)
      ];
      loadoutSkills[0].level = 5;
      loadoutSkills[1].level = 3;

      const loadout: LoadoutData = {
        id: 0,
        name: 'Test',
        gear: new Map(),
        skills: loadoutSkills,
        equippedRelicId: null,
        lastModified: Date.now()
      };

      applyLoadout(loadout, new Map(), playerSkills, () => {});

      expect(playerSkills[0].level).toBe(5);
      expect(playerSkills[1].level).toBe(3);
    });

    it('should call equip relic callback', () => {
      let calledWith: string | null = 'not_called';

      const loadout: LoadoutData = {
        id: 0,
        name: 'Test',
        gear: new Map(),
        skills: [],
        equippedRelicId: 'relic_123',
        lastModified: Date.now()
      };

      applyLoadout(loadout, new Map(), [], (id) => { calledWith = id; });

      expect(calledWith).toBe('relic_123');
    });
  });

  describe('serializeLoadout / deserializeLoadout', () => {
    it('should serialize and deserialize correctly', () => {
      const gear = new Map();
      const weapon = new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic');
      gear.set('Main Hand', weapon);

      const skills = [new Skill('Test', 'test', 3, 'Desc', false)];

      const original = captureLoadout(0, gear, skills, 'relic_1', 'Custom');

      const serialized = serializeLoadout(original);
      const deserialized = deserializeLoadout(serialized);

      expect(deserialized.id).toBe(original.id);
      expect(deserialized.name).toBe(original.name);
      expect(deserialized.equippedRelicId).toBe(original.equippedRelicId);
      expect(deserialized.gear.size).toBe(1);
      expect(deserialized.skills.length).toBe(1);
    });

    it('should handle null items', () => {
      const gear = new Map();
      gear.set('Main Hand', null);

      const loadout = captureLoadout(0, gear, [], null);
      const serialized = serializeLoadout(loadout);
      const deserialized = deserializeLoadout(serialized);

      expect(deserialized.gear.get('Main Hand')).toBeNull();
    });
  });

  describe('validateLoadout', () => {
    it('should pass for valid loadout', () => {
      const loadout = createEmptyLoadout(0);
      const result = validateLoadout(loadout);

      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should fail for invalid ID', () => {
      const loadout = createEmptyLoadout(0);
      loadout.id = -1;

      const result = validateLoadout(loadout);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid loadout ID'))).toBe(true);
    });

    it('should fail for ID >= MAX_LOADOUTS', () => {
      const loadout = createEmptyLoadout(0);
      loadout.id = MAX_LOADOUTS;

      const result = validateLoadout(loadout);
      expect(result.valid).toBe(false);
    });

    it('should fail for empty name', () => {
      const loadout = createEmptyLoadout(0);
      loadout.name = '';

      const result = validateLoadout(loadout);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('empty'))).toBe(true);
    });

    it('should fail for name too long', () => {
      const loadout = createEmptyLoadout(0);
      loadout.name = 'a'.repeat(51);

      const result = validateLoadout(loadout);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('too long'))).toBe(true);
    });

    it('should fail for invalid timestamp', () => {
      const loadout = createEmptyLoadout(0);
      loadout.lastModified = -1;

      const result = validateLoadout(loadout);
      expect(result.valid).toBe(false);
    });

    it('should fail for future timestamp', () => {
      const loadout = createEmptyLoadout(0);
      loadout.lastModified = Date.now() + 10000;

      const result = validateLoadout(loadout);
      expect(result.valid).toBe(false);
    });
  });

  describe('renameLoadout', () => {
    it('should update name and timestamp', () => {
      const loadout = createEmptyLoadout(0);
      const oldTime = loadout.lastModified;

      // Wait a tiny bit
      setTimeout(() => {
        renameLoadout(loadout, 'New Name');

        expect(loadout.name).toBe('New Name');
        expect(loadout.lastModified).toBeGreaterThan(oldTime);
      }, 10);
    });

    it('should throw for name too long', () => {
      const loadout = createEmptyLoadout(0);

      expect(() => renameLoadout(loadout, 'a'.repeat(51)))
        .toThrow(jasmine.objectContaining({ message: jasmine.stringContaining('too long') }));
    });

    it('should throw for empty name', () => {
      const loadout = createEmptyLoadout(0);

      expect(() => renameLoadout(loadout, ''))
        .toThrow(jasmine.objectContaining({ message: jasmine.stringContaining('cannot be empty') }));
    });
  });

  describe('isLoadoutEmpty', () => {
    it('should return true for empty loadout', () => {
      const loadout = createEmptyLoadout(0);
      expect(isLoadoutEmpty(loadout)).toBe(true);
    });

    it('should return false when gear present', () => {
      const gear = new Map();
      const weapon = new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic');
      gear.set('Main Hand', weapon);

      const loadout = captureLoadout(0, gear, [], null);
      expect(isLoadoutEmpty(loadout)).toBe(false);
    });

    it('should ignore skills when checking emptiness', () => {
      const skills = [new Skill('Test', 'test', 5, 'Desc', false)];
      const loadout = captureLoadout(0, new Map(), skills, null);

      expect(isLoadoutEmpty(loadout)).toBe(true); // Still empty (no gear)
    });
  });

  describe('getLoadoutSummary', () => {
    it('should count gear correctly', () => {
      const gear = new Map();
      gear.set('Main Hand', new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic'));
      gear.set('Head', new Weapon('Helmet', 'Head', 'helm.jpg', 5, 10, 1.0, 10, 15, 1.5, 'Sword', 5, [], [], 'Rare'));

      const loadout = captureLoadout(0, gear, [], null);
      const summary = getLoadoutSummary(loadout);

      expect(summary.gearCount).toBe(2);
    });

    it('should sum skill levels', () => {
      const skills = [
        new Skill('Skill1', 'img', 3, 'Desc', false),
        new Skill('Skill2', 'img', 5, 'Desc', false),
        new Skill('Skill3', 'img', 2, 'Desc', false)
      ];
      skills[0].level = 3;
      skills[1].level = 5;
      skills[2].level = 2;

      const loadout = captureLoadout(0, new Map(), skills, null);
      const summary = getLoadoutSummary(loadout);

      expect(summary.totalSkillLevels).toBe(10);
    });

    it('should detect relic', () => {
      const loadout = captureLoadout(0, new Map(), [], 'relic_1');
      const summary = getLoadoutSummary(loadout);

      expect(summary.hasRelic).toBe(true);
    });

    it('should detect empty loadout', () => {
      const loadout = createEmptyLoadout(0);
      const summary = getLoadoutSummary(loadout);

      expect(summary.isEmpty).toBe(true);
    });
  });

  describe('loadoutsEqual', () => {
    it('should return true for identical loadouts', () => {
      const gear = new Map();
      gear.set('Main Hand', new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic'));

      const skills = [new Skill('Test', 'test', 3, 'Desc', false)];

      const loadout1 = captureLoadout(0, gear, skills, 'relic_1');
      const loadout2 = captureLoadout(1, gear, skills, 'relic_1');

      expect(loadoutsEqual(loadout1, loadout2)).toBe(true);
    });

    it('should return false for different gear', () => {
      const gear1 = new Map();
      gear1.set('Main Hand', new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic'));

      const gear2 = new Map();
      gear2.set('Main Hand', new Weapon('Axe', 'Main Hand', 'axe.jpg', 15, 25, 1.2, 20, 30, 1.8, 'Mace', 10, [], [], 'Epic'));

      const loadout1 = captureLoadout(0, gear1, [], null);
      const loadout2 = captureLoadout(1, gear2, [], null);

      expect(loadoutsEqual(loadout1, loadout2)).toBe(false);
    });

    it('should return false for different skills', () => {
      const skills1 = [new Skill('Test', 'test', 3, 'Desc', false)];
      skills1[0].level = 3;
      const skills2 = [new Skill('Test', 'test', 5, 'Desc', false)];
      skills2[0].level = 5;

      const loadout1 = captureLoadout(0, new Map(), skills1, null);
      const loadout2 = captureLoadout(1, new Map(), skills2, null);

      expect(loadoutsEqual(loadout1, loadout2)).toBe(false);
    });

    it('should return false for different relics', () => {
      const loadout1 = captureLoadout(0, new Map(), [], 'relic_1');
      const loadout2 = captureLoadout(1, new Map(), [], 'relic_2');

      expect(loadoutsEqual(loadout1, loadout2)).toBe(false);
    });
  });

  describe('migrateLoadoutV1toV2', () => {
    it('should handle missing fields', () => {
      const oldData = { id: 0 };
      const migrated = migrateLoadoutV1toV2(oldData);

      expect(migrated.id).toBe(0);
      expect(migrated.name).toBeDefined();
      expect(migrated.gear).toBeDefined();
      expect(migrated.skills).toBeDefined();
    });

    it('should preserve existing fields', () => {
      const oldData = {
        id: 1,
        name: 'Old Loadout',
        gear: [],
        skills: [],
        equippedRelicId: 'relic_old',
        lastModified: 12345
      };

      const migrated = migrateLoadoutV1toV2(oldData);

      expect(migrated.id).toBe(1);
      expect(migrated.name).toBe('Old Loadout');
      expect(migrated.equippedRelicId).toBe('relic_old');
      expect(migrated.lastModified).toBe(12345);
    });
  });

  describe('Integration scenarios', () => {
    it('should handle full save/load/apply cycle', () => {
      // Create loadout with gear and skills
      const gear = new Map();
      gear.set('Main Hand', new Weapon('Sword', 'Main Hand', 'sword.jpg', 10, 20, 1.5, 15, 25, 2.0, 'Sword', 10, [], [], 'Epic'));

      const skills = [
        new Skill('Skill1', 'img', 3, 'Desc', false),
        new Skill('Skill2', 'img', 5, 'Desc', false)
      ];
      skills[0].level = 3;
      skills[1].level = 5;

      const loadout = captureLoadout(0, gear, skills, 'relic_fire', 'DPS Build');

      // Serialize
      const serialized = serializeLoadout(loadout);

      // Deserialize
      const deserialized = deserializeLoadout(serialized);

      // Apply to new player state
      const playerGear = new Map();
      const playerSkills = [
        new Skill('Skill1', 'img', 1, 'Desc', false),
        new Skill('Skill2', 'img', 1, 'Desc', false)
      ];
      let equippedRelic: string | null = null;

      applyLoadout(deserialized, playerGear, playerSkills, (id) => { equippedRelic = id; });

      // Verify
      expect(playerGear.size).toBe(1);
      expect(playerSkills[0].level).toBe(3);
      expect(playerSkills[1].level).toBe(5);
      expect(equippedRelic).not.toBeNull();
      if (equippedRelic) {
        expect(equippedRelic).toBe('relic_fire');
      }
    });
  });
});

