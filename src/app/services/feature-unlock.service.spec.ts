import { TestBed, fakeAsync, tick } from '@angular/core/testing';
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
      bestiary: 10, relics: 25, skills: 50, smithing: 50, research: 100,
      prestige: 200, setMastery: 300, awakening: 350, paragon: 800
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
    service.checkAndUnlock(49);
    expect(service.isUnlocked('skills')).toBe(false);
    expect(service.isUnlocked('smithing')).toBe(false);
    service.checkAndUnlock(50);
    expect(service.isUnlocked('skills')).toBe(true);
    expect(service.isUnlocked('smithing')).toBe(true);
    expect(service.isUnlocked('research')).toBe(false);
  });

  it('unlocks research at level 100 and not at 99', () => {
    service.checkAndUnlock(99);
    expect(service.isUnlocked('research')).toBe(false);
    service.checkAndUnlock(100);
    expect(service.isUnlocked('research')).toBe(true);
    expect(service.isUnlocked('prestige')).toBe(false);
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

  describe('first-time dismissal', () => {
    it('keeps the first notification until dismissed, then auto-hides later ones', fakeAsync(() => {
      service.checkAndUnlock(10);
      tick(6000);
      let cur: FeatureUnlockLevel | null = null;
      service.getRecentlyUnlocked().subscribe(u => cur = u).unsubscribe();
      expect(cur).not.toBeNull();
      expect(cur!.location).toBeTruthy();
      service.markDismissed();
      expect(service.hasDismissedBefore()).toBe(true);
      service.checkAndUnlock(25);
      tick(6000);
      service.getRecentlyUnlocked().subscribe(u => cur = u).unsubscribe();
      expect(cur).toBeNull();
    }));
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
      for (const k of ['bestiary', 'relics', 'skills', 'smithing', 'research', 'prestige', 'setMastery', 'awakening'] as const) {
        expect(service.isUnlocked(k)).toBe(true);
      }
      expect(service.isUnlocked('paragon')).toBe(false);
      expect(seen.filter(u => u !== null).length).toBe(0);
      expect(service.getSaveData().paragon).toBe(false);
      sub.unsubscribe();
    });

    it('a flag true in the save stays true even above the peak', () => {
      service.loadSaveData({ paragon: true });
      service.syncToPeak(10);
      expect(service.isUnlocked('paragon')).toBe(true);
      expect(service.isUnlocked('bestiary')).toBe(true);
      expect(service.isUnlocked('relics')).toBe(false);
    });

    it('awakening unlocks with a notification when the run later reaches 350', () => {
      service.syncToPeak(340);
      const seen: string[] = [];
      const sub = service.getRecentlyUnlocked().subscribe(u => { if (u) seen.push(u.feature); });
      service.checkAndUnlock(350);
      expect(seen).toEqual(['awakening']);
      sub.unsubscribe();
    });
  });
});
