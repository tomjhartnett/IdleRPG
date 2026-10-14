import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface FeatureUnlocks {
  bestiary: boolean;
  relics: boolean;
  skills: boolean;
  smithing: boolean;
  research: boolean;
  prestige: boolean;
  setMastery: boolean;
  awakening: boolean;
  paragon: boolean;
}

const FEATURE_KEYS: (keyof FeatureUnlocks)[] = [
  'bestiary', 'relics', 'skills', 'smithing', 'research', 'prestige', 'setMastery', 'awakening', 'paragon'
];

export interface FeatureUnlockLevel {
  feature: keyof FeatureUnlocks;
  level: number;
  name: string;
  description: string;
  icon: string;
}

@Injectable({
  providedIn: 'root'
})
export class FeatureUnlockService implements OnDestroy {
  /** Pending notification-dismiss timers, cleared on destroy so specs terminate. */
  private pendingTimers = new Set<any>();

  ngOnDestroy(): void {
    this.pendingTimers.forEach(t => clearTimeout(t));
    this.pendingTimers.clear();
  }

  private readonly UNLOCK_LEVELS: FeatureUnlockLevel[] = [
    { feature: 'bestiary', level: 10, name: 'Bestiary', description: 'Track your monster kills', icon: 'menu_book' },
    { feature: 'relics', level: 25, name: 'Relics', description: 'Powerful passive bonuses', icon: 'auto_awesome' },
    { feature: 'skills', level: 50, name: 'Skills', description: 'Spend skill points on your class', icon: 'psychology' },
    { feature: 'smithing', level: 100, name: 'Smithing', description: 'Upgrade your gear!', icon: 'construction' },
    { feature: 'research', level: 150, name: 'Research', description: 'Permanent upgrades', icon: 'science' },
    { feature: 'prestige', level: 200, name: 'Prestige', description: 'Ultimate power awaits!', icon: 'stars' },
    { feature: 'setMastery', level: 300, name: 'Set Mastery', description: 'Master your sets and find Ancient pieces', icon: 'diamond' },
    { feature: 'awakening', level: 400, name: 'Relic Awakening', description: 'Awaken your relics', icon: 'wb_twilight' },
    { feature: 'paragon', level: 800, name: 'Paragon', description: 'Endless prestige growth', icon: 'military_tech' }
  ];

  private unlocksSubject = new BehaviorSubject<FeatureUnlocks>(this.getDefaultUnlocks());
  private recentlyUnlockedSubject = new BehaviorSubject<FeatureUnlockLevel | null>(null);

  constructor() {
    this.loadUnlocks();
  }

  getUnlocks(): Observable<FeatureUnlocks> {
    return this.unlocksSubject.asObservable();
  }

  getRecentlyUnlocked(): Observable<FeatureUnlockLevel | null> {
    return this.recentlyUnlockedSubject.asObservable();
  }

  isUnlocked(feature: keyof FeatureUnlocks): boolean {
    return this.unlocksSubject.value[feature];
  }

  getUnlockLevel(feature: keyof FeatureUnlocks): number {
    const unlock = this.UNLOCK_LEVELS.find(u => u.feature === feature);
    return unlock ? unlock.level : 1;
  }

  getFeatureInfo(feature: keyof FeatureUnlocks): FeatureUnlockLevel | undefined {
    return this.UNLOCK_LEVELS.find(u => u.feature === feature);
  }

  checkAndUnlock(currentLevel: number): void {
    const unlocks = this.unlocksSubject.value;
    let anyUnlocked = false;

    for (const unlock of this.UNLOCK_LEVELS) {
      if (!unlocks[unlock.feature] && currentLevel >= unlock.level) {
        console.log(`🔓 Feature unlocked: ${unlock.name} at level ${currentLevel}`);
        unlocks[unlock.feature] = true;
        this.recentlyUnlockedSubject.next(unlock);
        anyUnlocked = true;

        // Clear the notification after 5 seconds
        const timer = setTimeout(() => {
          this.pendingTimers.delete(timer);
          if (this.recentlyUnlockedSubject.value?.feature === unlock.feature) {
            this.recentlyUnlockedSubject.next(null);
          }
        }, 5000);
        this.pendingTimers.add(timer);
      }
    }

    if (anyUnlocked) {
      this.unlocksSubject.next(unlocks);
      this.saveUnlocks();
    }
  }

  unlockAll(): void {
    this.unlocksSubject.next(this.makeUnlocks(true));
    this.saveUnlocks();
  }

  /** Unlock everything at or below the lifetime peak level without any notification. */
  syncToPeak(peakLevel: number): void {
    const unlocks = { ...this.unlocksSubject.value };
    let changed = false;
    for (const u of this.UNLOCK_LEVELS) {
      if (!unlocks[u.feature] && peakLevel >= u.level) {
        unlocks[u.feature] = true;
        changed = true;
      }
    }
    if (changed) {
      this.unlocksSubject.next(unlocks);
      this.saveUnlocks();
    }
  }

  resetUnlocks(): void {
    this.unlocksSubject.next(this.getDefaultUnlocks());
    this.recentlyUnlockedSubject.next(null);
    this.saveUnlocks();
  }

  private getDefaultUnlocks(): FeatureUnlocks {
    return this.makeUnlocks(false);
  }

  private makeUnlocks(value: boolean): FeatureUnlocks {
    const o: any = {};
    for (const k of FEATURE_KEYS) o[k] = value;
    return o as FeatureUnlocks;
  }

  /**
   * Unlocks are persisted as part of the per-slot save payload (see GameSaveService),
   * not in a global localStorage key - otherwise a new character would start with
   * the previous character's features already unlocked.
   */
  private loadUnlocks(): void {
    // Intentionally empty: state arrives via loadSaveData() when a slot loads.
  }

  private saveUnlocks(): void {
    // Intentionally empty: state is written by the slot autosave.
  }

  // Get save/load data
  getSaveData(): FeatureUnlocks {
    return { ...this.unlocksSubject.value };
  }

  /** Tolerates old saves: unknown keys (e.g. the retired 'sets') are dropped, missing keys default false. */
  loadSaveData(data: Partial<FeatureUnlocks> & Record<string, any>): void {
    const unlocks = this.getDefaultUnlocks();
    for (const k of FEATURE_KEYS) unlocks[k] = data?.[k] === true;
    this.unlocksSubject.next(unlocks);
    this.saveUnlocks();
  }
}

