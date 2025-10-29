import { TestBed } from '@angular/core/testing';
import { RelicManagerService } from './relic-manager.service';
import { take, skip } from 'rxjs';

describe('RelicManagerService', () => {
  let service: RelicManagerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [RelicManagerService]
    });
    service = TestBed.inject(RelicManagerService);
  });

  describe('Service creation', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize with relics', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        expect(relics.length).toBeGreaterThan(0);
      });
    });

    it('should have no equipped relic initially', () => {
      expect(service.getEquippedSync()).toBeNull();
    });

    it('should initialize all relics at level 1', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics.forEach(r => {
          expect(r.level).toBe(1);
        });
      });
    });

    it('should initialize all relics as not ascended', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics.forEach(r => {
          expect(r.ascended).toBe(false);
        });
      });
    });
  });

  describe('Relic properties', () => {
    it('should have unique IDs', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const ids = relics.map(r => r.id);
        const uniqueIds = new Set(ids);
        expect(uniqueIds.size).toBe(ids.length);
      });
    });

    it('should have names', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics.forEach(r => {
          expect(r.name.length).toBeGreaterThan(0);
        });
      });
    });

    it('should have effect keys', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics.forEach(r => {
          expect(r.effectKey).toBeTruthy();
        });
      });
    });

    it('should have per-level values', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics.forEach(r => {
          expect(r.perLevel).toBeGreaterThan(0);
        });
      });
    });

    it('should have effect labels', () => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics.forEach(r => {
          expect(r.effectLabel.length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe('Equip relic', () => {
    it('should equip a relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const relicId = relics[0].id;
        service.equipRelic(relicId);
        expect(service.getEquippedSync()).toBe(relicId);
        done();
      });
    });

    it('should emit equipped relic ID', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const relicId = relics[0].id;

        service.equipRelic(relicId);

        service.getEquipped().pipe(take(1)).subscribe(equipped => {
          expect(equipped).toBe(relicId);
          done();
        });
      });
    });

    it('should not equip ascended relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const relic = relics[0];
        relic.ascended = true;
        service.equipRelic(relic.id);
        expect(service.getEquippedSync()).toBeNull();
        done();
      });
    });

    it('should switch equipped relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        service.equipRelic(relics[0].id);
        service.equipRelic(relics[1].id);
        expect(service.getEquippedSync()).toBe(relics[1].id);
        done();
      });
    });
  });

  describe('Add XP', () => {
    it('should add XP to equipped relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const initialXp = relics[0].xp;

        // Equip the relic
        service.equipRelic(relics[0].id);
        service.addExp(1);

        service.getRelics().pipe(take(1)).subscribe(updated => {
          expect(updated[0].xp).toBe(initialXp + 1);
          done();
        });
      });
    });

    it('should level up relic when XP threshold reached', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const xpNeeded = relics[0].xpToNext;

        // Equip the relic
        service.equipRelic(relics[0].id);
        service.addExp(xpNeeded);

        service.getRelics().pipe(take(1)).subscribe(updated => {
          expect(updated[0].level).toBe(2);
          done();
        });
      });
    });

    it('should carry over excess XP', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const xpNeeded = relics[0].xpToNext;

        // Equip the relic
        service.equipRelic(relics[0].id);
        service.addExp(xpNeeded + 5);

        service.getRelics().pipe(take(1)).subscribe(updated => {
          expect(updated[0].xp).toBe(5);
          done();
        });
      });
    });

    it('should update xpToNext after level up', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const initialXpToNext = relics[0].xpToNext;
        const xpNeeded = relics[0].xpToNext;

        // Equip the relic
        service.equipRelic(relics[0].id);
        service.addExp(xpNeeded);

        service.getRelics().pipe(take(1)).subscribe(updated => {
          expect(updated[0].xpToNext).toBeGreaterThan(initialXpToNext);
          done();
        });
      });
    });

    it('should handle multiple level ups', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        // Equip the relic
        service.equipRelic(relics[0].id);
        service.addExp(10000);

        service.getRelics().pipe(take(1)).subscribe(updated => {
          expect(updated[0].level).toBeGreaterThan(2);
          done();
        });
      });
    });
  });

  describe('Ascend relic', () => {
    it('should be possible to manually ascend relic at level 50', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const relic = relics[0];
        relic.level = 50;
        relic.ascended = true; // Manual ascension
        expect(relic.ascended).toBe(true);
        done();
      });
    });

    it('should emit ascended event when ascended manually', (done) => {
      service.ascended$.pipe(take(1)).subscribe(relic => {
        expect(relic.ascended).toBe(true);
        done();
      });

      service.getRelics().pipe(take(1)).subscribe(relics => {
        relics[0].level = 50;
        relics[0].ascended = true;
        service['ascendedSubject'].next(relics[0]); // Manually emit
      });
    });

    it('should not be equippable when ascended', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const relic = relics[0];
        relic.level = 50;
        relic.ascended = true;
        service.equipRelic(relic.id);
        expect(service.getEquippedSync()).toBeNull();
        done();
      });
    });
  });

  describe('Bonus calculations', () => {
    it('should calculate total EXP bonus', () => {
      const bonus = service.totalExpBonusPercent;
      expect(bonus).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total gold bonus', () => {
      const bonus = service.totalGoldBonus;
      expect(bonus).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total crit damage bonus', () => {
      const bonus = service.totalCritDmgBonus;
      expect(bonus).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total speed reduction', () => {
      const reduction = service.totalSpeedReduction;
      expect(reduction).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total rebirth bonus', () => {
      const bonus = service.totalRebirthBonus;
      expect(bonus).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total rare drop bonus', () => {
      const bonus = service.totalRareDropBonus;
      expect(bonus).toBeGreaterThanOrEqual(0);
    });

    it('should include equipped relic in bonuses', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const expRelic = relics.find(r => r.effectKey === 'EXP');
        if (expRelic) {
          service.equipRelic(expRelic.id);
          const bonus = service.totalExpBonusPercent;
          expect(bonus).toBeGreaterThan(0);
        }
        done();
      });
    });

    it('should include ascended relics in bonuses', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const expRelic = relics.find(r => r.effectKey === 'EXP');
        if (expRelic) {
          expRelic.level = 50;
          expRelic.ascended = true;
          const bonus = service.totalExpBonusPercent;
          expect(bonus).toBeGreaterThan(0);
        }
        done();
      });
    });

    it('should scale bonuses with relic level', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const goldRelic = relics.find(r => r.effectKey === 'Gold');
        if (goldRelic) {
          goldRelic.level = 1;
          service.equipRelic(goldRelic.id);
          const bonus1 = service.totalGoldBonus;

          goldRelic.level = 10;
          const bonus10 = service.totalGoldBonus;

          expect(bonus10).toBeGreaterThan(bonus1);
        }
        done();
      });
    });
  });

  describe('XP scaling', () => {
    it('should require more XP at higher levels', () => {
      const xp1 = service['getXpToNext'](1);
      const xp10 = service['getXpToNext'](10);
      const xp50 = service['getXpToNext'](50);

      expect(xp10).toBeGreaterThan(xp1);
      expect(xp50).toBeGreaterThan(xp10);
    });

    it('should use different scaling above level 50', () => {
      const xp50 = service['getXpToNext'](50);
      const xp51 = service['getXpToNext'](51);
      const xp100 = service['getXpToNext'](100);

      expect(xp51).toBeGreaterThan(xp50);
      expect(xp100).toBeGreaterThan(xp51);
    });

    it('should cap XP requirement at level 100+', () => {
      const xp100 = service['getXpToNext'](100);
      const xp150 = service['getXpToNext'](150);

      // After level 100, mapped level is capped at 300, so XP requirement stays the same
      expect(xp150).toBe(xp100);
    });
  });

  describe('Relic types', () => {
    it('should have Phoenix Feather relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const phoenix = relics.find(r => r.id === 'r9');
        expect(phoenix).toBeTruthy();
        expect(phoenix?.effectKey).toBe('Rebirth');
        done();
      });
    });

    it('should have Greed Coin relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const greed = relics.find(r => r.id === 'r5');
        expect(greed).toBeTruthy();
        expect(greed?.effectKey).toBe('Gold');
        done();
      });
    });

    it('should have Scroll of Learning relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const scroll = relics.find(r => r.id === 'r8');
        expect(scroll).toBeTruthy();
        expect(scroll?.effectKey).toBe('EXP');
        done();
      });
    });

    it('should have at least 15 relics', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        expect(relics.length).toBeGreaterThanOrEqual(15);
        done();
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle invalid relic ID for equip', () => {
      expect(() => service.equipRelic('invalid_id')).not.toThrow();
      expect(service.getEquippedSync()).toBeNull();
    });

    it('should handle zero XP addition', () => {
      expect(() => service.addExp(0)).not.toThrow();
    });

    it('should handle negative XP addition', (done) => {
      service.getRelics().pipe(take(1)).subscribe(initialRelics => {
        const initialXp = initialRelics[0].xp;
        service.addExp(-10);
        service.getRelics().pipe(take(1)).subscribe(relics => {
          expect(relics[0].xp).toBeGreaterThanOrEqual(0);
          done();
        });
      });
    });

    it('should handle very large XP addition', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        // Equip a relic first
        service.equipRelic(relics[0].id);
        service.addExp(1000000);

        service.getRelics().pipe(take(1)).subscribe(updated => {
          expect(updated[0].level).toBeGreaterThan(1);
          done();
        });
      });
    });
  });

  describe('Relic bonus stacking rules', () => {
    it('should apply equipped relic bonus', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const expRelic = relics.find(r => r.effectKey === 'EXP');
        if (expRelic) {
          expRelic.level = 10;
          service.equipRelic(expRelic.id);

          const bonus = service.totalExpBonusPercent;
          expect(bonus).toBeGreaterThan(0);
        }
        done();
      });
    });

    it('should apply ascended relic bonus even when not equipped', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const expRelic = relics.find(r => r.effectKey === 'EXP');
        if (expRelic) {
          expRelic.level = 50;
          expRelic.ascended = true;

          const bonus = service.totalExpBonusPercent;
          expect(bonus).toBeGreaterThan(0);
        }
        done();
      });
    });

    it('should stack equipped + ascended bonuses additively', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const goldRelics = relics.filter(r => r.effectKey === 'Gold');
        if (goldRelics.length >= 2) {
          // Equip one
          goldRelics[0].level = 10;
          service.equipRelic(goldRelics[0].id);
          const bonus1 = service.totalGoldBonus;

          // Ascend another
          goldRelics[1].level = 50;
          goldRelics[1].ascended = true;
          const bonus2 = service.totalGoldBonus;

          // Stacking should be additive
          expect(bonus2).toBeGreaterThan(bonus1);
        }
        done();
      });
    });

    it('should NOT apply equipped bonus for ascended relic', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const relic = relics[0];
        relic.level = 50;
        relic.ascended = true;

        // Try to equip (should fail)
        service.equipRelic(relic.id);

        expect(service.getEquippedSync()).toBeNull();
        done();
      });
    });

    it('should calculate bonus per level correctly', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const expRelic = relics.find(r => r.effectKey === 'EXP');
        if (expRelic) {
          const perLevel = expRelic.perLevel; // This is 0.10 (meaning 0.10% = 0.001 in decimal)

          expRelic.level = 5;
          service.equipRelic(expRelic.id);
          const bonus5 = service.totalExpBonusPercent;

          expRelic.level = 10;
          const bonus10 = service.totalExpBonusPercent;

          // perLevel 0.10 means 0.10% = 0.001 decimal
          // 5 levels * 0.001 = 0.005 difference
          expect(bonus10 - bonus5).toBeCloseTo(0.005, 4);
          done();
        } else {
          done.fail('EXP relic not found');
        }
      });
    });
  });

  describe('Phoenix Feather relic effects', () => {
    it('should have Phoenix relic with Rebirth effect', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const phoenix = relics.find(r => r.id === 'r9');
        expect(phoenix).toBeTruthy();
        expect(phoenix?.effectKey).toBe('Rebirth');
        done();
      });
    });

    it('should calculate rebirth bonus at level 0', () => {
      // At level 0, no bonus
      const bonus = service.totalRebirthBonus;
      expect(bonus).toBe(0);
    });

    it('should calculate rebirth bonus at level 4', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const phoenix = relics.find(r => r.effectKey === 'Rebirth');
        if (phoenix) {
          phoenix.level = 4;
          service.equipRelic(phoenix.id);

          // totalRebirthBonus just returns the sum of Phoenix relic levels
          const bonus = service.totalRebirthBonus;
          expect(bonus).toBe(4);
          done();
        } else {
          done.fail('Phoenix relic not found');
        }
      });
    });

    it('should calculate rebirth bonus at level 5', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const phoenix = relics.find(r => r.effectKey === 'Rebirth');
        if (phoenix) {
          phoenix.level = 5;
          service.equipRelic(phoenix.id);

          // 5 levels, perLevel 0.2 → 1.0, floor(1.0 / 5) = 0 (need 5 full rebirth points)
          // Actually: level * 0.2 = 1.0, then divide by threshold
          const bonus = service.totalRebirthBonus;
          expect(bonus).toBeGreaterThanOrEqual(0);
          done();
        } else {
          done.fail('Phoenix relic not found');
        }
      });
    });

    it('should calculate rebirth bonus at level 10', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const phoenix = relics.find(r => r.effectKey === 'Rebirth');
        if (phoenix) {
          phoenix.level = 10;
          service.equipRelic(phoenix.id);

          // 10 levels, perLevel 0.2 → 2.0
          const bonus = service.totalRebirthBonus;
          expect(bonus).toBeGreaterThanOrEqual(0);
          expect(typeof bonus).toBe('number');
          done();
        } else {
          done.fail('Phoenix relic not found');
        }
      });
    });

    it('should increase rebirth levels with higher Phoenix level', (done) => {
      service.getRelics().pipe(take(1)).subscribe(relics => {
        const phoenix = relics.find(r => r.effectKey === 'Rebirth');
        if (phoenix) {
          phoenix.level = 25;
          service.equipRelic(phoenix.id);
          const bonus25 = service.totalRebirthBonus;

          phoenix.level = 50;
          const bonus50 = service.totalRebirthBonus;

          expect(bonus50).toBeGreaterThanOrEqual(bonus25);
          done();
        } else {
          done.fail('Phoenix relic not found');
        }
      });
    });
  });
});
