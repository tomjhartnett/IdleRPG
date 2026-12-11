import { Injectable, OnDestroy } from '@angular/core';
import { devLog } from './dev-log';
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

const DISMISSED_KEY = 'idlerpg_unlock_notice_dismissed';

export interface FeatureUnlockLevel {
  feature: keyof FeatureUnlocks;
  level: number;
  name: string;
  description: string;
  icon: string;
  /** Where the new feature appears in the UI, shown in the unlock notification. */
  location?: string;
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
    { feature: 'bestiary', level: 10, name: 'Bestiary', description: 'Track your monster kills', icon: 'menu_book', location: 'new icon in the header' },
    { feature: 'relics', level: 25, name: 'Relics', description: 'Powerful passive bonuses', icon: 'auto_awesome', location: 'new icon in the header' },
    { feature: 'skills', level: 50, name: 'Skills', description: 'Your class abilities awaken', icon: 'psychology', location: 'new icon in the header' },
    { feature: 'smithing', level: 50, name: 'Smithing', description: 'Upgrade your gear!', icon: 'construction', location: 'new icon in the header' },
    { feature: 'research', level: 150, name: 'Research', description: 'Permanent upgrades', icon: 'science', location: 'new icon in the header' },
    { feature: 'prestige', level: 200, name: 'Prestige', description: 'Ultimate power awaits!', icon: 'stars', location: 'new icon in the header' },
    { feature: 'setMastery', level: 300, name: 'Set Mastery', description: 'Master your sets and find Ancient pieces', icon: 'diamond', location: 'Sets page' },
    { feature: 'awakening', level: 350, name: 'Relic Awakening', description: 'Awaken your relics', icon: 'wb_twilight', location: 'Relics page' },
    { feature: 'paragon', level: 800, name: 'Paragon', description: 'Endless prestige growth', icon: 'military_tech', location: 'Prestige page' }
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
        devLog(`Feature unlocked: ${unlock.name} at level ${currentLevel}`);
        unlocks[unlock.feature] = true;
        this.recentlyUnlockedSubject.next(unlock);
        anyUnlocked = true;

        // The first notification stays until dismissed; later ones auto-hide after 5 seconds.
        if (!this.hasDismissedBefore()) continue;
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

  /** True once the player has dismissed an unlock notification by hand. */
  hasDismissedBefore(): boolean {
    try { return localStorage.getItem(DISMISSED_KEY) === '1'; } catch { return false; }
  }

  /** Called when the player dismisses the notification; later unlocks then auto-hide. */
  markDismissed(): void {
    try { localStorage.setItem(DISMISSED_KEY, '1'); } catch { /* storage unavailable */ }
    this.recentlyUnlockedSubject.next(null);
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

