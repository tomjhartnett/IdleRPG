import { TestBed } from '@angular/core/testing';
import { FeatureUnlockService } from './feature-unlock.service';

describe('FeatureUnlockService', () => {
  let service: FeatureUnlockService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(FeatureUnlockService);
    service.resetUnlocks(); // Ensure we start with all features locked
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start with all features locked', () => {
    const unlocks = service.getSaveData();
    expect(unlocks.smithing).toBe(false);
    expect(unlocks.relics).toBe(false);
    expect(unlocks.bestiary).toBe(false);
    expect(unlocks.sets).toBe(false);
    expect(unlocks.prestige).toBe(false);
  });

  it('should unlock smithing at level 5', () => {
    service.checkAndUnlock(5);
    expect(service.isUnlocked('smithing')).toBe(true);
  });

  it('should unlock relics at level 10', () => {
    service.checkAndUnlock(10);
    expect(service.isUnlocked('relics')).toBe(true);
    expect(service.isUnlocked('smithing')).toBe(true); // Should also unlock lower level features
  });

  it('should not unlock features below current level', () => {
    service.checkAndUnlock(3);
    expect(service.isUnlocked('smithing')).toBe(false);
  });

  it('should unlock all features when level is high enough', () => {
    service.checkAndUnlock(100);
    expect(service.isUnlocked('smithing')).toBe(true);
    expect(service.isUnlocked('relics')).toBe(true);
    expect(service.isUnlocked('bestiary')).toBe(true);
    expect(service.isUnlocked('research')).toBe(true);
    expect(service.isUnlocked('sets')).toBe(true);
    expect(service.isUnlocked('prestige')).toBe(true);
  });

  it('should get correct unlock level for each feature', () => {
    expect(service.getUnlockLevel('smithing')).toBe(5);
    expect(service.getUnlockLevel('relics')).toBe(10);
    expect(service.getUnlockLevel('bestiary')).toBe(15);
    expect(service.getUnlockLevel('research')).toBe(20);
    expect(service.getUnlockLevel('sets')).toBe(25);
    expect(service.getUnlockLevel('prestige')).toBe(50);
  });

  it('should get feature info', () => {
    const info = service.getFeatureInfo('smithing');
    expect(info).toBeDefined();
    expect(info?.name).toBe('Smithing');
    expect(info?.level).toBe(5);
    expect(info?.description).toContain('Upgrade');
  });

  it('should emit recently unlocked feature', (done) => {
    service.getRecentlyUnlocked().subscribe(unlock => {
      if (unlock) {
        expect(unlock.feature).toBe('smithing');
        expect(unlock.level).toBe(5);
        done();
      }
    });
    service.checkAndUnlock(5);
  });

  it('should save and load unlocks from localStorage', () => {
    service.checkAndUnlock(10);
    expect(service.isUnlocked('smithing')).toBe(true);
    expect(service.isUnlocked('relics')).toBe(true);

    // Save to localStorage
    const saveData = service.getSaveData();

    // Clear and create new service instance
    localStorage.clear();
    const newService = new FeatureUnlockService();

    // Load the saved data
    newService.loadSaveData(saveData);
    expect(newService.isUnlocked('smithing')).toBe(true);
    expect(newService.isUnlocked('relics')).toBe(true);
  });

  it('should unlock all features', () => {
    service.unlockAll();
    expect(service.isUnlocked('smithing')).toBe(true);
    expect(service.isUnlocked('relics')).toBe(true);
    expect(service.isUnlocked('bestiary')).toBe(true);
    expect(service.isUnlocked('research')).toBe(true);
    expect(service.isUnlocked('sets')).toBe(true);
    expect(service.isUnlocked('prestige')).toBe(true);
  });

  it('should reset unlocks', () => {
    service.unlockAll();
    service.resetUnlocks();
    expect(service.isUnlocked('smithing')).toBe(false);
    expect(service.isUnlocked('relics')).toBe(false);
  });

  it('should integrate with save data', () => {
    service.checkAndUnlock(15);
    const saveData = service.getSaveData();

    expect(saveData.smithing).toBe(true);
    expect(saveData.relics).toBe(true);
    expect(saveData.bestiary).toBe(true);
    expect(saveData.research).toBe(false);

    const newService = new FeatureUnlockService();
    newService.loadSaveData(saveData);
    expect(newService.isUnlocked('smithing')).toBe(true);
    expect(newService.isUnlocked('bestiary')).toBe(true);
    expect(newService.isUnlocked('research')).toBe(false);
  });

  it('should not unlock same feature twice', (done) => {
    // Use a fresh service instance
    const testService = TestBed.inject(FeatureUnlockService);
    testService.resetUnlocks();

    let unlockCount = 0;
    const subscription = testService.getRecentlyUnlocked().subscribe(unlock => {
      if (unlock && unlock.feature === 'smithing') {
        unlockCount++;
      }
    });

    testService.checkAndUnlock(5);
    testService.checkAndUnlock(5);
    testService.checkAndUnlock(5);

    // Give a small delay for async operations
    setTimeout(() => {
      expect(unlockCount).toBe(1);
      subscription.unsubscribe();
      done();
    }, 100);
  });
});

