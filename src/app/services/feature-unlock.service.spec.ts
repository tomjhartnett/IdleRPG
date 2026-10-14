import { TestBed } from '@angular/core/testing';
import { FeatureUnlockService, FeatureUnlockLevel } from './feature-unlock.service';

describe('FeatureUnlockService', () => {
  let service: FeatureUnlockService;
  const ALL = ['bestiary', 'relics', 'skills', 'smithing', 'research', 'prestige', 'setMastery', 'awakening', 'paragon'] as const;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(FeatureUnlockService);
    service.resetUnlocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('starts with every feature locked and no sets flag', () => {
    const unlocks: any = service.getSaveData();
    expect(Object.keys(unlocks).sort()).toEqual([...ALL].sort());
    for (const k of ALL) expect(unlocks[k]).toBe(false);
  });

  it('exposes the confirmed ladder levels', () => {
    const expected: Record<string, number> = {
      bestiary: 10, relics: 25, skills: 50, smithing: 100, research: 150,
      prestige: 200, setMastery: 300, awakening: 400, paragon: 800
    };
    for (const k of ALL) expect(service.getUnlockLevel(k)).toBe(expected[k]);
    expect(service.getFeatureInfo('setMastery')?.name).toBe('Set Mastery');
    expect(service.getFeatureInfo('awakening')?.name).toBe('Relic Awakening');
  });

  it('unlocks in order as the level rises', () => {
    service.checkAndUnlock(9);
    expect(service.isUnlocked('bestiary')).toBe(false);
    service.checkAndUnlock(10);
    expect(service.isUnlocked('bestiary')).toBe(true);
    expect(service.isUnlocked('relics')).toBe(false);
    service.checkAndUnlock(99);
    expect(service.isUnlocked('skills')).toBe(true);
    expect(service.isUnlocked('smithing')).toBe(false);
    service.checkAndUnlock(100);
    expect(service.isUnlocked('smithing')).toBe(true);
  });

  it('unlocks everything at level 800', () => {
    service.checkAndUnlock(800);
    for (const k of ALL) expect(service.isUnlocked(k)).toBe(true);
  });

  it('announces a freshly unlocked feature', (done) => {
    service.getRecentlyUnlocked().subscribe(unlock => {
      if (unlock) {
        expect(unlock.feature).toBe('bestiary');
        expect(unlock.level).toBe(10);
        done();
      }
    });
    service.checkAndUnlock(10);
  });

  it('unlockAll covers every key and reset clears them', () => {
    service.unlockAll();
    for (const k of ALL) expect(service.isUnlocked(k)).toBe(true);
    service.resetUnlocks();
    for (const k of ALL) expect(service.isUnlocked(k)).toBe(false);
  });

  it('round-trips save data', () => {
    service.checkAndUnlock(100);
    const saveData = service.getSaveData();
    const other = new FeatureUnlockService();
    other.loadSaveData(saveData);
    expect(other.isUnlocked('smithing')).toBe(true);
    expect(other.isUnlocked('research')).toBe(false);
    other.ngOnDestroy();
  });

  it('does not announce the same feature twice', (done) => {
    let count = 0;
    const sub = service.getRecentlyUnlocked().subscribe(u => { if (u?.feature === 'bestiary') count++; });
    service.checkAndUnlock(10);
    service.checkAndUnlock(10);
    service.checkAndUnlock(10);
    setTimeout(() => { expect(count).toBe(1); sub.unsubscribe(); done(); }, 50);
  });

  describe('save migration (old save, peak 380)', () => {
    it('keeps old flags, drops "sets", syncs silently up to the peak', () => {
      const seen: (FeatureUnlockLevel | null)[] = [];
      const sub = service.getRecentlyUnlocked().subscribe(u => seen.push(u));
      seen.length = 0;

      service.loadSaveData({ smithing: true, relics: false, bestiary: false, research: false, sets: true, prestige: false } as any);
      expect((service.getSaveData() as any).sets).toBeUndefined();
      expect(service.isUnlocked('smithing')).toBe(true);
      expect(service.isUnlocked('skills')).toBe(false); // missing key defaults false

      service.syncToPeak(380);
      for (const k of ['bestiary', 'relics', 'skills', 'smithing', 'research', 'prestige', 'setMastery'] as const) {
        expect(service.isUnlocked(k)).toBe(true);
      }
      expect(service.isUnlocked('awakening')).toBe(false);
      expect(service.isUnlocked('paragon')).toBe(false);
      expect(seen.filter(u => u !== null).length).toBe(0);
      expect(service.getSaveData().awakening).toBe(false);
      sub.unsubscribe();
    });

    it('a flag true in the save stays true even above the peak', () => {
      service.loadSaveData({ paragon: true });
      service.syncToPeak(10);
      expect(service.isUnlocked('paragon')).toBe(true);
      expect(service.isUnlocked('bestiary')).toBe(true);
      expect(service.isUnlocked('relics')).toBe(false);
    });

    it('awakening unlocks with a notification when the run later reaches 400', () => {
      service.syncToPeak(380);
      const seen: string[] = [];
      const sub = service.getRecentlyUnlocked().subscribe(u => { if (u) seen.push(u.feature); });
      service.checkAndUnlock(400);
      expect(seen).toEqual(['awakening']);
      sub.unsubscribe();
    });
  });
});
